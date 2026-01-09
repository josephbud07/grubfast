import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";
import bcrypt from "bcryptjs";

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
          { id: 3, name: "Neon Lounge", cuisine: "Cocktail Bar", rating: "4.7", priceLevel: "$$$", address: "789 Neon Way", imageUrl: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800&h=600&fit=crop", source: "Demo" },
          { id: 4, name: "The Pub", cuisine: "Pub", rating: "4.2", priceLevel: "$$", address: "321 Oak St", imageUrl: "https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=800&h=600&fit=crop", source: "Demo" },
          { id: 5, name: "Sky Rooftop Bar", cuisine: "Rooftop", rating: "4.8", priceLevel: "$$$", address: "100 High St", imageUrl: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=800&h=600&fit=crop", source: "Demo" },
        ]);
      }
      return res.json([
        { id: 1, name: "Giovanni's Trattoria", cuisine: "Italian", rating: "4.5", priceLevel: "$$", address: "123 Main St", imageUrl: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800&h=600&fit=crop", source: "Demo" },
        { id: 2, name: "El Mariachi", cuisine: "Mexican", rating: "4.8", priceLevel: "$", address: "456 Side St", imageUrl: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=800&h=600&fit=crop", source: "Demo" },
        { id: 6, name: "Tokyo Garden", cuisine: "Japanese", rating: "4.6", priceLevel: "$$$", address: "789 Sakura Ave", imageUrl: "https://images.unsplash.com/photo-1553621042-f6e147245754?w=800&h=600&fit=crop", source: "Demo" },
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
        const cuisineBase = mode === "nightlife" ? "bar,nightclub,nightlife" : `${r.cuisine.toLowerCase()},food,restaurant`;
        const uniqueId = Date.now() + i;
        const searchQuery = `${cuisineBase},${uniqueId}`;
        return {
          id: i + 100,
          name: r.name,
          cuisine: r.cuisine,
          rating: String(r.rating),
          priceLevel: r.priceLevel,
          address: r.address,
          imageUrl: `https://source.unsplash.com/800x600/?${searchQuery}`,
          source: "AI Recommended"
        };
      });
      
      res.json(results);
    } catch (error) {
      console.error("OpenAI Error:", error);
      res.json([
        { id: 1, name: "Fallback Spot", cuisine: mode === "nightlife" ? "Bar" : "American", rating: "4.0", priceLevel: "$$", address: "Downtown", imageUrl: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&h=600&fit=crop", source: "Fallback" }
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
  
  // Register new user
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password, displayName } = req.body;
      if (!email || !password) return res.status(400).json({ message: "Email and password required" });
      
      const existing = await storage.getUserByEmail(email);
      if (existing) return res.status(409).json({ message: "Email already registered" });
      
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({ email, password: hashedPassword, displayName });
      
      // Don't return password to client
      const { password: _, ...safeUser } = user;
      res.status(201).json(safeUser);
    } catch (err) {
      console.error("Registration error:", err);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  // Login user
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) return res.status(400).json({ message: "Email and password required" });
      
      const user = await storage.getUserByEmail(email);
      if (!user) return res.status(401).json({ message: "Invalid email or password" });
      
      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) return res.status(401).json({ message: "Invalid email or password" });
      
      // Don't return password to client
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.get("/api/users/:userId", async (req, res) => {
    const userId = parseInt(req.params.userId);
    const user = await storage.getUserById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    
    // Don't return password to client
    const { password: _, ...safeUser } = user;
    res.json(safeUser);
  });

  // Get premium info (single $2.99 one-time purchase)
  app.get("/api/premium/info", (req, res) => {
    res.json({
      price: 2.99,
      currency: "USD",
      type: "one-time",
      benefits: [
        "Unlimited swipes",
        "Smart AI recommendations", 
        "Save favorites",
        "Group Mode - decide with friends",
        "Premium support"
      ]
    });
  });

  // Purchase premium (one-time $2.99)
  app.post("/api/premium/purchase", async (req, res) => {
    try {
      const { userId } = req.body;
      if (!userId) return res.status(400).json({ message: "userId required" });
      
      const user = await storage.upgradeToPremium(userId);
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (err) {
      console.error("Purchase error:", err);
      res.status(500).json({ message: "Failed to process purchase" });
    }
  });

  // Check swipe limit (5 swipes per day, resets after 24 hours)
  app.get("/api/users/:userId/swipe-status", async (req, res) => {
    const userId = parseInt(req.params.userId);
    const user = await storage.getUserById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    
    // Check if 24 hours have passed since last reset
    const now = new Date();
    const lastReset = user.lastSwipeReset ? new Date(user.lastSwipeReset) : now;
    const hoursSinceReset = (now.getTime() - lastReset.getTime()) / (1000 * 60 * 60);
    
    let swipesUsedToday = user.swipesUsedToday || 0;
    if (hoursSinceReset >= 24) {
      // Reset swipes if 24 hours passed
      await storage.resetSwipeCount(userId);
      swipesUsedToday = 0;
    }
    
    const FREE_SWIPE_LIMIT = 5;
    const isPremium = user.isPremium || false;
    const swipesRemaining = isPremium ? 999 : Math.max(0, FREE_SWIPE_LIMIT - swipesUsedToday);
    
    res.json({
      isPremium,
      swipesUsedToday,
      swipesRemaining,
      canSwipe: isPremium || swipesRemaining > 0,
      nextResetHours: isPremium ? 0 : Math.max(0, 24 - hoursSinceReset)
    });
  });

  // Increment swipe count (skip for premium users)
  app.post("/api/users/:userId/swipe", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const user = await storage.getUserById(userId);
      if (!user) return res.status(404).json({ message: "User not found" });
      
      // Premium users don't consume swipes
      if (user.isPremium) {
        return res.json(user);
      }
      
      const updatedUser = await storage.incrementSwipeCount(userId);
      res.json(updatedUser);
    } catch (err) {
      res.status(500).json({ message: "Failed to record swipe" });
    }
  });

  // ============ FAVORITES ROUTES ============
  
  app.get("/api/favorites/:userId", async (req, res) => {
    const userId = parseInt(req.params.userId);
    const user = await storage.getUserById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (!user.isPremium) return res.status(403).json({ message: "Premium feature" });
    
    const favorites = await storage.getFavoritesByUser(userId);
    res.json(favorites);
  });

  app.post("/api/favorites", async (req, res) => {
    try {
      const { userId, restaurantId, name, cuisine, address, rating, priceLevel, imageUrl, category } = req.body;
      const user = await storage.getUserById(userId);
      if (!user) return res.status(404).json({ message: "User not found" });
      if (!user.isPremium) return res.status(403).json({ message: "Premium feature" });
      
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
      if (!user.isPremium) return res.status(403).json({ message: "Premium required for Group Mode" });
      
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
