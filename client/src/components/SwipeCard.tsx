import { motion, useMotionValue, useTransform, useAnimation, PanInfo } from "framer-motion";
import { useState } from "react";
import { X, Heart, Check } from "lucide-react";

interface SwipeCardProps {
  children: React.ReactNode;
  onSwipeRight: () => void;
  onSwipeLeft: () => void;
  disabled?: boolean;
}

export function SwipeCard({ children, onSwipeRight, onSwipeLeft, disabled }: SwipeCardProps) {
  const x = useMotionValue(0);
  const controls = useAnimation();
  const rotate = useTransform(x, [-200, 200], [-15, 15]);
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 1, 1, 1, 0]);
  
  // Visual indicators
  const rightOpacity = useTransform(x, [20, 100], [0, 1]);
  const leftOpacity = useTransform(x, [-20, -100], [0, 1]);
  const rightColor = useTransform(x, [20, 100], ["rgba(34, 197, 94, 0)", "rgba(34, 197, 94, 0.2)"]);
  const leftColor = useTransform(x, [-20, -100], ["rgba(239, 68, 68, 0)", "rgba(239, 68, 68, 0.2)"]);

  const [exitX, setExitX] = useState<number | null>(null);

  const handleDragEnd = async (event: any, info: PanInfo) => {
    const offset = info.offset.x;
    const velocity = info.velocity.x;

    if (offset > 100 || velocity > 500) {
      setExitX(300);
      onSwipeRight();
    } else if (offset < -100 || velocity < -500) {
      setExitX(-300);
      onSwipeLeft();
    } else {
      controls.start({ x: 0, opacity: 1 });
    }
  };

  return (
    <motion.div
      drag={disabled ? false : "x"}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={handleDragEnd}
      animate={controls}
      style={{ x, rotate, opacity }}
      initial={{ scale: 0.95, opacity: 0, y: 20 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ x: exitX || 0, opacity: 0, transition: { duration: 0.2 } }}
      whileTap={{ scale: 1.02 }}
      className="absolute inset-0 cursor-grab active:cursor-grabbing touch-none select-none"
    >
      <div className="relative w-full h-full rounded-3xl overflow-hidden bg-card border border-border/50 shadow-xl">
        {/* Swipe Indicators */}
        <motion.div 
          style={{ opacity: rightOpacity, background: rightColor }}
          className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
        >
          <div className="bg-green-500/80 rounded-full p-4 text-white backdrop-blur-sm">
            <Heart size={48} fill="currentColor" />
          </div>
        </motion.div>

        <motion.div 
          style={{ opacity: leftOpacity, background: leftColor }}
          className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
        >
          <div className="bg-red-500/80 rounded-full p-4 text-white backdrop-blur-sm">
            <X size={48} />
          </div>
        </motion.div>

        {children}
      </div>
    </motion.div>
  );
}
