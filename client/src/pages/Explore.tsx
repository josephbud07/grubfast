import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRestaurants, useSwipeRestaurant, useSession } from "@/hooks/use-session";
import { useQuery, useMutation } from "@tanstack/react-query";
import { SwipeCard } from "@/components/SwipeCard";
import { RestaurantCard } from "@/components/RestaurantCard";
import { Loader2, UtensilsCrossed, Crown, Heart, Users, Sparkles, Bookmark, BookmarkCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SwipeStatus {
  isPremium: boolean;
  swipesUsedToday: number;
  swipesRemaining: number;
  canSwipe: boolean;
  nextResetHours: number;
}

interface GroupSwipeResult {
  swipe: any;
  isMatch: boolean;
  match?: any;
  swipedCount?: number;
  memberCount?: number;
}

export default function Explore() {
  const { data: session, isLoading: sessionLoading } = useSession();
  const { data: restaurants, isLoading: restaurantsLoading, isError } = useRestaurants();
  const { mutate: swipeRestaurant } = useSwipeRestaurant();
  const [, setLocation] = useLocation();
  const [userId, setUserId] = useState<string | null>(null);
  const [groupId, setGroupId] = useState<string | null>(null);
  const [groupSessionId, setGroupSessionId] = useState<number | null>(null);
  const [showGroupMatch, setShowGroupMatch] = useState<any>(null);
  const { toast } = useToast();

  const [groupPhase, setGroupPhase] = useState<"individual" | "selection">("individual");
  const [picksCount, setPicksCount] = useState(0);

  // Read userId and groupId from localStorage after mount
  useEffect(() => {
    const storedUserId = localStorage.getItem("userId");
    setUserId(storedUserId);
    const storedGroupId = localStorage.getItem("current_group_id");
    const storedGroupSessionId = localStorage.getItem("current_group_session_id");
    setGroupId(storedGroupId);
    
    if (storedGroupSessionId) {
      const sessionIdNum = parseInt(storedGroupSessionId);
      setGroupSessionId(sessionIdNum);
      
      // Fetch current session phase and user's existing picks
      if (storedGroupId && storedUserId) {
        fetchSessionPhaseAndPicks(storedGroupId, sessionIdNum, storedUserId);
      }
    } else if (storedGroupId && session?.sessionId) {
      // Fallback: fetch or create group session
      fetchGroupSession(parseInt(storedGroupId), session.sessionId);
    }
  }, [session?.sessionId]);

  // Fetch session phase and user's existing picks count
  const fetchSessionPhaseAndPicks = async (gId: string, sessionId: number, uId: string) => {
    try {
      // Fetch phase
      const phaseRes = await fetch(`/api/groups/${gId}/sessions/${sessionId}/phase`);
      const phaseData = await phaseRes.json();
      
      // Fetch user's existing picks
      const picksRes = await fetch(`/api/groups/${gId}/sessions/${sessionId}/picks/${uId}`);
      const picksData = await picksRes.json();
      
      if (Array.isArray(picksData)) {
        setPicksCount(picksData.length);
      }
      
      if (phaseData.phase) {
        setGroupPhase(phaseData.phase);
        // If already in selection phase and user has picks, redirect to selection round
        if (phaseData.phase === "selection") {
          setLocation("/group-selection");
        }
      }
    } catch (err) {
      console.error("Error fetching session phase and picks:", err);
    }
  };

  const fetchGroupSession = async (gId: number, sessionId: string) => {
    try {
      // First try to get active session
      const activeRes = await fetch(`/api/groups/${gId}/sessions/active`);
      const activeSession = await activeRes.json();
      
      if (activeSession?.id) {
        setGroupSessionId(activeSession.id);
        localStorage.setItem("current_group_session_id", activeSession.id.toString());
        setGroupPhase(activeSession.phase || "individual");
      } else {
        // Create new session
        const createRes = await apiRequest("POST", `/api/groups/${gId}/sessions`, { sessionId });
        const newSession = await createRes.json();
        setGroupSessionId(newSession.id);
        localStorage.setItem("current_group_session_id", newSession.id.toString());
      }
    } catch (err) {
      console.error("Error fetching group session:", err);
    }
  };

  // Save pick mutation for group individual phase
  const savePickMutation = useMutation({
    mutationFn: async (restaurant: any) => {
      if (!groupId || !groupSessionId || !userId) return;
      return apiRequest("POST", `/api/groups/${groupId}/sessions/${groupSessionId}/picks`, {
        userId: parseInt(userId),
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        restaurantData: {
          name: restaurant.name,
          cuisine: restaurant.cuisine,
          address: restaurant.address,
          rating: restaurant.rating,
          priceLevel: restaurant.priceLevel,
          imageUrl: restaurant.imageUrl
        }
      });
    },
    onSuccess: () => {
      setPicksCount(prev => prev + 1);
    },
  });

  // Mark member as done picking
  const markDoneMutation = useMutation({
    mutationFn: async () => {
      if (!groupId || !groupSessionId || !userId) return;
      const res = await apiRequest("POST", `/api/groups/${groupId}/sessions/${groupSessionId}/done`, {
        userId: parseInt(userId)
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data?.allDone) {
        setGroupPhase("selection");
        setLocation("/group-selection");
      } else {
        toast({
          title: "You're done!",
          description: `Waiting for ${data.totalMembers - data.doneCount} more member(s) to finish picking.`
        });
        setLocation("/groups");
      }
    },
  });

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

  const { data: userFavorites } = useQuery<any[]>({
    queryKey: ["/api/favorites", userId],
    queryFn: async () => {
      if (!userId) return [];
      const res = await fetch(`/api/favorites/${userId}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!userId,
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorites", userId] });
      toast({ title: "Saved!", description: "Restaurant added to your saved list" });
    },
  });

  const removeFavoriteMutation = useMutation({
    mutationFn: async (restaurantId: number) => {
      if (!userId) return;
      return apiRequest("DELETE", `/api/favorites/${userId}/${restaurantId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorites", userId] });
      toast({ title: "Removed from saved" });
    },
  });

  const isRestaurantSaved = (restaurantId: number) => {
    return userFavorites?.some(f => f.restaurantId === restaurantId) || false;
  };

  // Group swipe mutation
  const groupSwipeMutation = useMutation({
    mutationFn: async ({ restaurant, liked }: { restaurant: any; liked: boolean }): Promise<GroupSwipeResult> => {
      if (!groupId || !groupSessionId || !userId) {
        throw new Error("Missing group context");
      }
      const res = await apiRequest("POST", `/api/groups/${groupId}/swipe`, {
        groupSessionId,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        restaurantData: {
          name: restaurant.name,
          cuisine: restaurant.cuisine,
          address: restaurant.address,
          rating: restaurant.rating,
          priceLevel: restaurant.priceLevel,
          imageUrl: restaurant.imageUrl
        },
        userId: parseInt(userId),
        liked
      });
      return res.json();
    },
  });

  const handleSwipe = (direction: "left" | "right") => {
    if (!restaurants || !session) return;
    
    const restaurant = restaurants[currentIndex];
    const isLike = direction === "right";

    // Handle group mode - individual picking phase (NEW FLOW)
    if (groupId && groupSessionId && userId && groupPhase === "individual") {
      if (isLike) {
        // Save this restaurant as a pick
        savePickMutation.mutate(restaurant, {
          onSuccess: () => {
            toast({
              title: "Added to your picks!",
              description: `${restaurant.name} saved for the selection round`
            });
            setCurrentIndex(prev => prev + 1);
          },
          onError: () => {
            toast({
              title: "Error",
              description: "Failed to save pick",
              variant: "destructive"
            });
          }
        });
      } else {
        // Just skip this restaurant
        setCurrentIndex(prev => prev + 1);
      }
      return;
    }

    // Handle legacy group mode - simultaneous voting (keeping for backwards compatibility)
    if (groupId && groupSessionId && userId && groupPhase === "selection") {
      groupSwipeMutation.mutate({ restaurant, liked: isLike }, {
        onSuccess: (result) => {
          if (result.isMatch && result.match) {
            setShowGroupMatch({
              ...result.match,
              restaurantData: {
                name: restaurant.name,
                cuisine: restaurant.cuisine,
                address: restaurant.address,
                rating: restaurant.rating,
                priceLevel: restaurant.priceLevel,
                imageUrl: restaurant.imageUrl
              }
            });
          } else {
            setCurrentIndex(prev => prev + 1);
          }
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to record group vote",
            variant: "destructive"
          });
        }
      });
      return;
    }

    // Check swipe limit for logged-in free users (only for right swipes)
    if (direction === "right" && userId && swipeStatus && !swipeStatus.canSwipe) {
      return; // Already showing limit exceeded UI
    }

    // Individual mode swiping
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
    // Group mode: show done picking option
    if (groupId && groupPhase === "individual") {
      return (
        <div className="h-screen w-full flex flex-col items-center justify-center bg-background p-6 text-center">
          <Users className="w-16 h-16 text-primary mb-4" />
          <h2 className="text-2xl font-display font-bold mb-2">You've seen all options!</h2>
          <p className="text-muted-foreground mb-2">
            You picked {picksCount} restaurant{picksCount !== 1 ? 's' : ''} for the selection round.
          </p>
          <p className="text-sm text-muted-foreground mb-8">
            Click below to finish and wait for your group members.
          </p>
          <Button 
            onClick={() => markDoneMutation.mutate()}
            disabled={markDoneMutation.isPending}
            className="min-w-[200px]"
            data-testid="button-finish-picking"
          >
            {markDoneMutation.isPending ? "Finishing..." : "Finish Picking"}
          </Button>
        </div>
      );
    }
    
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

  // Handle ending group session
  const endGroupSession = () => {
    localStorage.removeItem("current_group_id");
    localStorage.removeItem("current_group_session_id");
    setGroupId(null);
    setGroupSessionId(null);
    setShowGroupMatch(null);
    setLocation("/groups");
  };

  return (
    <div className="h-screen w-full bg-background overflow-hidden flex flex-col items-center">
      {/* Group Match Celebration Overlay */}
      <AnimatePresence>
        {showGroupMatch && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", duration: 0.5 }}
            >
              <Card className="p-8 max-w-sm text-center">
                <motion.div
                  animate={{ rotate: [0, 10, -10, 10, 0], scale: [1, 1.1, 1] }}
                  transition={{ duration: 0.5, repeat: 2 }}
                >
                  <Sparkles className="w-20 h-20 text-primary mx-auto mb-4" />
                </motion.div>
                <h2 className="text-3xl font-display font-bold mb-2">Group Match!</h2>
                <p className="text-lg text-muted-foreground mb-4">
                  Everyone agreed on this one!
                </p>
                <div className="bg-muted rounded-lg p-4 mb-6">
                  <h3 className="text-xl font-bold text-foreground">
                    {showGroupMatch.restaurantData?.name || showGroupMatch.restaurantName}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {showGroupMatch.restaurantData?.cuisine} · {showGroupMatch.restaurantData?.address}
                  </p>
                </div>
                <div className="space-y-3">
                  <Button 
                    onClick={() => {
                      setShowGroupMatch(null);
                      setCurrentIndex(prev => prev + 1);
                    }}
                    className="w-full"
                  >
                    Keep Swiping
                  </Button>
                  <Button 
                    onClick={endGroupSession}
                    variant="outline"
                    className="w-full"
                  >
                    <Users className="w-4 h-4 mr-2" /> Back to Groups
                  </Button>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full max-w-md flex-1 flex flex-col p-4 pb-24 relative">
        <header className="mb-4 pt-2 px-2 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-display font-bold text-foreground">Discover</h1>
            {groupId && groupPhase === "individual" && (
              <div className="text-sm text-white bg-gradient-to-r from-purple-500 to-pink-500 px-3 py-1 rounded-full flex items-center gap-1">
                <Users className="w-3 h-3" /> Picking Phase
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {groupId && groupPhase === "individual" && (
              <div className="text-sm text-muted-foreground bg-muted px-3 py-1 rounded-full">
                {picksCount} picks
              </div>
            )}
            {!groupId && userId && swipeStatus && !swipeStatus.isPremium && (
              <div className="text-sm text-muted-foreground bg-muted px-3 py-1 rounded-full">
                {swipeStatus.swipesRemaining} swipes left
              </div>
            )}
            {swipeStatus?.isPremium && !groupId && (
              <div className="text-sm text-primary bg-primary/10 px-3 py-1 rounded-full flex items-center gap-1">
                <Crown className="w-3 h-3" /> Premium
              </div>
            )}
          </div>
        </header>
        
        {groupId && groupPhase === "individual" && (
          <div className="mb-4 px-2">
            <Card className="p-3 bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-purple-500/30">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm">
                  <span className="font-medium">Swipe right on restaurants you like!</span>
                  <p className="text-muted-foreground text-xs">Your picks will be combined with your group's for voting.</p>
                </div>
                <Button 
                  size="sm" 
                  onClick={() => markDoneMutation.mutate()}
                  disabled={markDoneMutation.isPending || picksCount === 0}
                  className="whitespace-nowrap"
                  data-testid="button-done-picking"
                >
                  {markDoneMutation.isPending ? "..." : "Done Picking"}
                </Button>
              </div>
            </Card>
          </div>
        )}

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

          {/* Save Button Overlay */}
          {userId && currentRestaurant && (
            <div className="absolute top-4 right-4 z-20">
              <Button
                size="icon"
                variant={isRestaurantSaved(currentRestaurant.id) ? "default" : "secondary"}
                className={`rounded-full shadow-lg ${isRestaurantSaved(currentRestaurant.id) ? "bg-primary" : "bg-white/90 hover:bg-white"}`}
                onClick={() => {
                  if (isRestaurantSaved(currentRestaurant.id)) {
                    removeFavoriteMutation.mutate(currentRestaurant.id);
                  } else {
                    saveFavoriteMutation.mutate(currentRestaurant);
                  }
                }}
                data-testid="button-save-restaurant"
              >
                {isRestaurantSaved(currentRestaurant.id) ? (
                  <BookmarkCheck className="w-5 h-5 text-white" />
                ) : (
                  <Bookmark className="w-5 h-5 text-foreground" />
                )}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
