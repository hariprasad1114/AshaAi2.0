import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Sparkles, MessageSquare, Zap, Shield } from "lucide-react";

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-primary" />
              <span className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                AshaAI
              </span>
            </div>
            <div className="flex gap-3">
              <Button variant="ghost" onClick={() => navigate("/auth")}>
                Sign In
              </Button>
              <Button onClick={() => navigate("/auth")}>
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main>
        <section className="py-20 px-4">
          <div className="max-w-6xl mx-auto text-center space-y-8">
            <div className="inline-block">
              <div className="flex items-center justify-center gap-2 px-4 py-2 bg-primary/10 rounded-full mb-6">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-primary">Free AI Assistant</span>
              </div>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold leading-tight">
              Your Friendly AI Assistant for{" "}
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Learning & Projects
              </span>
            </h1>

            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              AshaAI helps students and developers with coding, projects, and learning. 
              Get instant, helpful answers in a clean, modern interface.
            </p>

            <div className="flex gap-4 justify-center">
              <Button size="lg" onClick={() => navigate("/auth")} className="gap-2">
                <MessageSquare className="w-5 h-5" />
                Start Chatting Free
              </Button>
            </div>
          </div>
        </section>

        <section className="py-20 px-4 bg-muted/50">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
              Why Choose AshaAI?
            </h2>
            
            <div className="grid md:grid-cols-3 gap-8">
              <div className="bg-card p-6 rounded-lg border border-border space-y-3">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Zap className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">Lightning Fast</h3>
                <p className="text-muted-foreground">
                  Get instant responses to your questions. No waiting, no delays.
                </p>
              </div>

              <div className="bg-card p-6 rounded-lg border border-border space-y-3">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <MessageSquare className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">Clean Interface</h3>
                <p className="text-muted-foreground">
                  Modern, intuitive design inspired by ChatGPT. Easy to use and beautiful.
                </p>
              </div>

              <div className="bg-card p-6 rounded-lg border border-border space-y-3">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Shield className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">Safe & Reliable</h3>
                <p className="text-muted-foreground">
                  Your conversations are private and secure. Built with safety in mind.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-4">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <h2 className="text-3xl md:text-4xl font-bold">
              Ready to Get Started?
            </h2>
            <p className="text-xl text-muted-foreground">
              Join AshaAI today and experience the future of AI-assisted learning.
            </p>
            <Button size="lg" onClick={() => navigate("/auth")} className="gap-2">
              <Sparkles className="w-5 h-5" />
              Create Free Account
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 px-4">
        <div className="max-w-6xl mx-auto text-center text-sm text-muted-foreground">
          <p>Developed by and co-founder: <strong>Hari Prasad Goud</strong></p>
          <p className="mt-2">© 2024 AshaAI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;