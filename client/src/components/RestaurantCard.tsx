import { Star, MapPin, DollarSign, ExternalLink } from "lucide-react";
import { type Restaurant } from "@shared/schema";

interface RestaurantCardProps {
  restaurant: Restaurant;
}

export function RestaurantCard({ restaurant }: RestaurantCardProps) {
  return (
    <div className="relative w-full h-full flex flex-col bg-card">
      {/* Image Section */}
      <div className="relative flex-1 bg-muted overflow-hidden">
        {restaurant.imageUrl ? (
          <img 
            src={restaurant.imageUrl} 
            alt={restaurant.name}
            className="w-full h-full object-cover transition-transform hover:scale-105 duration-700"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-100 text-muted-foreground">
            No Image Available
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-90" />
        
        <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-1 bg-primary text-primary-foreground text-xs font-bold rounded-md uppercase tracking-wider">
              {restaurant.cuisine}
            </span>
            {restaurant.rating && (
              <div className="flex items-center gap-1 bg-white/20 backdrop-blur-sm px-2 py-1 rounded-md text-xs font-semibold">
                <Star size={12} fill="currentColor" className="text-yellow-400" />
                <span>{restaurant.rating}</span>
              </div>
            )}
          </div>
          
          <h2 className="text-3xl font-display font-bold leading-tight mb-1">
            {restaurant.name}
          </h2>
          
          <div className="flex items-center text-white/80 text-sm gap-4">
            <div className="flex items-center gap-1">
              <MapPin size={14} />
              <span className="truncate max-w-[200px]">{restaurant.address}</span>
            </div>
            {restaurant.priceLevel && (
              <div className="flex items-center font-medium text-green-300">
                {restaurant.priceLevel}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Info Section */}
      <div className="p-6 bg-card border-t border-border/50">
        <div className="grid grid-cols-2 gap-4">
           <div className="bg-secondary/50 p-3 rounded-2xl flex flex-col items-center justify-center text-center">
             <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Source</span>
             <span className="font-display font-bold text-lg capitalize">{restaurant.source}</span>
           </div>
           <a 
             href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(restaurant.name + " " + restaurant.address)}`}
             target="_blank"
             rel="noreferrer"
             className="bg-primary/10 hover:bg-primary/20 transition-colors p-3 rounded-2xl flex flex-col items-center justify-center text-center group cursor-pointer"
           >
             <span className="text-xs text-primary/70 uppercase tracking-wider font-semibold mb-1 group-hover:text-primary transition-colors">Directions</span>
             <ExternalLink className="text-primary" size={20} />
           </a>
        </div>
      </div>
    </div>
  );
}
