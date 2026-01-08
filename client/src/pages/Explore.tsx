import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRestaurants, useSwipeRestaurant, useSession } from "@/hooks/use-session";
import { SwipeCard } from "@/components/SwipeCard";
import { RestaurantCard } from "@/components/RestaurantCard";
import { Loader2, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

export default function Explore() {
  const { data: session } = useSession();
  const { data: restaurants, isLoading, isError } = useRestaurants();
  const { mutate: swipeRestaurant } = useSwipeRestaurant();
  const [, setLocation] = useLocation();

  const [currentIndex, setCurrentIndex] = useState(0);

  const handleSwipe = (direction: "left" | "right") => {
    if (!restaurants || !session) return;
    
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
          setLocation("/matches");
        } else {
          setCurrentIndex(prev => prev + 1);
        }
      }
    });
  };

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
        <Button onClick={() => setLocation("/")} variant="outline" className="min-w-[150px]">
          Edit Preferences
        </Button>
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
          <Button onClick={() => setLocation("/")} variant="outline" className="min-w-[140px]">
            Start Over
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-background overflow-hidden flex flex-col items-center">
      <div className="w-full max-w-md flex-1 flex flex-col p-4 pb-24 relative">
        <header className="mb-4 pt-2 px-2">
          <h1 className="text-2xl font-display font-bold text-foreground">Discover</h1>
        </header>

        <div className="flex-1 relative w-full h-full">
          <AnimatePresence>
            {/* Background "Next" Card */}
            {nextRestaurant && (
              <div 
                key={nextRestaurant.id}
                className="absolute inset-0 scale-95 opacity-50 pointer-events-none translate-y-4 -z-10"
              >
                <div className="w-full h-full rounded-3xl overflow-hidden shadow-lg bg-card border border-border">
                  {/* Simplified render for background card optimization */}
                  <div className="w-full h-full bg-muted animate-pulse" /> 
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
