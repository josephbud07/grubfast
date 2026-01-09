import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { useSession, useCuisines, useUpdateSession } from "@/hooks/use-session";
import { SwipeCard } from "@/components/SwipeCard";
import { CuisineCard } from "@/components/CuisineCard";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowRight } from "lucide-react";

export default function CuisineSwipe() {
  const [, setLocation] = useLocation();
  const { data: session } = useSession();
  const { data: cuisines, isLoading } = useCuisines(session?.mode);
  const { mutate: updateSession } = useUpdateSession();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([]);

  // If session has cuisines already, skip to explore
  useEffect(() => {
    if (session?.selectedCuisines && session.selectedCuisines.length > 0) {
      setLocation("/explore");
    }
  }, [session, setLocation]);

  const handleSwipe = (direction: "left" | "right") => {
    if (!cuisines) return;
    
    if (direction === "right") {
      const cuisine = cuisines[currentIndex];
      const finalSelection = [...selectedCuisines, cuisine];
      finishSelection(finalSelection);
    } else {
      if (currentIndex >= cuisines.length - 1) {
        finishSelection(selectedCuisines);
      } else {
        setCurrentIndex(prev => prev + 1);
      }
    }
  };

  const finishSelection = (finalSelection: string[]) => {
    if (finalSelection.length === 0) {
      // Force at least one random if none picked, or restart
      setCurrentIndex(0);
      return; 
    }
    
    updateSession(
      { selectedCuisines: finalSelection }, 
      { onSuccess: () => setLocation("/explore") }
    );
  };

  if (isLoading || !cuisines) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  const currentCuisine = cuisines[currentIndex];
  
  // Show next card for depth perception
  const nextCuisine = currentIndex + 1 < cuisines.length ? cuisines[currentIndex + 1] : null;

  return (
    <div className="h-screen w-full bg-background overflow-hidden flex flex-col items-center">
      <div className="w-full max-w-md flex-1 flex flex-col p-6 relative">
        <header className="mb-6 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Cravings</h1>
            <p className="text-muted-foreground">What are you in the mood for?</p>
          </div>
          <div className="text-sm font-bold text-black bg-primary px-3 py-1 rounded-full shadow-lg shadow-primary/20">
            {selectedCuisines.length} Selected
          </div>
        </header>

        <div className="flex-1 relative w-full h-full mb-20">
          <AnimatePresence>
            {/* Background "Next" Card */}
            {nextCuisine && (
              <div 
                key={nextCuisine}
                className="absolute inset-0 scale-95 opacity-50 pointer-events-none translate-y-4"
              >
                <div className="w-full h-full rounded-3xl overflow-hidden shadow-lg">
                  <CuisineCard 
                    name={nextCuisine} 
                    imageUrl={`https://source.unsplash.com/800x600/?${nextCuisine.toLowerCase()},food`}
                  />
                </div>
              </div>
            )}

            {/* Active Swipeable Card */}
            {currentCuisine && (
              <SwipeCard
                key={currentCuisine}
                onSwipeLeft={() => handleSwipe("left")}
                onSwipeRight={() => handleSwipe("right")}
              >
                <CuisineCard 
                  name={currentCuisine} 
                  imageUrl={`https://source.unsplash.com/800x600/?${currentCuisine.toLowerCase()},food`}
                />
              </SwipeCard>
            )}
          </AnimatePresence>

          {!currentCuisine && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-card rounded-3xl border border-border shadow-sm p-8 text-center">
              <h2 className="text-2xl font-bold mb-4">All Set!</h2>
              <p className="text-muted-foreground mb-6">We've got your preferences locked in.</p>
              <Button onClick={() => finishSelection(selectedCuisines)} className="w-full">
                Find Restaurants <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
