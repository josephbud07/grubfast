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
  app.get(api.cuisines.list.path, (req, res) => {
    const mode = req.query.mode as string;
    if (mode === "nightlife") {
      return res.json(["Cocktail Bar", "Dive Bar", "Nightclub", "Wine Bar", "Brewery", "Pub", "Sports Bar", "Speakeasy"]);
    }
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

    const mode = session.mode || "food";

    if (!process.env.AI_INTEGRATIONS_OPENAI_API_KEY) {
      // Mock Data
      if (mode === "nightlife") {
        return res.json([
          { id: 3, name: "Neon Lounge", cuisine: "Cocktail Bar", rating: "4.7", priceLevel: "$$$", address: "789 Neon Way", imageUrl: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b" },
          { id: 4, name: "The Pub", cuisine: "Pub", rating: "4.2", priceLevel: "$$", address: "321 Oak St", imageUrl: "https://images.unsplash.com/photo-1572116469696-31de0f17cc34" },
        ]);
      }
      return res.json([
        { id: 1, name: "Mock Pizza", cuisine: "Italian", rating: "4.5", priceLevel: "$$", address: "123 Main St", imageUrl: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002" },
        { id: 2, name: "Mock Tacos", cuisine: "Mexican", rating: "4.8", priceLevel: "$", address: "456 Side St", imageUrl: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47" },
      ]);
    }

    try {
      const type = mode === "nightlife" ? "bars, clubs, and nightlife venues" : "restaurants";
      const categories = session.selectedCuisines?.join(", ") || "any";
      const prompt = `Suggest 5 popular ${type} in ${session.location} that match these categories: ${categories}. 
      Return JSON array with fields: name, cuisine, rating (0-5), priceLevel ($, $$, $$$), address, shortDescription. 
      Ensure the results are specifically for ${mode} and are currently highly rated in ${session.location}.`;

      const completion = await openai.chat.completions.create({
        messages: [
          { 
            role: "system", 
            content: `You are a helpful assistant that recommends ${mode === "nightlife" ? "nightlife venues" : "restaurants"}. Always respond with a JSON object containing an array named "restaurants".` 
          },
          { role: "user", content: prompt }
        ],
        model: "gpt-4o",
        response_format: { type: "json_object" },
      });

      const content = completion.choices[0].message.content;
      const data = JSON.parse(content || "{\"restaurants\": []}");
      
      const results = (data.restaurants || []).map((r: any, i: number) => {
        const query = `${r.name}, ${r.cuisine}, restaurant`.replace(/\s+/g, ',');
        return {
          id: i + 100,
          name: r.name,
          cuisine: r.cuisine,
          rating: String(r.rating),
          priceLevel: r.priceLevel,
          address: r.address,
          imageUrl: `https://source.unsplash.com/800x600/?${query}`
        };
      });
      
      res.json(results);
    } catch (error) {
      console.error("OpenAI Error:", error);
      res.json([
        { id: 1, name: "Fallback Spot", cuisine: mode === "nightlife" ? "Bar" : "American", rating: "4.0", priceLevel: "$$", address: "Downtown", imageUrl: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4" }
      ]);
    }
  });

  // Likes
  app.post(api.restaurants.swipe.path, async (req, res) => {
    try {
      const input = api.restaurants.swipe.input.parse(req.body);
      const like = await storage.createLike(input);
      res.status(201).json(like);
    } catch (err) {
      console.error("Swipe error:", err);
      res.status(500).json({ message: "Failed to record swipe" });
    }
  });

  app.get("/api/matches", async (req, res) => {
    const sessionId = req.query.sessionId as string;
    if (!sessionId) return res.status(400).json({ message: "Session ID required" });
    const matches = await storage.getLikes(sessionId);
    res.json(matches.filter(m => m.liked));
  });

  return httpServer;
}
