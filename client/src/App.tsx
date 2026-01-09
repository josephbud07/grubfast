import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import AuthLanding from "@/pages/AuthLanding";
import Home from "@/pages/Home";
import CuisineSwipe from "@/pages/CuisineSwipe";
import Explore from "@/pages/Explore";
import Matches from "@/pages/Matches";
import Store from "@/pages/Store";
import Groups from "@/pages/Groups";
import GroupSelection from "@/pages/GroupSelection";
import NotFound from "@/pages/not-found";
import { Navigation } from "@/components/Navigation";

function Router() {
  return (
    <>
      <Switch>
        <Route path="/" component={AuthLanding} />
        <Route path="/home" component={Home} />
        <Route path="/cuisines" component={CuisineSwipe} />
        <Route path="/explore" component={Explore} />
        <Route path="/matches" component={Matches} />
        <Route path="/store" component={Store} />
        <Route path="/groups" component={Groups} />
        <Route path="/group-selection" component={GroupSelection} />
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
