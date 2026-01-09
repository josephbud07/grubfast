import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { AnimatePresence } from "framer-motion";
import { useSession, useCuisines, useUpdateSession } from "@/hooks/use-session";
import { SwipeCard } from "@/components/SwipeCard";
import { CuisineCard } from "@/components/CuisineCard";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowRight } from "lucide-react";

const cuisineImages: Record<string, string> = {
  "Italian": "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800&h=600&fit=crop",
  "Mexican": "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=800&h=600&fit=crop",
  "Japanese": "https://images.unsplash.com/photo-1553621042-f6e147245754?w=800&h=600&fit=crop",
  "Chinese": "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&h=600&fit=crop",
  "Indian": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&h=600&fit=crop",
  "Thai": "https://images.unsplash.com/photo-1562565652-a0d8f0c59eb4?w=800&h=600&fit=crop",
  "American": "https://images.unsplash.com/photo-1550547660-d9450f859349?w=800&h=600&fit=crop",
  "French": "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=800&h=600&fit=crop",
  "Mediterranean": "https://images.unsplash.com/photo-1544025162-d76694265947?w=800&h=600&fit=crop",
  "Korean": "https://images.unsplash.com/photo-1590301157890-4810ed352733?w=800&h=600&fit=crop",
  "Vietnamese": "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=800&h=600&fit=crop",
  "Greek": "https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=800&h=600&fit=crop",
  "BBQ": "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=800&h=600&fit=crop",
  "Seafood": "https://images.unsplash.com/photo-1559737558-2f5a35f4523b?w=800&h=600&fit=crop",
  "Pizza": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&h=600&fit=crop",
  "Sushi": "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=800&h=600&fit=crop",
  "Cocktail Bar": "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800&h=600&fit=crop",
  "Pub": "https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=800&h=600&fit=crop",
  "Nightclub": "https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=800&h=600&fit=crop",
  "Rooftop": "https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=800&h=600&fit=crop",
  "Sports Bar": "https://images.unsplash.com/photo-1574391884720-bbc3740c59d1?w=800&h=600&fit=crop",
  "Wine Bar": "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&h=600&fit=crop",
  "Live Music": "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&h=600&fit=crop",
};

function getCuisineImage(cuisine: string): string {
  return cuisineImages[cuisine] || `https://source.unsplash.com/800x600/?${encodeURIComponent(cuisine.toLowerCase())},food&sig=${Date.now()}`;
}

export default function CuisineSwipe() {
  const [, setLocation] = useLocation();
  const { data: session } = useSession();
  const { data: cuisines, isLoading } = useCuisines(session?.mode ?? undefined);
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
                    imageUrl={getCuisineImage(nextCuisine)}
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
                  imageUrl={getCuisineImage(currentCuisine)}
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
