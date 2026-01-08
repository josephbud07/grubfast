import { cn } from "@/lib/utils";

interface CuisineCardProps {
  name: string;
  color?: string;
  imageUrl?: string; // Optional image
}

// Generate a deterministic color based on string
const stringToColor = (str: string) => {
  const colors = [
    "from-orange-400 to-red-500",
    "from-blue-400 to-indigo-500",
    "from-green-400 to-emerald-500",
    "from-pink-400 to-rose-500",
    "from-purple-400 to-violet-500",
    "from-yellow-400 to-orange-500",
  ];
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

export function CuisineCard({ name, imageUrl }: CuisineCardProps) {
  const bgGradient = stringToColor(name);

  return (
    <div className="relative w-full h-full flex flex-col">
      <div className={cn("absolute inset-0 bg-gradient-to-br opacity-90", bgGradient)} />
      
      {imageUrl && (
        <img 
          src={imageUrl} 
          alt={name}
          className="absolute inset-0 w-full h-full object-cover opacity-50 mix-blend-overlay"
        />
      )}

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-8 text-center">
        <h2 className="text-4xl md:text-5xl font-display font-bold text-white drop-shadow-lg tracking-tight">
          {name}
        </h2>
        <p className="mt-4 text-white/80 font-medium text-lg uppercase tracking-widest text-shadow-sm">
          Are you craving this?
        </p>
      </div>

      <div className="relative z-10 p-8 bg-gradient-to-t from-black/50 to-transparent">
        <div className="flex justify-between items-center text-white/90 text-sm font-medium">
          <span>Swipe Left to Skip</span>
          <span>Swipe Right to Pick</span>
        </div>
      </div>
    </div>
  );
}
