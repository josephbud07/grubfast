import { useState } from "react";
import { useMatches, useSession } from "@/hooks/use-session";
import { Loader2, MapPin, Star, Utensils, GlassWater } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Like } from "@shared/schema";

export default function Matches() {
  const [, setLocation] = useLocation();
  const { data: matches, isLoading: matchesLoading } = useMatches();
  const { data: session, isLoading: sessionLoading } = useSession();
  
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

  const MatchList = ({ items }: { items: any[] }) => (
    <div className="space-y-4">
      {items.length === 0 ? (
        <div className="text-center py-12 px-6 bg-secondary/30 rounded-3xl border border-dashed border-border">
          <h3 className="text-lg font-semibold mb-2">No matches yet</h3>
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

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-md mx-auto p-6">
        <header className="mb-8">
          <h1 className="text-3xl font-display font-bold text-foreground">My Matches</h1>
          <p className="text-muted-foreground">Your curated collection</p>
        </header>

        <Tabs defaultValue={session?.mode || "food"} className="w-full">
          <TabsList className="w-full grid grid-cols-2 mb-8 bg-muted/50 p-1 rounded-2xl h-14">
            <TabsTrigger value="food" className="rounded-xl flex gap-2 items-center">
              <Utensils size={18} /> Food
            </TabsTrigger>
            <TabsTrigger value="nightlife" className="rounded-xl flex gap-2 items-center">
              <GlassWater size={18} /> Nightlife
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="food" className="mt-0">
            <MatchList items={foodMatches} />
          </TabsContent>
          
          <TabsContent value="nightlife" className="mt-0">
            <MatchList items={nightlifeMatches} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}