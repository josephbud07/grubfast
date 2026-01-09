import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Landing from "@/pages/Landing";
import CuisineSwipe from "@/pages/CuisineSwipe";
import Explore from "@/pages/Explore";
import Matches from "@/pages/Matches";
import Subscription from "@/pages/Subscription";
import Groups from "@/pages/Groups";
import Favorites from "@/pages/Favorites";
import NotFound from "@/pages/not-found";
import { Navigation } from "@/components/Navigation";

function Router() {
  return (
    <>
      <Switch>
        <Route path="/" component={Landing} />
        <Route path="/cuisines" component={CuisineSwipe} />
        <Route path="/explore" component={Explore} />
        <Route path="/matches" component={Matches} />
        <Route path="/subscription" component={Subscription} />
        <Route path="/groups" component={Groups} />
        <Route path="/favorites" component={Favorites} />
        <Route component={NotFound} />
      </Switch>
      <Navigation />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
