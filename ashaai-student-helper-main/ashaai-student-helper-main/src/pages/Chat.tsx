import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ChatSidebar } from "@/components/ChatSidebar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Loader2, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { streamChat } from "@/lib/chatStream";

interface Message {
  id: string;
  content: string;
  role: "user" | "assistant";
  created_at: string;
}

const Chat = () => {
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [typing, setTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Check authentication
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        navigate("/auth");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (currentChatId) {
      loadMessages();
    }
  }, [currentChatId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, typing]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadMessages = async () => {
    if (!currentChatId) return;

    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("chat_id", currentChatId)
      .order("created_at", { ascending: true });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load messages",
        variant: "destructive",
      });
      return;
    }

    const typedMessages: Message[] = (data || []).map(msg => ({
      id: msg.id,
      content: msg.content,
      role: msg.role as "user" | "assistant",
      created_at: msg.created_at,
    }));

    setMessages(typedMessages);
  };

  const createNewChat = async (firstMessage: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    // Generate a simple title from first message (first 40 chars)
    const title = firstMessage.slice(0, 40) + (firstMessage.length > 40 ? "..." : "");

    const { data, error } = await supabase
      .from("chats")
      .insert({ user_id: user.id, title })
      .select()
      .single();

    if (error) {
      toast({
        title: "Error",
        description: "Failed to create chat",
        variant: "destructive",
      });
      return null;
    }

    return data.id;
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || loading) return;

    const userMessage = inputMessage.trim();
    setInputMessage("");
    setLoading(true);

    try {
      // Create new chat if needed
      let chatId = currentChatId;
      if (!chatId) {
        chatId = await createNewChat(userMessage);
        if (!chatId) {
          setLoading(false);
          return;
        }
        setCurrentChatId(chatId);
      }

      // Save user message
      const { data: userMsg, error: userError } = await supabase
        .from("messages")
        .insert({
          chat_id: chatId,
          content: userMessage,
          role: "user",
        })
        .select()
        .single();

      if (userError) throw userError;

      const typedUserMsg: Message = {
        id: userMsg.id,
        content: userMsg.content,
        role: userMsg.role as "user" | "assistant",
        created_at: userMsg.created_at,
      };

      setMessages((prev) => [...prev, typedUserMsg]);

      // Get conversation history for AI context
      const conversationHistory = [...messages, typedUserMsg].map(msg => ({
        role: msg.role,
        content: msg.content,
      }));

      // Stream AI response
      setTyping(true);
      let aiResponseContent = "";
      let assistantMsgId: string | null = null;

      await streamChat({
        messages: conversationHistory,
        onDelta: (chunk) => {
          aiResponseContent += chunk;
          setTyping(false);
          
          // Update or create assistant message in UI
          setMessages((prev) => {
            const lastMsg = prev[prev.length - 1];
            if (lastMsg?.role === "assistant" && !assistantMsgId) {
              // Update existing assistant message
              return prev.map((m, i) => 
                i === prev.length - 1 
                  ? { ...m, content: aiResponseContent }
                  : m
              );
            } else if (!assistantMsgId) {
              // Create new assistant message
              return [
                ...prev,
                {
                  id: "temp-" + Date.now(),
                  role: "assistant" as const,
                  content: aiResponseContent,
                  created_at: new Date().toISOString(),
                },
              ];
            } else {
              // Update by ID
              return prev.map((m) =>
                m.id === assistantMsgId ? { ...m, content: aiResponseContent } : m
              );
            }
          });
        },
        onDone: async () => {
          setTyping(false);
          
          // Save AI response to database
          const { data: aiMsg, error: aiError } = await supabase
            .from("messages")
            .insert({
              chat_id: chatId,
              content: aiResponseContent,
              role: "assistant",
            })
            .select()
            .single();

          if (!aiError && aiMsg) {
            assistantMsgId = aiMsg.id;
            
            // Update message with real ID
            setMessages((prev) =>
              prev.map((m) =>
                m.id.toString().startsWith("temp-")
                  ? {
                      id: aiMsg.id,
                      content: aiMsg.content,
                      role: aiMsg.role as "user" | "assistant",
                      created_at: aiMsg.created_at,
                    }
                  : m
              )
            );
          }
        },
        onError: (error) => {
          setTyping(false);
          toast({
            title: "AI Error",
            description: error,
            variant: "destructive",
          });
          
          // Remove temp assistant message on error
          setMessages((prev) => 
            prev.filter((m) => !m.id.toString().startsWith("temp-"))
          );
        },
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      setTyping(false);
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    setCurrentChatId(null);
    setMessages([]);
  };

  const handleChatSelect = (chatId: string) => {
    setCurrentChatId(chatId);
  };

  return (
    <div className="flex h-screen w-full bg-background">
      <div className="w-64 flex-shrink-0">
        <ChatSidebar
          currentChatId={currentChatId}
          onChatSelect={handleChatSelect}
          onNewChat={handleNewChat}
        />
      </div>

      <div className="flex-1 flex flex-col">
        {messages.length === 0 && !currentChatId ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center space-y-4 max-w-md">
              <div className="flex items-center justify-center gap-2">
                <Sparkles className="w-12 h-12 text-primary" />
                <h1 className="text-5xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  AshaAI
                </h1>
              </div>
              <p className="text-muted-foreground text-lg">
                Your friendly AI assistant for learning and projects
              </p>
              <p className="text-sm text-muted-foreground">
                Start a conversation by typing a message below
              </p>
            </div>
          </div>
        ) : (
          <ScrollArea className="flex-1 p-4">
            <div className="max-w-3xl mx-auto space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                      message.role === "user"
                        ? "bg-message-user text-message-user-foreground"
                        : "bg-message-assistant text-message-assistant-foreground"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </div>
                </div>
              ))}
              
              {typing && (
                <div className="flex justify-start">
                  <div className="bg-message-assistant text-message-assistant-foreground rounded-2xl px-4 py-3">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
        )}

        <div className="border-t border-border p-4">
          <div className="max-w-3xl mx-auto flex gap-2">
            <Textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Type your message..."
              className="resize-none"
              rows={1}
            />
            <Button
              onClick={sendMessage}
              disabled={!inputMessage.trim() || loading}
              size="icon"
              className="flex-shrink-0"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;