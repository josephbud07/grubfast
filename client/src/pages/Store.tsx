import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Crown, Check, Sparkles, Users, Heart, Zap, Lock, LogIn } from "lucide-react";

interface PremiumInfo {
  price: number;
  currency: string;
  type: string;
  benefits: string[];
}

export default function Store() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const userId = localStorage.getItem("userId");
  const isGuest = localStorage.getItem("isGuest") === "true";
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    const premium = localStorage.getItem("isPremium");
    setIsPremium(premium === "true");
  }, []);

  const { data: premiumInfo } = useQuery<PremiumInfo>({
    queryKey: ["/api/premium/info"],
  });

  const { data: user, refetch: refetchUser } = useQuery({
    queryKey: ["/api/users", userId],
    queryFn: async () => {
      if (!userId) return null;
      const res = await fetch(`/api/users/${userId}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!userId
  });

  useEffect(() => {
    if (user?.isPremium) {
      setIsPremium(true);
      localStorage.setItem("isPremium", "true");
    }
  }, [user]);

  const purchaseMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/premium/purchase", { userId: parseInt(userId!) });
      return res.json();
    },
    onSuccess: (user) => {
      localStorage.setItem("isPremium", "true");
      setIsPremium(true);
      refetchUser();
      toast({
        title: "Welcome to Premium!",
        description: "All premium features are now unlocked forever.",
      });
    },
    onError: () => {
      toast({
        title: "Purchase failed",
        description: "Please try again later.",
        variant: "destructive"
      });
    }
  });

  const handlePurchase = () => {
    if (isGuest || !userId) {
      setLocation("/");
      toast({
        title: "Account required",
        description: "Please create an account or log in to purchase premium.",
      });
      return;
    }
    purchaseMutation.mutate();
  };

  const benefitIcons: Record<string, any> = {
    "Unlimited swipes": Zap,
    "Smart AI recommendations": Sparkles,
    "Save favorites": Heart,
    "Group Mode - decide with friends": Users,
    "Premium support": Crown
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto p-6"
      >
        <header className="text-center mb-8 pt-6">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary flex items-center justify-center">
            <Crown className="w-8 h-8 text-black" />
          </div>
          <h1 className="text-3xl font-display font-bold mb-2">GrubFast Premium</h1>
          <p className="text-muted-foreground">Unlock all features forever</p>
        </header>

        {isPremium ? (
          <Card className="border-primary border-2">
            <CardContent className="pt-6 text-center">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-primary/20 flex items-center justify-center">
                <Check className="w-10 h-10 text-primary" />
              </div>
              <h2 className="text-2xl font-bold mb-2">You're Premium!</h2>
              <p className="text-muted-foreground mb-6">
                You have access to all premium features.
              </p>
              <Button onClick={() => setLocation("/home")} className="w-full">
                Start Exploring
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-2 overflow-hidden">
            <div className="bg-primary p-4 text-center">
              <Badge className="bg-black/20 text-white mb-2">One-Time Purchase</Badge>
              <div className="text-4xl font-bold text-black">
                ${premiumInfo?.price || "2.99"}
              </div>
              <p className="text-black/70 text-sm">Pay once, enjoy forever</p>
            </div>
            
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4 text-center">What you get:</h3>
              <ul className="space-y-3">
                {(premiumInfo?.benefits || [
                  "Unlimited swipes",
                  "Smart AI recommendations",
                  "Save favorites",
                  "Group Mode - decide with friends",
                  "Premium support"
                ]).map((benefit, i) => {
                  const Icon = benefitIcons[benefit] || Sparkles;
                  return (
                    <li key={i} className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Icon className="w-4 h-4 text-primary" />
                      </div>
                      <span className="flex-1">{benefit}</span>
                      <Check className="w-5 h-5 text-primary" />
                    </li>
                  );
                })}
              </ul>

              {isGuest || !userId ? (
                <div className="mt-6 space-y-3">
                  <p className="text-center text-sm text-muted-foreground">
                    Create an account to purchase premium
                  </p>
                  <Button 
                    onClick={() => setLocation("/")}
                    className="w-full h-12"
                    data-testid="button-signup-to-purchase"
                  >
                    <LogIn className="w-4 h-4 mr-2" />
                    Sign In or Create Account
                  </Button>
                </div>
              ) : (
                <Button 
                  onClick={handlePurchase}
                  className="w-full h-12 mt-6 text-lg font-bold"
                  disabled={purchaseMutation.isPending}
                  data-testid="button-purchase-premium"
                >
                  {purchaseMutation.isPending ? "Processing..." : (
                    <>
                      <Crown className="w-5 h-5 mr-2" />
                      Unlock Premium - ${premiumInfo?.price || "2.99"}
                    </>
                  )}
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        <div className="mt-8 text-center">
          <h3 className="font-semibold mb-4">Free Features</h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Card className="p-3">
              <div className="text-2xl font-bold text-primary">15</div>
              <div className="text-muted-foreground">Swipes per day</div>
            </Card>
            <Card className="p-3">
              <div className="text-2xl font-bold text-primary">2</div>
              <div className="text-muted-foreground">Modes (Food & Nightlife)</div>
            </Card>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
