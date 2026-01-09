import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Check, Crown, Users, Zap, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface Plan {
  code: string;
  name: string;
  price: number;
  benefits: string[];
}

interface User {
  id: number;
  email: string;
  displayName: string | null;
  plan: string;
  swipesUsedToday: number;
}

export default function Subscription() {
  const [, navigate] = useLocation();
  const userId = localStorage.getItem("userId");

  const { data: plans = [] } = useQuery<Plan[]>({
    queryKey: ["/api/subscriptions/plans"],
  });

  const { data: user } = useQuery<User>({
    queryKey: ["/api/users", userId],
    enabled: !!userId,
  });

  const upgradeMutation = useMutation({
    mutationFn: async (plan: string) => {
      return apiRequest("POST", "/api/subscriptions/upgrade", { userId: parseInt(userId!), plan });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", userId] });
    },
  });

  const getPlanIcon = (code: string) => {
    switch (code) {
      case "premium": return <Crown className="w-6 h-6" />;
      case "groups": return <Users className="w-6 h-6" />;
      default: return <Zap className="w-6 h-6" />;
    }
  };

  const getPlanColor = (code: string) => {
    switch (code) {
      case "premium": return "bg-primary text-black";
      case "groups": return "bg-accent text-black";
      default: return "bg-secondary text-secondary-foreground";
    }
  };

  return (
    <div className="min-h-screen bg-black p-4">
      <div className="max-w-lg mx-auto">
        <header className="flex items-center gap-4 mb-8">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => navigate("/")}
            data-testid="button-back"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-display font-bold text-white">Choose Your Plan</h1>
            <p className="text-muted-foreground">Unlock more features</p>
          </div>
        </header>

        <div className="space-y-4">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.code}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card 
                className={`p-6 border-2 transition-all ${
                  user?.plan === plan.code 
                    ? "border-primary bg-primary/10" 
                    : "border-border hover:border-primary/50"
                }`}
                data-testid={`card-plan-${plan.code}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${getPlanColor(plan.code)}`}>
                      {getPlanIcon(plan.code)}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
                      <p className="text-2xl font-bold text-primary">
                        {plan.price === 0 ? "Free" : `$${plan.price}/mo`}
                      </p>
                    </div>
                  </div>
                  {user?.plan === plan.code && (
                    <Badge className="bg-primary text-black">Current</Badge>
                  )}
                </div>

                <ul className="space-y-2 mb-4">
                  {plan.benefits.map((benefit, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 text-primary flex-shrink-0" />
                      {benefit}
                    </li>
                  ))}
                </ul>

                {user?.plan !== plan.code && plan.code !== "free" && (
                  <Button
                    className="w-full"
                    onClick={() => upgradeMutation.mutate(plan.code)}
                    disabled={upgradeMutation.isPending}
                    data-testid={`button-upgrade-${plan.code}`}
                  >
                    {upgradeMutation.isPending ? "Processing..." : `Upgrade to ${plan.name}`}
                  </Button>
                )}
              </Card>
            </motion.div>
          ))}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-8">
          Cancel anytime. No hidden fees.
        </p>
      </div>
    </div>
  );
}
