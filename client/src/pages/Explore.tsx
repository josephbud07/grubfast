import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRestaurants, useSwipeRestaurant, useSession } from "@/hooks/use-session";
import { useQuery, useMutation } from "@tanstack/react-query";
import { SwipeCard } from "@/components/SwipeCard";
import { RestaurantCard } from "@/components/RestaurantCard";
import { Loader2, UtensilsCrossed, Crown, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface SwipeStatus {
  isPremium: boolean;
  swipesUsedToday: number;
  swipesRemaining: number;
  canSwipe: boolean;
  nextResetHours: number;
}

export default function Explore() {
  const { data: session, isLoading: sessionLoading } = useSession();
  const { data: restaurants, isLoading: restaurantsLoading, isError } = useRestaurants();
  const { mutate: swipeRestaurant } = useSwipeRestaurant();
  const [, setLocation] = useLocation();
  const [userId, setUserId] = useState<string | null>(null);

  // Read userId from localStorage after mount
  useEffect(() => {
    setUserId(localStorage.getItem("userId"));
  }, []);

  const [currentIndex, setCurrentIndex] = useState(0);

  const { data: swipeStatus, refetch: refetchSwipeStatus } = useQuery<SwipeStatus>({
    queryKey: ["/api/users", userId, "swipe-status"],
    queryFn: async () => {
      if (!userId) return null;
      const res = await fetch(`/api/users/${userId}/swipe-status`);
      if (!res.ok) throw new Error("Failed to fetch swipe status");
      return res.json();
    },
    enabled: !!userId,
  });

  const incrementSwipeMutation = useMutation({
    mutationFn: async () => {
      if (!userId) return;
      return apiRequest("POST", `/api/users/${userId}/swipe`);
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: ["/api/users", userId, "swipe-status"] });
      }
    },
  });

  const saveFavoriteMutation = useMutation({
    mutationFn: async (restaurant: any) => {
      if (!userId) return;
      return apiRequest("POST", "/api/favorites", {
        userId: parseInt(userId),
        restaurantId: restaurant.id,
        name: restaurant.name,
        cuisine: restaurant.cuisine,
        address: restaurant.address,
        rating: restaurant.rating,
        priceLevel: restaurant.priceLevel,
        imageUrl: restaurant.imageUrl,
        category: session?.mode || "food"
      });
    },
  });

  const handleSwipe = (direction: "left" | "right") => {
    if (!restaurants || !session) return;
    
    // Check swipe limit for logged-in free users (only for right swipes)
    if (direction === "right" && userId && swipeStatus && !swipeStatus.canSwipe) {
      return; // Already showing limit exceeded UI
    }

    const restaurant = restaurants[currentIndex];
    const isLike = direction === "right";

    swipeRestaurant({
      sessionId: session.sessionId,
      restaurantId: restaurant.id,
      liked: isLike,
      name: restaurant.name,
      cuisine: restaurant.cuisine,
      address: restaurant.address,
      rating: restaurant.rating,
      priceLevel: restaurant.priceLevel,
      imageUrl: restaurant.imageUrl,
      category: session.mode || "food"
    }, {
      onSuccess: () => {
        if (isLike) {
          // Only count right swipes (likes) toward daily limit for logged-in users
          if (userId) {
            incrementSwipeMutation.mutate();
            // Auto-save to favorites for premium users
            if (swipeStatus?.isPremium) {
              saveFavoriteMutation.mutate(restaurant);
            }
          }
          setLocation("/matches");
        } else {
          setCurrentIndex(prev => prev + 1);
        }
      }
    });
  };

  const isLoading = sessionLoading || restaurantsLoading;
  
  if (isLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background p-6 text-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        >
          <Loader2 className="w-12 h-12 text-primary mb-4" />
        </motion.div>
        <h2 className="text-xl font-display font-bold">Finding the best spots...</h2>
        <p className="text-muted-foreground mt-2">Checking reviews, menus, and prices</p>
      </div>
    );
  }

  // Redirect to home if no session after loading completes
  if (!session) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background p-6 text-center">
        <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
          <UtensilsCrossed className="w-10 h-10 text-muted-foreground" />
        </div>
        <h2 className="text-2xl font-display font-bold mb-2">Session Expired</h2>
        <p className="text-muted-foreground mb-8">
          Start a new search to discover restaurants.
        </p>
        <Button onClick={() => setLocation("/home")} className="min-w-[150px]">
          Go to Home
        </Button>
      </div>
    );
  }
  
  if (isError || !restaurants || restaurants.length === 0) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background p-6 text-center">
        <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
          <UtensilsCrossed className="w-10 h-10 text-muted-foreground" />
        </div>
        <h2 className="text-2xl font-display font-bold mb-2">No Restaurants Found</h2>
        <p className="text-muted-foreground mb-8">
          Try expanding your search radius or price range.
        </p>
        <Button onClick={() => setLocation("/home")} variant="outline" className="min-w-[150px]">
          Edit Preferences
        </Button>
      </div>
    );
  }

  // Show swipe limit exceeded for free users
  if (userId && swipeStatus && !swipeStatus.canSwipe) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background p-6 text-center">
        <Card className="p-8 max-w-md">
          <Crown className="w-16 h-16 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-display font-bold mb-2">Daily Limit Reached</h2>
          <p className="text-muted-foreground mb-2">
            You've used all 15 swipes for today.
          </p>
          <p className="text-sm text-muted-foreground mb-2">
            Swipes reset in {Math.ceil(swipeStatus.nextResetHours)} hours.
          </p>
          <p className="text-sm text-muted-foreground mb-6">
            Or upgrade to Premium for unlimited swipes!
          </p>
          <div className="space-y-3">
            <Button 
              onClick={() => setLocation("/store")} 
              className="w-full"
              data-testid="button-upgrade-swipes"
            >
              <Crown className="w-4 h-4 mr-2" /> Upgrade to Premium
            </Button>
            <Button 
              onClick={() => setLocation("/matches")} 
              variant="outline"
              className="w-full"
            >
              <Heart className="w-4 h-4 mr-2" /> View Your Matches
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const currentRestaurant = restaurants[currentIndex];
  const nextRestaurant = currentIndex + 1 < restaurants.length ? restaurants[currentIndex + 1] : null;

  if (!currentRestaurant) {
     return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background p-6 text-center">
        <h2 className="text-2xl font-display font-bold mb-2">That's everyone!</h2>
        <p className="text-muted-foreground mb-8">
          You've seen all the recommendations for now.
        </p>
        <div className="flex gap-4">
           <Button onClick={() => setLocation("/matches")} className="min-w-[140px]">
            See Matches
          </Button>
          <Button onClick={() => setLocation("/home")} variant="outline" className="min-w-[140px]">
            Start Over
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-background overflow-hidden flex flex-col items-center">
      <div className="w-full max-w-md flex-1 flex flex-col p-4 pb-24 relative">
        <header className="mb-4 pt-2 px-2 flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-foreground">Discover</h1>
          {userId && swipeStatus && !swipeStatus.isPremium && (
            <div className="text-sm text-muted-foreground bg-muted px-3 py-1 rounded-full">
              {swipeStatus.swipesRemaining} swipes left
            </div>
          )}
          {swipeStatus?.isPremium && (
            <div className="text-sm text-primary bg-primary/10 px-3 py-1 rounded-full flex items-center gap-1">
              <Crown className="w-3 h-3" /> Premium
            </div>
          )}
        </header>

        <div className="flex-1 relative w-full h-full">
          <AnimatePresence>
            {/* Background "Next" Card */}
            {nextRestaurant && (
              <div 
                key={nextRestaurant.id}
                className="absolute inset-0 scale-95 opacity-50 pointer-events-none translate-y-4 -z-10"
              >
                <div className="w-full h-full rounded-3xl overflow-hidden shadow-lg">
                  <RestaurantCard restaurant={nextRestaurant} />
                </div>
              </div>
            )}

            {/* Active Swipeable Card */}
            <SwipeCard
              key={currentRestaurant.id}
              onSwipeLeft={() => handleSwipe("left")}
              onSwipeRight={() => handleSwipe("right")}
            >
              <RestaurantCard restaurant={currentRestaurant} />
            </SwipeCard>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
