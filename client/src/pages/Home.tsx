import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { setStoredSessionId } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { MapPin, DollarSign, Utensils, Moon, Users, Crown, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const formSchema = z.object({
  location: z.string().min(2, "Enter a location"),
  radius: z.array(z.number()),
  priceRange: z.array(z.string()),
  mode: z.enum(["food", "nightlife", "group"]),
  isAgeVerified: z.boolean(),
});

export default function Home() {
  const [, setLocation] = useLocation();
  const userId = localStorage.getItem("userId");
  const isGuest = localStorage.getItem("isGuest") === "true";
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    const premium = localStorage.getItem("isPremium");
    setIsPremium(premium === "true");
  }, []);

  const { data: user } = useQuery({
    queryKey: ["/api/users", userId],
    queryFn: async () => {
      if (!userId) return null;
      const res = await fetch(`/api/users/${userId}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!userId
  });

  useEffect(() => {
    if (user?.isPremium) {
      setIsPremium(true);
      localStorage.setItem("isPremium", "true");
    }
  }, [user]);

  const createSessionMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/sessions", data);
      return res.json();
    },
    onSuccess: (session) => {
      setStoredSessionId(session.sessionId);
      setLocation("/cuisines");
    }
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      location: "",
      radius: [5],
      priceRange: ["2", "3"],
      mode: "food",
      isAgeVerified: false,
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (values.mode === "nightlife" && !values.isAgeVerified) {
      form.setError("isAgeVerified", { message: "You must be 21+ to enter nightlife mode" });
      return;
    }

    if (values.mode === "group" && !isPremium) {
      setLocation("/store");
      return;
    }

    const sessionId = crypto.randomUUID();
    
    createSessionMutation.mutate({
      sessionId,
      location: values.location,
      radius: values.radius[0],
      priceRange: values.priceRange.join(","),
      mode: values.mode,
      isAgeVerified: values.isAgeVerified,
    });
  };

  const mode = form.watch("mode");

  const togglePrice = (val: string) => {
    const current = form.getValues("priceRange");
    if (current.includes(val)) {
      if (current.length > 1) {
        form.setValue("priceRange", current.filter(v => v !== val));
      }
    } else {
      form.setValue("priceRange", [...current, val]);
    }
  };

  const priceLabels = ["$", "$$", "$$$", "$$$$"];

  return (
    <div className="min-h-screen bg-background pb-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto p-6"
      >
        <header className="text-center mb-8 pt-6">
          <div className="w-14 h-14 mx-auto mb-3 rounded-xl bg-primary flex items-center justify-center">
            <span className="text-xl font-display font-bold text-black">GF</span>
          </div>
          <h1 className="text-2xl font-display font-bold">
            <span className="text-primary">Grub</span>
            <span className="text-foreground">Fast</span>
          </h1>
          {isPremium && (
            <Badge className="mt-2 bg-primary/20 text-primary">
              <Crown className="w-3 h-3 mr-1" /> Premium
            </Badge>
          )}
          {isGuest && (
            <Badge variant="secondary" className="mt-2">Guest Mode</Badge>
          )}
        </header>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="mode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base font-semibold">What are you looking for?</FormLabel>
                  <FormControl>
                    <div className="grid grid-cols-3 gap-2">
                      <Button
                        type="button"
                        variant={field.value === "food" ? "default" : "outline"}
                        onClick={() => field.onChange("food")}
                        className="h-20 flex-col gap-1"
                        data-testid="mode-food"
                      >
                        <Utensils size={24} />
                        <span>Food</span>
                      </Button>
                      <Button
                        type="button"
                        variant={field.value === "nightlife" ? "default" : "outline"}
                        onClick={() => field.onChange("nightlife")}
                        className="h-20 flex-col gap-1"
                        data-testid="mode-nightlife"
                      >
                        <Moon size={24} />
                        <span>Nightlife</span>
                      </Button>
                      <Button
                        type="button"
                        variant={field.value === "group" ? "default" : "outline"}
                        onClick={() => {
                          if (isPremium) {
                            field.onChange("group");
                          } else {
                            setLocation("/store");
                          }
                        }}
                        className="h-20 flex-col gap-1 relative"
                        data-testid="mode-group"
                      >
                        <Users size={24} />
                        <span>Group</span>
                        {!isPremium && (
                          <Lock className="w-3 h-3 absolute top-1 right-1 text-muted-foreground" />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                </FormItem>
              )}
            />

            {mode === "nightlife" && (
              <FormField
                control={form.control}
                name="isAgeVerified"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-xl border p-4">
                    <FormControl>
                      <input
                        type="checkbox"
                        className="h-4 w-4 mt-1"
                        checked={field.value}
                        onChange={field.onChange}
                        data-testid="checkbox-age"
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>I am 21+ or of legal drinking age</FormLabel>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2 text-base font-semibold">
                    <MapPin size={18} className="text-primary" />
                    Location
                  </FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="City, State or Zip Code" 
                      className="h-12 rounded-xl"
                      data-testid="input-location"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="radius"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center justify-between text-base font-semibold">
                    <span className="flex items-center gap-2">
                      <MapPin size={18} className="text-primary" />
                      Search Radius
                    </span>
                    <span className="font-bold text-primary">{field.value[0]} mi</span>
                  </FormLabel>
                  <FormControl>
                    <Slider
                      min={1}
                      max={25}
                      step={1}
                      value={field.value}
                      onValueChange={field.onChange}
                      className="py-4"
                      data-testid="slider-radius"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="priceRange"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2 text-base font-semibold">
                    <DollarSign size={18} className="text-primary" />
                    Price Range
                  </FormLabel>
                  <FormControl>
                    <div className="flex gap-2">
                      {priceLabels.map((label, i) => (
                        <Button
                          key={i}
                          type="button"
                          variant={field.value.includes(String(i + 1)) ? "default" : "outline"}
                          className="flex-1 h-12 text-lg font-semibold"
                          onClick={() => togglePrice(String(i + 1))}
                          data-testid={`price-${i + 1}`}
                        >
                          {label}
                        </Button>
                      ))}
                    </div>
                  </FormControl>
                </FormItem>
              )}
            />

            <Button 
              type="submit" 
              className="w-full h-14 text-lg font-bold"
              disabled={createSessionMutation.isPending}
              data-testid="button-start"
            >
              {createSessionMutation.isPending ? "Loading..." : "Start Swiping"}
            </Button>
          </form>
        </Form>
      </motion.div>
    </div>
  );
}
