import { Link, useLocation } from "wouter";
import { Home, Heart, ShoppingBag, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export function Navigation() {
  const [location] = useLocation();

  const navItems = [
    { path: "/home", icon: Home, label: "Home" },
    { path: "/matches", icon: Heart, label: "Matches" },
    { path: "/groups", icon: Users, label: "Groups" },
    { path: "/store", icon: ShoppingBag, label: "Store" },
  ];

  // Hide navigation on auth page and cuisine selection
  if (location === "/" || location === "/cuisines") return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 p-4 pb-6 bg-gradient-to-t from-background via-background to-transparent pointer-events-none">
      <div className="max-w-md mx-auto pointer-events-auto">
        <div className="flex items-center justify-around bg-card/80 backdrop-blur-lg border border-border/50 rounded-full shadow-lg p-2">
          {navItems.map((item) => {
            const isActive = location === item.path;
            return (
              <Link 
                key={item.path} 
                href={item.path} 
                className={cn(
                  "relative flex flex-col items-center justify-center w-14 h-14 rounded-full transition-all duration-300",
                  isActive 
                    ? "text-primary bg-primary/10 scale-110" 
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
                data-testid={`nav-${item.label.toLowerCase()}`}
              >
                <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                <span className="text-[10px] mt-1">{item.label}</span>
                {isActive && (
                  <span className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-primary" />
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
