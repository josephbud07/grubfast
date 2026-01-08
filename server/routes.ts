import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";

// Initialize OpenAI client - Replit handles the key via the integration
const openai = new OpenAI({ 
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || "mock-key",
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL 
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Session Management
  app.post(api.sessions.create.path, async (req, res) => {
    try {
      const input = api.sessions.create.input.parse(req.body);
      const session = await storage.createSession(input);
      res.status(201).json(session);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get(api.sessions.get.path, async (req, res) => {
    const session = await storage.getSession(req.params.sessionId);
    if (!session) return res.status(404).json({ message: "Session not found" });
    res.json(session);
  });

  app.patch(api.sessions.update.path, async (req, res) => {
    try {
      const input = api.sessions.update.input.parse(req.body);
      if (!input.selectedCuisines) return res.status(400).json({ message: "No cuisines provided" });
      const session = await storage.updateSessionCuisines(req.params.sessionId, input.selectedCuisines);
      res.json(session);
    } catch (err) {
      res.status(404).json({ message: "Session not found or invalid input" });
    }
  });

  // Cuisines
  app.get(api.cuisines.list.path, (_req, res) => {
    const cuisines = [
      "Italian", "Mexican", "Japanese", "Chinese", "Indian", 
      "Thai", "American", "French", "Mediterranean", "Korean", "Vietnamese"
    ];
    res.json(cuisines);
  });

  // Restaurants (AI Powered)
  app.get(api.restaurants.list.path, async (req, res) => {
    const sessionId = req.query.sessionId as string;
    const session = await storage.getSession(sessionId);
    
    if (!session) return res.status(404).json({ message: "Session not found" });

    // Try to get from DB first (if we cached them)
    // For MVP, let's just ask OpenAI every time or use mock data if no key
    
    if (!process.env.OPENAI_API_KEY) {
      // Mock Data
      return res.json([
        { id: 1, name: "Mock Pizza", cuisine: "Italian", rating: "4.5", priceLevel: "$$", address: "123 Main St", imageUrl: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002" },
        { id: 2, name: "Mock Tacos", cuisine: "Mexican", rating: "4.8", priceLevel: "$", address: "456 Side St", imageUrl: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47" },
      ]);
    }

    try {
      const prompt = `Suggest 5 popular restaurants in ${session.location} that serve ${session.selectedCuisines?.join(", ") || "food"}. 
      Return JSON array with fields: name, cuisine, rating (0-5), priceLevel ($, $$, $$$), address, shortDescription.`;

      const completion = await openai.chat.completions.create({
        messages: [{ role: "user", content: prompt }],
        model: "gpt-4o",
        response_format: { type: "json_object" },
      });

      const content = completion.choices[0].message.content;
      const data = JSON.parse(content || "{\"restaurants\": []}");
      
      // Transform and return (we could save to DB here)
      const results = (data.restaurants || []).map((r: any, i: number) => ({
        id: i + 100, // Pseudo ID
        name: r.name,
        cuisine: r.cuisine,
        rating: String(r.rating),
        priceLevel: r.priceLevel,
        address: r.address,
        imageUrl: `https://source.unsplash.com/800x600/?restaurant,${r.cuisine}`
      }));
      
      res.json(results);
    } catch (error) {
      console.error("OpenAI Error:", error);
      // Fallback
      res.json([
        { id: 1, name: "Fallback Bistro", cuisine: "American", rating: "4.0", priceLevel: "$$", address: "Downtown", imageUrl: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4" }
      ]);
    }
  });

  // Likes
  app.post(api.restaurants.swipe.path, async (req, res) => {
    const input = api.restaurants.swipe.input.parse(req.body);
    const like = await storage.createLike(input);
    res.status(201).json(like);
  });

  return httpServer;
}
