import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { User, LogIn, UserPlus, ArrowRight } from "lucide-react";

type AuthMode = "landing" | "login" | "register";

export default function AuthLanding() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [mode, setMode] = useState<AuthMode>("landing");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  const registerMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/auth/register", {
        email,
        password,
        displayName: displayName || email.split("@")[0]
      });
      return res.json();
    },
    onSuccess: (user) => {
      localStorage.setItem("userId", String(user.id));
      localStorage.setItem("userEmail", user.email);
      localStorage.setItem("isPremium", String(user.isPremium || false));
      localStorage.removeItem("isGuest");
      toast({ title: "Account created!", description: "Welcome to GrubFast!" });
      setLocation("/home");
    },
    onError: (err: any) => {
      toast({ 
        title: "Registration failed", 
        description: err.message || "Please try again",
        variant: "destructive"
      });
    }
  });

  const loginMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/auth/login", { email, password });
      return res.json();
    },
    onSuccess: (user) => {
      localStorage.setItem("userId", String(user.id));
      localStorage.setItem("userEmail", user.email);
      localStorage.setItem("isPremium", String(user.isPremium || false));
      localStorage.removeItem("isGuest");
      toast({ title: "Welcome back!", description: "You're now logged in." });
      setLocation("/home");
    },
    onError: (err: any) => {
      toast({ 
        title: "Login failed", 
        description: "Invalid email or password",
        variant: "destructive"
      });
    }
  });

  const handleContinueAsGuest = async () => {
    try {
      const guestEmail = `guest_${Date.now()}@grubfast.local`;
      const res = await apiRequest("POST", "/api/users", { 
        email: guestEmail, 
        displayName: "Guest" 
      });
      const user = await res.json();
      localStorage.setItem("userId", String(user.id));
      localStorage.setItem("isGuest", "true");
      localStorage.removeItem("userEmail");
      localStorage.setItem("isPremium", "false");
    } catch (err) {
      console.error("Failed to create guest user:", err);
    }
    setLocation("/home");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "register") {
      registerMutation.mutate();
    } else if (mode === "login") {
      loginMutation.mutate();
    }
  };

  if (mode === "landing") {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="w-24 h-24 mx-auto mb-4 rounded-2xl bg-primary flex items-center justify-center">
            <span className="text-4xl font-display font-bold text-black">GF</span>
          </div>
          <h1 className="text-4xl font-display font-bold text-foreground mb-2">
            <span className="text-primary">Grub</span>
            <span className="text-foreground">Fast</span>
          </h1>
          <p className="text-muted-foreground">Find your next favorite spot</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="w-full max-w-sm space-y-4"
        >
          <Button 
            onClick={() => setMode("register")}
            className="w-full h-14 text-lg font-semibold"
            data-testid="button-create-account"
          >
            <UserPlus className="w-5 h-5 mr-2" />
            Create Account
          </Button>

          <Button 
            onClick={() => setMode("login")}
            variant="outline"
            className="w-full h-14 text-lg font-semibold"
            data-testid="button-login"
          >
            <LogIn className="w-5 h-5 mr-2" />
            Log In
          </Button>

          <Button 
            onClick={handleContinueAsGuest}
            variant="ghost"
            className="w-full h-14 text-lg"
            data-testid="button-guest"
          >
            <User className="w-5 h-5 mr-2" />
            Continue as Guest
          </Button>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-8 text-sm text-muted-foreground text-center max-w-xs"
        >
          Create an account to save your preferences and unlock premium features
        </motion.p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm"
      >
        <Card>
          <CardHeader className="text-center">
            <div className="w-16 h-16 mx-auto mb-2 rounded-xl bg-primary flex items-center justify-center">
              <span className="text-2xl font-display font-bold text-black">GF</span>
            </div>
            <CardTitle className="text-2xl">
              {mode === "register" ? "Create Account" : "Welcome Back"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div className="space-y-2">
                  <Label htmlFor="displayName">Display Name (optional)</Label>
                  <Input
                    id="displayName"
                    type="text"
                    placeholder="Your name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    data-testid="input-display-name"
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  data-testid="input-email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  data-testid="input-password"
                />
              </div>

              <Button 
                type="submit" 
                className="w-full h-12 text-lg"
                disabled={registerMutation.isPending || loginMutation.isPending}
                data-testid="button-submit-auth"
              >
                {registerMutation.isPending || loginMutation.isPending ? (
                  "Please wait..."
                ) : (
                  <>
                    {mode === "register" ? "Create Account" : "Log In"}
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              {mode === "register" ? (
                <p className="text-sm text-muted-foreground">
                  Already have an account?{" "}
                  <button 
                    onClick={() => setMode("login")}
                    className="text-primary hover:underline font-medium"
                    data-testid="link-switch-to-login"
                  >
                    Log in
                  </button>
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Don't have an account?{" "}
                  <button 
                    onClick={() => setMode("register")}
                    className="text-primary hover:underline font-medium"
                    data-testid="link-switch-to-register"
                  >
                    Create one
                  </button>
                </p>
              )}

              <button
                onClick={() => setMode("landing")}
                className="mt-4 text-sm text-muted-foreground hover:text-foreground"
                data-testid="link-back"
              >
                Back to options
              </button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
