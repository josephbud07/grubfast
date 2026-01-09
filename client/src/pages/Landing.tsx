import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCreateSession } from "@/hooks/use-session";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Loader2, MapPin, DollarSign, Utensils, Mail } from "lucide-react";
import { motion } from "framer-motion";
import { apiRequest } from "@/lib/queryClient";

const formSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  location: z.string().min(2, "Please enter a valid location"),
  radius: z.array(z.number()).min(1),
  priceRange: z.array(z.string()).min(1, "Select at least one price range"),
  mode: z.enum(["food", "nightlife"]),
  isAgeVerified: z.boolean(),
});

export default function Landing() {
  const { mutate: createSession, isPending } = useCreateSession();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: localStorage.getItem("userEmail") || "",
      location: "",
      radius: [5],
      priceRange: ["2", "3"],
      mode: "food",
      isAgeVerified: false,
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (values.mode === "nightlife" && !values.isAgeVerified) {
      form.setError("isAgeVerified", { message: "You must be 21+ to enter nightlife mode" });
      return;
    }

    try {
      const userRes = await apiRequest("POST", "/api/users", { 
        email: values.email, 
        displayName: values.email.split("@")[0] 
      });
      const user = await userRes.json();
      localStorage.setItem("userId", String(user.id));
      localStorage.setItem("userEmail", values.email);
    } catch (err) {
      console.error("Failed to create/get user:", err);
    }

    const sessionId = crypto.randomUUID();
    
    createSession({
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
      form.setValue("priceRange", current.filter(v => v !== val));
    } else {
      form.setValue("priceRange", [...current, val]);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-primary text-black shadow-lg shadow-primary/30 mb-6 rotate-3">
            <Utensils size={32} />
          </div>
          <h1 className="text-4xl font-display font-extrabold text-white mb-2">
            Hungry?
          </h1>
          <p className="text-muted-foreground text-lg">
            Let's find the perfect spot for you.
          </p>
        </div>

        <div className="bg-card border border-border/50 rounded-3xl shadow-xl shadow-black/5 p-6 md:p-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              
              <FormField
                control={form.control}
                name="mode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2 text-base font-semibold">
                      Mode
                    </FormLabel>
                    <FormControl>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant={field.value === "food" ? "default" : "outline"}
                          className={`flex-1 rounded-xl ${field.value === "food" ? "bg-primary text-black" : "border-primary text-primary hover:bg-primary/10"}`}
                          onClick={() => {
                            field.onChange("food");
                            form.setValue("isAgeVerified", false);
                          }}
                        >
                          Food
                        </Button>
                        <Button
                          type="button"
                          variant={field.value === "nightlife" ? "default" : "outline"}
                          className={`flex-1 rounded-xl ${field.value === "nightlife" ? "bg-primary text-black" : "border-primary text-primary hover:bg-primary/10"}`}
                          onClick={() => field.onChange("nightlife")}
                        >
                          Nightlife (21+)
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
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          I am 21+ or of legal drinking age
                        </FormLabel>
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2 text-base font-semibold">
                      <Mail size={18} className="text-primary" />
                      Your Email
                    </FormLabel>
                    <FormControl>
                      <Input 
                        type="email"
                        placeholder="you@example.com" 
                        className="h-12 rounded-xl border-2 focus-visible:ring-primary/20 text-lg"
                        data-testid="input-email"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2 text-base font-semibold">
                      <MapPin size={18} className="text-primary" />
                      Where are you?
                    </FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="City, neighborhood, or zip..." 
                        className="h-12 rounded-xl border-2 focus-visible:ring-primary/20 text-lg"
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
                    <FormLabel className="flex justify-between items-center text-base font-semibold">
                      <span>Distance</span>
                      <span className="text-primary font-bold">{field.value} miles</span>
                    </FormLabel>
                    <FormControl>
                      <div className="pt-2 px-1">
                        <Slider
                          min={1}
                          max={30}
                          step={1}
                          value={field.value}
                          onValueChange={field.onChange}
                          className="py-4"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="priceRange"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2 text-base font-semibold mb-3">
                      <DollarSign size={18} className="text-primary" />
                      Pricing
                    </FormLabel>
                    <FormControl>
                      <div className="flex gap-2">
                        {["1", "2", "3", "4"].map((price) => {
                          const isSelected = field.value.includes(price);
                          return (
                            <button
                              key={price}
                              type="button"
                              onClick={() => togglePrice(price)}
                              className={`
                                flex-1 py-3 rounded-xl font-bold transition-all duration-200 border-2
                                ${isSelected 
                                  ? "border-primary bg-primary/10 text-primary shadow-inner" 
                                  : "border-border bg-background hover:border-primary/50 text-muted-foreground"
                                }
                              `}
                            >
                              {"$".repeat(parseInt(price))}
                            </button>
                          );
                        })}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full h-14 text-lg rounded-2xl font-bold bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300 transform hover:-translate-y-1 active:translate-y-0"
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Starting Engine...
                  </>
                ) : (
                  "Start Discovery"
                )}
              </Button>
            </form>
          </Form>
        </div>
      </motion.div>
    </div>
  );
}
