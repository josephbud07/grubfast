import { Link, useLocation } from "wouter";
import { Utensils, Heart, Home, Users, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

export function Navigation() {
  const [location] = useLocation();

  const navItems = [
    { path: "/cuisines", icon: Utensils, label: "Cuisines" },
    { path: "/explore", icon: Home, label: "Discover" },
    { path: "/matches", icon: Heart, label: "Matches" },
    { path: "/groups", icon: Users, label: "Groups" },
    { path: "/subscription", icon: Crown, label: "Plans" },
  ];

  if (location === "/") return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 p-4 pb-6 bg-gradient-to-t from-background via-background to-transparent pointer-events-none">
      <div className="max-w-md mx-auto pointer-events-auto">
        <div className="flex items-center justify-around bg-card/80 backdrop-blur-lg border border-border/50 rounded-full shadow-lg p-2">
          {navItems.map((item) => {
            const isActive = location === item.path;
            return (
              <Link key={item.path} href={item.path} className={cn(
                "relative flex flex-col items-center justify-center w-12 h-12 rounded-full transition-all duration-300",
                isActive 
                  ? "text-primary bg-primary/10 scale-110" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}>
                <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                {isActive && (
                  <span className="absolute -bottom-1 w-1 h-1 rounded-full bg-primary" />
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
