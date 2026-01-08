import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";
import { useLocation } from "wouter";

// Helper to manage session ID in localStorage
export function getStoredSessionId() {
  return localStorage.getItem("food_finder_session_id");
}

export function setStoredSessionId(id: string) {
  localStorage.setItem("food_finder_session_id", id);
}

export function useSession() {
  const sessionId = getStoredSessionId();
  
  return useQuery({
    queryKey: [api.sessions.get.path, sessionId],
    queryFn: async () => {
      if (!sessionId) return null;
      const url = buildUrl(api.sessions.get.path, { sessionId });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch session");
      return api.sessions.get.responses[200].parse(await res.json());
    },
    enabled: !!sessionId,
  });
}

export function useCreateSession() {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  return useMutation({
    mutationFn: async (data: z.infer<typeof api.sessions.create.input>) => {
      const res = await fetch(api.sessions.create.path, {
        method: api.sessions.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.sessions.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create session");
      }
      return api.sessions.create.responses[201].parse(await res.json());
    },
    onSuccess: (data) => {
      setStoredSessionId(data.sessionId);
      queryClient.setQueryData([api.sessions.get.path, data.sessionId], data);
      setLocation("/cuisines");
    },
  });
}

export function useUpdateSession() {
  const queryClient = useQueryClient();
  const sessionId = getStoredSessionId();

  return useMutation({
    mutationFn: async (data: z.infer<typeof api.sessions.update.input>) => {
      if (!sessionId) throw new Error("No active session");
      
      const url = buildUrl(api.sessions.update.path, { sessionId });
      const res = await fetch(url, {
        method: api.sessions.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) throw new Error("Failed to update session");
      return api.sessions.update.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.setQueryData([api.sessions.get.path, sessionId], data);
    },
  });
}

export function useCuisines(mode?: string) {
  return useQuery({
    queryKey: [api.cuisines.list.path, { mode }],
    queryFn: async () => {
      const url = mode ? `${api.cuisines.list.path}?mode=${mode}` : api.cuisines.list.path;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch cuisines");
      return api.cuisines.list.responses[200].parse(await res.json());
    },
  });
}

export function useRestaurants() {
  const sessionId = getStoredSessionId();
  
  return useQuery({
    queryKey: [api.restaurants.list.path, sessionId],
    queryFn: async () => {
      if (!sessionId) throw new Error("No active session");
      // Note: In a real app we'd construct URL with query params
      // But the api definition implies body or query? 
      // The schema says input: z.object({ sessionId }) but GET requests usually take query params.
      // We'll append ?sessionId=...
      const url = `${api.restaurants.list.path}?sessionId=${sessionId}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch restaurants");
      return api.restaurants.list.responses[200].parse(await res.json());
    },
    enabled: !!sessionId,
  });
}

export function useMatches() {
  const sessionId = getStoredSessionId();
  return useQuery({
    queryKey: ["/api/matches", sessionId],
    queryFn: async () => {
      if (!sessionId) return [];
      const res = await fetch(`/api/matches?sessionId=${sessionId}`);
      if (!res.ok) throw new Error("Failed to fetch matches");
      return res.json();
    },
    enabled: !!sessionId,
  });
}

export function useSwipeRestaurant() {
  return useMutation({
    mutationFn: async (data: z.infer<typeof api.restaurants.swipe.input>) => {
      const res = await fetch(api.restaurants.swipe.path, {
        method: api.restaurants.swipe.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to record swipe");
      return api.restaurants.swipe.responses[201].parse(await res.json());
    },
  });
}
