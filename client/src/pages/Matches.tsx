import { useState, useEffect } from "react";
import { useMatches, useSession } from "@/hooks/use-session";
import { Loader2, MapPin, Star, Utensils, GlassWater, Bookmark, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Like, Favorite } from "@shared/schema";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Matches() {
  const [, setLocation] = useLocation();
  const { data: matches, isLoading: matchesLoading } = useMatches();
  const { data: session, isLoading: sessionLoading } = useSession();
  const [userId, setUserId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    setUserId(localStorage.getItem("userId"));
  }, []);

  const { data: favorites, isLoading: favoritesLoading } = useQuery<Favorite[]>({
    queryKey: ["/api/favorites", userId],
    queryFn: async () => {
      if (!userId) return [];
      const res = await fetch(`/api/favorites/${userId}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!userId,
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
  
  const foodMatches = (matches as Like[])?.filter(m => m.category === "food") || [];
  const nightlifeMatches = (matches as Like[])?.filter(m => m.category === "nightlife") || [];

  const isLoading = matchesLoading || sessionLoading;
  
  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  const MatchList = ({ items, emptyMessage }: { items: any[]; emptyMessage?: string }) => (
    <div className="space-y-4">
      {items.length === 0 ? (
        <div className="text-center py-12 px-6 bg-secondary/30 rounded-3xl border border-dashed border-border">
          <h3 className="text-lg font-semibold mb-2">{emptyMessage || "No matches yet"}</h3>
          <p className="text-muted-foreground mb-6">
            Keep swiping to find your favorites!
          </p>
          <Button onClick={() => setLocation("/explore")}>
            Start Exploring
          </Button>
        </div>
      ) : (
        items.map((match) => (
          <div key={match.id} className="bg-card rounded-2xl p-4 border border-border shadow-sm flex gap-4 items-center animate-in fade-in slide-in-from-bottom-2">
            <div className="w-20 h-20 rounded-xl bg-muted overflow-hidden flex-shrink-0">
              <img 
                src={match.imageUrl} 
                alt={match.name} 
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-start">
                <h3 className="font-bold text-lg truncate">{match.name}</h3>
                <div className="flex items-center gap-1 text-xs font-bold bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded">
                  <Star size={10} fill="currentColor" /> {match.rating}
                </div>
              </div>
              <p className="text-sm text-muted-foreground truncate flex items-center gap-1 mt-1">
                <MapPin size={12} /> {match.address}
              </p>
              <div className="flex items-center gap-2 mt-3">
                <span className="text-xs font-medium bg-muted px-2 py-0.5 rounded-full">
                  {match.cuisine}
                </span>
                <span className="text-xs font-medium text-primary">
                  {match.priceLevel}
                </span>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );

  const SavedList = ({ items }: { items: Favorite[] }) => (
    <div className="space-y-4">
      {items.length === 0 ? (
        <div className="text-center py-12 px-6 bg-secondary/30 rounded-3xl border border-dashed border-border">
          <Bookmark className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">No saved restaurants</h3>
          <p className="text-muted-foreground mb-6">
            Tap the bookmark icon while swiping to save restaurants for later!
          </p>
          <Button onClick={() => setLocation("/explore")}>
            Start Exploring
          </Button>
        </div>
      ) : (
        items.map((fav) => (
          <div key={fav.id} className="bg-card rounded-2xl p-4 border border-border shadow-sm flex gap-4 items-center animate-in fade-in slide-in-from-bottom-2">
            <div className="w-20 h-20 rounded-xl bg-muted overflow-hidden flex-shrink-0">
              <img 
                src={fav.imageUrl || ""} 
                alt={fav.name} 
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-start">
                <h3 className="font-bold text-lg truncate">{fav.name}</h3>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  onClick={() => removeFavoriteMutation.mutate(fav.restaurantId)}
                  data-testid={`button-remove-saved-${fav.id}`}
                >
                  <Trash2 size={16} />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground truncate flex items-center gap-1 mt-1">
                <MapPin size={12} /> {fav.address}
              </p>
              <div className="flex items-center gap-2 mt-3">
                <span className="text-xs font-medium bg-muted px-2 py-0.5 rounded-full">
                  {fav.cuisine}
                </span>
                <span className="text-xs font-medium text-primary">
                  {fav.priceLevel}
                </span>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-md mx-auto p-6">
        <header className="mb-8">
          <h1 className="text-3xl font-display font-bold text-foreground">My Matches</h1>
          <p className="text-muted-foreground">Your curated collection</p>
        </header>

        <Tabs defaultValue={session?.mode || "food"} className="w-full">
          <TabsList className="w-full grid grid-cols-3 mb-8 bg-muted/50 p-1 rounded-2xl h-14">
            <TabsTrigger value="food" className="rounded-xl flex gap-2 items-center" data-testid="tab-food">
              <Utensils size={18} /> Food
            </TabsTrigger>
            <TabsTrigger value="nightlife" className="rounded-xl flex gap-2 items-center" data-testid="tab-nightlife">
              <GlassWater size={18} /> Nightlife
            </TabsTrigger>
            <TabsTrigger value="saved" className="rounded-xl flex gap-2 items-center" data-testid="tab-saved">
              <Bookmark size={18} /> Saved
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="food" className="mt-0">
            <MatchList items={foodMatches} />
          </TabsContent>
          
          <TabsContent value="nightlife" className="mt-0">
            <MatchList items={nightlifeMatches} />
          </TabsContent>

          <TabsContent value="saved" className="mt-0">
            <SavedList items={favorites || []} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}