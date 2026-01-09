import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, ArrowLeft, Trash2, MapPin, Star, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface User {
  id: number;
  email: string;
  displayName: string | null;
  plan: string;
  swipesUsedToday: number;
}

interface Favorite {
  id: number;
  restaurantId: number;
  name: string;
  cuisine: string;
  address: string;
  rating: string;
  priceLevel: string;
  imageUrl: string;
  category: string;
}

export default function Favorites() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const userId = localStorage.getItem("userId");

  const { data: user } = useQuery<User>({
    queryKey: ["/api/users", userId],
    enabled: !!userId,
  });

  const { data: favorites = [], isLoading } = useQuery<Favorite[]>({
    queryKey: ["/api/favorites", userId],
    enabled: !!userId && (user?.plan === "premium" || user?.plan === "groups"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (restaurantId: number) => {
      return apiRequest("DELETE", `/api/favorites/${userId}/${restaurantId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorites", userId] });
      toast({ title: "Removed from favorites" });
    },
  });

  if (!userId) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <Card className="p-6 text-center">
          <Heart className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Sign in Required</h2>
          <p className="text-muted-foreground mb-4">Create an account to save favorites</p>
          <Button onClick={() => navigate("/")}>Get Started</Button>
        </Card>
      </div>
    );
  }

  if (user?.plan === "free") {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <Card className="p-6 text-center max-w-md">
          <Crown className="w-12 h-12 text-primary mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Premium Feature</h2>
          <p className="text-muted-foreground mb-4">
            Upgrade to Premium to save your favorite restaurants and access them anytime.
          </p>
          <Button onClick={() => navigate("/subscription")} data-testid="button-upgrade-favorites">
            Upgrade to Premium
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black p-4">
      <div className="max-w-lg mx-auto">
        <header className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")} data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-display font-bold text-white">Favorites</h1>
            <p className="text-muted-foreground">{favorites.length} saved places</p>
          </div>
        </header>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-24 animate-pulse bg-muted" />
            ))}
          </div>
        ) : favorites.length === 0 ? (
          <Card className="p-8 text-center">
            <Heart className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-bold text-foreground mb-2">No favorites yet</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Start swiping and save your favorite spots!
            </p>
            <Button onClick={() => navigate("/")} data-testid="button-start-swiping">
              Start Exploring
            </Button>
          </Card>
        ) : (
          <AnimatePresence>
            <div className="space-y-4">
              {favorites.map((fav, index) => (
                <motion.div
                  key={fav.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="overflow-hidden" data-testid={`card-favorite-${fav.id}`}>
                    <div className="flex">
                      <div 
                        className="w-24 h-24 bg-cover bg-center flex-shrink-0"
                        style={{ backgroundImage: `url(${fav.imageUrl})` }}
                      />
                      <div className="flex-1 p-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-foreground truncate">{fav.name}</h3>
                            <p className="text-sm text-muted-foreground">{fav.cuisine}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="flex items-center gap-1 text-xs text-primary">
                                <Star className="w-3 h-3 fill-primary" />
                                {fav.rating}
                              </div>
                              <span className="text-xs text-muted-foreground">{fav.priceLevel}</span>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => deleteMutation.mutate(fav.restaurantId)}
                            disabled={deleteMutation.isPending}
                            data-testid={`button-delete-${fav.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                          <MapPin className="w-3 h-3" />
                          <span className="truncate">{fav.address}</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
