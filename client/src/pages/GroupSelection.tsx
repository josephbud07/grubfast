import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Heart, X, ArrowLeft, Sparkles, Crown, MapPin, Star, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface CombinedPick {
  id: number;
  restaurantId: number;
  restaurantName: string;
  restaurantData: {
    name: string;
    cuisine: string;
    address: string;
    rating: number;
    priceLevel: string;
    imageUrl?: string;
  };
  pickedBy: number[];
  pickCount: number;
}

interface GroupMatch {
  id: number;
  restaurantId: number;
  restaurantName: string;
  restaurantData: any;
}

export default function GroupSelection() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [votingComplete, setVotingComplete] = useState(false);
  const [showResult, setShowResult] = useState<CombinedPick | null>(null);
  
  const groupId = localStorage.getItem("current_group_id");
  const groupSessionId = localStorage.getItem("current_group_session_id");
  const userId = localStorage.getItem("userId");

  const { data: picks = [], isLoading } = useQuery<CombinedPick[]>({
    queryKey: ["/api/groups", groupId, "sessions", groupSessionId, "all-picks"],
    enabled: !!groupId && !!groupSessionId,
  });

  // Fetch group matches to check for a winner
  const { data: groupMatches = [], refetch: refetchMatches } = useQuery<GroupMatch[]>({
    queryKey: ["/api/groups", groupId, "matches", groupSessionId],
    queryFn: async () => {
      if (!groupId || !groupSessionId) return [];
      const res = await fetch(`/api/groups/${groupId}/matches?groupSessionId=${groupSessionId}`);
      return res.json();
    },
    enabled: !!groupId && !!groupSessionId && votingComplete,
  });

  // When voting is complete, check for matches
  useEffect(() => {
    if (votingComplete && groupMatches.length > 0) {
      // Use the first match as the winner (or highest rated if multiple)
      const match = groupMatches[0];
      const matchingPick = picks.find(p => p.restaurantId === match.restaurantId);
      if (matchingPick) {
        setShowResult(matchingPick);
      } else {
        // Use match data directly
        setShowResult({
          id: match.id,
          restaurantId: match.restaurantId,
          restaurantName: match.restaurantName,
          restaurantData: match.restaurantData || {},
          pickedBy: [],
          pickCount: 0
        });
      }
    } else if (votingComplete && groupMatches.length === 0) {
      // No matches found, use the pick with highest pick count
      const winner = picks.reduce((best, current) => {
        if (current.pickCount > best.pickCount) return current;
        if (current.pickCount === best.pickCount && 
            (current.restaurantData?.rating || 0) > (best.restaurantData?.rating || 0)) {
          return current;
        }
        return best;
      }, picks[0]);
      
      if (winner) {
        setShowResult(winner);
      } else {
        toast({
          title: "No results",
          description: "No consensus reached",
          variant: "destructive"
        });
        endSession();
      }
    }
  }, [votingComplete, groupMatches, picks]);

  const recordVoteMutation = useMutation({
    mutationFn: async ({ restaurant, liked }: { restaurant: CombinedPick; liked: boolean }) => {
      if (!groupId || !groupSessionId || !userId) return;
      const res = await apiRequest("POST", `/api/groups/${groupId}/swipe`, {
        groupSessionId: parseInt(groupSessionId),
        restaurantId: restaurant.restaurantId,
        restaurantName: restaurant.restaurantName,
        restaurantData: restaurant.restaurantData,
        userId: parseInt(userId),
        liked
      });
      return res.json();
    },
    onSuccess: (result) => {
      // Check if this vote resulted in a match
      if (result?.isMatch && result?.match) {
        const matchingPick = picks.find(p => p.restaurantId === result.match.restaurantId);
        if (matchingPick) {
          setShowResult(matchingPick);
        }
      }
    },
  });

  const handleVote = (liked: boolean) => {
    const currentPick = picks[currentIndex];
    if (!currentPick) return;

    recordVoteMutation.mutate({ restaurant: currentPick, liked });

    if (currentIndex < picks.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      // All votes cast, trigger match check
      setVotingComplete(true);
      refetchMatches();
    }
  };

  const endSession = () => {
    localStorage.removeItem("current_group_id");
    localStorage.removeItem("current_group_session_id");
    setLocation("/groups");
  };

  if (!groupId || !groupSessionId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="p-6 text-center">
          <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">No Active Session</h2>
          <p className="text-muted-foreground mb-4">Start a group session to use Selection Round</p>
          <Button onClick={() => setLocation("/groups")}>Go to Groups</Button>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">Loading picks...</p>
        </div>
      </div>
    );
  }

  if (picks.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="p-6 text-center">
          <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">No Picks Yet</h2>
          <p className="text-muted-foreground mb-4">Wait for all members to finish picking their favorites</p>
          <Button onClick={() => setLocation("/groups")}>Back to Groups</Button>
        </Card>
      </div>
    );
  }

  const currentPick = picks[currentIndex];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AnimatePresence>
        {showResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", duration: 0.5 }}
            >
              <Card className="p-8 max-w-sm text-center">
                <motion.div
                  animate={{ rotate: [0, 10, -10, 10, 0], scale: [1, 1.1, 1] }}
                  transition={{ duration: 0.5, repeat: 2 }}
                >
                  <Sparkles className="w-20 h-20 text-primary mx-auto mb-4" />
                </motion.div>
                <h2 className="text-3xl font-display font-bold mb-2">Winner!</h2>
                <p className="text-muted-foreground mb-4">
                  The group has decided on:
                </p>
                {showResult.restaurantData?.imageUrl && (
                  <div className="w-full aspect-video rounded-lg overflow-hidden mb-4">
                    <img 
                      src={showResult.restaurantData.imageUrl} 
                      alt={showResult.restaurantName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="bg-muted rounded-lg p-4 mb-4">
                  <h3 className="text-xl font-bold text-foreground">
                    {showResult.restaurantData?.name || showResult.restaurantName}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {showResult.restaurantData?.cuisine}
                  </p>
                  <div className="flex items-center justify-center gap-2 mt-2 text-sm text-muted-foreground">
                    <MapPin className="w-3 h-3" />
                    <span>{showResult.restaurantData?.address}</span>
                  </div>
                </div>
                <Badge variant="secondary" className="mb-4">
                  <Users className="w-3 h-3 mr-1" />
                  {showResult.pickCount} member{showResult.pickCount !== 1 ? 's' : ''} picked this
                </Badge>
                <div className="space-y-3">
                  <Button onClick={endSession} className="w-full">
                    <Heart className="w-4 h-4 mr-2" /> Done
                  </Button>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="p-4 flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setLocation("/groups")}
          data-testid="button-back-selection"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-display font-bold">Selection Round</h1>
          <p className="text-sm text-muted-foreground">
            Vote on {picks.length} combined picks
          </p>
        </div>
        <Badge variant="secondary">
          {currentIndex + 1}/{picks.length}
        </Badge>
      </header>

      <div className="flex-1 p-4 flex flex-col items-center justify-center max-w-md mx-auto w-full">
        {currentPick && (
          <motion.div
            key={currentPick.restaurantId}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="w-full"
          >
            <Card className="overflow-hidden">
              {currentPick.restaurantData?.imageUrl ? (
                <div className="aspect-video w-full overflow-hidden">
                  <img 
                    src={currentPick.restaurantData.imageUrl} 
                    alt={currentPick.restaurantName}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="aspect-video w-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                  <span className="text-6xl">{currentPick.restaurantData?.cuisine === "Italian" ? "🍝" : "🍽️"}</span>
                </div>
              )}
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-xl font-bold">
                    {currentPick.restaurantData?.name || currentPick.restaurantName}
                  </h2>
                  <Badge variant="outline">
                    <Users className="w-3 h-3 mr-1" />
                    {currentPick.pickCount}
                  </Badge>
                </div>
                
                <p className="text-muted-foreground">{currentPick.restaurantData?.cuisine}</p>
                
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  {currentPick.restaurantData?.rating && (
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                      <span>{currentPick.restaurantData.rating}</span>
                    </div>
                  )}
                  {currentPick.restaurantData?.priceLevel && (
                    <div className="flex items-center gap-1">
                      <DollarSign className="w-4 h-4" />
                      <span>{currentPick.restaurantData.priceLevel}</span>
                    </div>
                  )}
                </div>
                
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="w-4 h-4" />
                  <span>{currentPick.restaurantData?.address}</span>
                </div>
              </div>
            </Card>
          </motion.div>
        )}

        <div className="flex items-center justify-center gap-8 mt-8 pb-24">
          <Button
            size="lg"
            variant="outline"
            className="w-16 h-16 rounded-full border-2 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
            onClick={() => handleVote(false)}
            data-testid="button-vote-no"
          >
            <X className="w-8 h-8" />
          </Button>
          <Button
            size="lg"
            className="w-16 h-16 rounded-full bg-primary"
            onClick={() => handleVote(true)}
            data-testid="button-vote-yes"
          >
            <Heart className="w-8 h-8" />
          </Button>
        </div>
      </div>
    </div>
  );
}
