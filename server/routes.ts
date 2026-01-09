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

  // ============ USER ROUTES ============
  
  // Create or get user (simple auth stub)
  app.post("/api/users", async (req, res) => {
    try {
      const { email, displayName } = req.body;
      if (!email) return res.status(400).json({ message: "Email required" });
      
      let user = await storage.getUserByEmail(email);
      if (!user) {
        user = await storage.createUser({ email, displayName });
      }
      res.status(201).json(user);
    } catch (err) {
      console.error("User creation error:", err);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.get("/api/users/:userId", async (req, res) => {
    const userId = parseInt(req.params.userId);
    const user = await storage.getUserById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  });

  // Get subscription plans
  app.get("/api/subscriptions/plans", (req, res) => {
    res.json([
      {
        code: "free",
        name: "Free",
        price: 0,
        benefits: ["5 swipes per day", "Basic recommendations", "View matches"]
      },
      {
        code: "premium",
        name: "Premium",
        price: 9.99,
        benefits: ["Unlimited swipes", "Smart AI recommendations", "Save favorites", "Priority support"]
      },
      {
        code: "groups",
        name: "Groups",
        price: 14.99,
        benefits: ["Everything in Premium", "Create voting groups", "Invite friends", "Decision history", "Group analytics"]
      }
    ]);
  });

  // Update user subscription
  app.post("/api/subscriptions/upgrade", async (req, res) => {
    try {
      const { userId, plan } = req.body;
      if (!userId || !plan) return res.status(400).json({ message: "userId and plan required" });
      
      const user = await storage.updateUserPlan(userId, plan);
      res.json(user);
    } catch (err) {
      console.error("Upgrade error:", err);
      res.status(500).json({ message: "Failed to upgrade plan" });
    }
  });

  // Check swipe limit
  app.get("/api/users/:userId/swipe-status", async (req, res) => {
    const userId = parseInt(req.params.userId);
    const user = await storage.getUserById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    
    const FREE_SWIPE_LIMIT = 5;
    const isPremium = user.plan === "premium" || user.plan === "groups";
    const swipesRemaining = isPremium ? Infinity : Math.max(0, FREE_SWIPE_LIMIT - (user.swipesUsedToday || 0));
    
    res.json({
      plan: user.plan,
      swipesUsedToday: user.swipesUsedToday || 0,
      swipesRemaining,
      canSwipe: isPremium || swipesRemaining > 0
    });
  });

  // Increment swipe count
  app.post("/api/users/:userId/swipe", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const user = await storage.incrementSwipeCount(userId);
      res.json(user);
    } catch (err) {
      res.status(500).json({ message: "Failed to record swipe" });
    }
  });

  // ============ FAVORITES ROUTES ============
  
  app.get("/api/favorites/:userId", async (req, res) => {
    const userId = parseInt(req.params.userId);
    const user = await storage.getUserById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.plan === "free") return res.status(403).json({ message: "Premium feature" });
    
    const favorites = await storage.getFavoritesByUser(userId);
    res.json(favorites);
  });

  app.post("/api/favorites", async (req, res) => {
    try {
      const { userId, restaurantId, name, cuisine, address, rating, priceLevel, imageUrl, category } = req.body;
      const user = await storage.getUserById(userId);
      if (!user) return res.status(404).json({ message: "User not found" });
      if (user.plan === "free") return res.status(403).json({ message: "Premium feature" });
      
      const favorite = await storage.createFavorite({
        userId, restaurantId, name, cuisine, address, rating, priceLevel, imageUrl, category
      });
      res.status(201).json(favorite);
    } catch (err) {
      console.error("Favorite creation error:", err);
      res.status(500).json({ message: "Failed to save favorite" });
    }
  });

  app.delete("/api/favorites/:userId/:restaurantId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const restaurantId = parseInt(req.params.restaurantId);
      await storage.deleteFavorite(userId, restaurantId);
      res.json({ message: "Favorite removed" });
    } catch (err) {
      res.status(500).json({ message: "Failed to remove favorite" });
    }
  });

  // ============ GROUP ROUTES ============
  
  // Generate invite code
  const generateInviteCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  };

  app.post("/api/groups", async (req, res) => {
    try {
      const { ownerId, name } = req.body;
      if (!ownerId || !name) return res.status(400).json({ message: "ownerId and name required" });
      
      const user = await storage.getUserById(ownerId);
      if (!user) return res.status(404).json({ message: "User not found" });
      if (user.plan !== "groups") return res.status(403).json({ message: "Groups plan required" });
      
      const inviteCode = generateInviteCode();
      const group = await storage.createGroup({ ownerId, name, inviteCode });
      
      // Add owner as a member
      await storage.addGroupMember({ groupId: group.id, userId: ownerId, role: "owner" });
      
      res.status(201).json(group);
    } catch (err) {
      console.error("Group creation error:", err);
      res.status(500).json({ message: "Failed to create group" });
    }
  });

  app.get("/api/groups/user/:userId", async (req, res) => {
    const userId = parseInt(req.params.userId);
    const groups = await storage.getGroupsByUser(userId);
    res.json(groups);
  });

  app.get("/api/groups/:groupId", async (req, res) => {
    const groupId = parseInt(req.params.groupId);
    const group = await storage.getGroupById(groupId);
    if (!group) return res.status(404).json({ message: "Group not found" });
    
    const members = await storage.getGroupMembers(groupId);
    res.json({ ...group, members });
  });

  app.post("/api/groups/join", async (req, res) => {
    try {
      const { userId, inviteCode } = req.body;
      if (!userId || !inviteCode) return res.status(400).json({ message: "userId and inviteCode required" });
      
      const group = await storage.getGroupByInviteCode(inviteCode.toUpperCase());
      if (!group) return res.status(404).json({ message: "Invalid invite code" });
      
      // Check if already a member
      const members = await storage.getGroupMembers(group.id);
      if (members.some(m => m.userId === userId)) {
        return res.json({ message: "Already a member", group });
      }
      
      await storage.addGroupMember({ groupId: group.id, userId, role: "member" });
      res.json({ message: "Joined group", group });
    } catch (err) {
      console.error("Group join error:", err);
      res.status(500).json({ message: "Failed to join group" });
    }
  });

  // ============ GROUP SESSION & VOTING ROUTES ============
  
  app.post("/api/groups/:groupId/sessions", async (req, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const { sessionId } = req.body;
      
      const groupSession = await storage.createGroupSession(groupId, sessionId);
      res.status(201).json(groupSession);
    } catch (err) {
      console.error("Group session error:", err);
      res.status(500).json({ message: "Failed to create group session" });
    }
  });

  app.get("/api/groups/:groupId/sessions/active", async (req, res) => {
    const groupId = parseInt(req.params.groupId);
    const session = await storage.getActiveGroupSession(groupId);
    res.json(session || null);
  });

  app.post("/api/groups/sessions/:sessionId/vote", async (req, res) => {
    try {
      const groupSessionId = parseInt(req.params.sessionId);
      const { restaurantId, userId, voteType } = req.body;
      
      const vote = await storage.createVote({ groupSessionId, restaurantId, userId, voteType });
      res.status(201).json(vote);
    } catch (err) {
      console.error("Vote error:", err);
      res.status(500).json({ message: "Failed to record vote" });
    }
  });

  app.get("/api/groups/sessions/:sessionId/votes", async (req, res) => {
    const groupSessionId = parseInt(req.params.sessionId);
    const votes = await storage.getVotesBySession(groupSessionId);
    
    // Aggregate votes by restaurant
    const voteCounts: Record<number, { likes: number; dislikes: number }> = {};
    votes.forEach(v => {
      if (!voteCounts[v.restaurantId]) {
        voteCounts[v.restaurantId] = { likes: 0, dislikes: 0 };
      }
      if (v.voteType === "like" || v.voteType === "super_like") {
        voteCounts[v.restaurantId].likes++;
      } else {
        voteCounts[v.restaurantId].dislikes++;
      }
    });
    
    res.json({ votes, aggregated: voteCounts });
  });

  app.post("/api/groups/sessions/:sessionId/decide", async (req, res) => {
    try {
      const groupSessionId = parseInt(req.params.sessionId);
      const { groupId, winningRestaurantId, winningRestaurantData, participantCount, totalVotes } = req.body;
      
      // Update session status
      await storage.updateGroupSessionStatus(groupSessionId, "decided", winningRestaurantId);
      
      // Create decision record
      const decision = await storage.createDecision({
        groupSessionId,
        groupId,
        winningRestaurantName: winningRestaurantData.name,
        winningRestaurantData,
        participantCount,
        totalVotes
      });
      
      res.status(201).json(decision);
    } catch (err) {
      console.error("Decision error:", err);
      res.status(500).json({ message: "Failed to record decision" });
    }
  });

  // ============ DECISION HISTORY ============
  
  app.get("/api/groups/:groupId/history", async (req, res) => {
    const groupId = parseInt(req.params.groupId);
    const decisions = await storage.getDecisionsByGroup(groupId);
    res.json(decisions);
  });

  return httpServer;
}
