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

// Curated cuisine images - direct Unsplash URLs that always work
const cuisineImages: Record<string, string[]> = {
  "italian": [
    "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1555992336-03a23c7b20ee?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1579684947550-22e945225d9a?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=800&h=600&fit=crop",
  ],
  "mexican": [
    "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1552332386-f8dd00dc2f85?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1613514785940-daed07799d9b?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=800&h=600&fit=crop",
  ],
  "japanese": [
    "https://images.unsplash.com/photo-1553621042-f6e147245754?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1580822184713-fc5400e7fe10?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1611143669185-af224c5e3252?w=800&h=600&fit=crop",
  ],
  "chinese": [
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1525755662778-989d0524087e?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=800&h=600&fit=crop",
  ],
  "indian": [
    "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1596797038530-2c107229654b?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=800&h=600&fit=crop",
  ],
  "thai": [
    "https://images.unsplash.com/photo-1562565652-a0d8f0c59eb4?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1559314809-0d155014e29e?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1569562211093-4ed0d0758f12?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1607330289024-1535c6b4e1c1?w=800&h=600&fit=crop",
  ],
  "american": [
    "https://images.unsplash.com/photo-1550547660-d9450f859349?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1551782450-a2132b4ba21d?w=800&h=600&fit=crop",
  ],
  "french": [
    "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1555126634-323283e090fa?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1559847844-5315695dadae?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1587314168485-3236d6710814?w=800&h=600&fit=crop",
  ],
  "mediterranean": [
    "https://images.unsplash.com/photo-1544025162-d76694265947?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1559847844-5315695dadae?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1529042410759-befb1204b468?w=800&h=600&fit=crop",
  ],
  "korean": [
    "https://images.unsplash.com/photo-1590301157890-4810ed352733?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1583224944335-af4854d0a481?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1635363638580-c2809d049eee?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1632709810780-b5a4343cebec?w=800&h=600&fit=crop",
  ],
  "vietnamese": [
    "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1503764654157-72d979d9af2f?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1576577445504-6af96477db52?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1555126634-323283e090fa?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1569058242567-93de6f36f8e6?w=800&h=600&fit=crop",
  ],
  "nightlife": [
    "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&h=600&fit=crop",
  ],
  "default": [
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1552566626-52f8b828add9?w=800&h=600&fit=crop",
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&h=600&fit=crop",
  ],
};

function getRestaurantImage(cuisine: string, index: number, isNightlife: boolean): string {
  const key = isNightlife ? "nightlife" : cuisine.toLowerCase();
  const images = cuisineImages[key] || cuisineImages["default"];
  return images[index % images.length];
}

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
        return {
          id: i + 100,
          name: r.name,
          cuisine: r.cuisine,
          rating: String(r.rating),
          priceLevel: r.priceLevel,
          address: r.address,
          imageUrl: getRestaurantImage(r.cuisine, i, mode === "nightlife"),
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
    
    const FREE_SWIPE_LIMIT = 15;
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

  // Get group members
  app.get("/api/groups/:groupId/members", async (req, res) => {
    const groupId = parseInt(req.params.groupId);
    const members = await storage.getGroupMembers(groupId);
    
    // Enrich with user info
    const enriched = await Promise.all(members.map(async (m) => {
      const user = await storage.getUserById(m.userId);
      return {
        ...m,
        user: user ? { id: user.id, displayName: user.displayName, email: user.email } : null
      };
    }));
    
    res.json(enriched);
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

  // ============ FRIENDS ROUTES ============
  
  // Add friend by email
  app.post("/api/friends/add", async (req, res) => {
    try {
      const { userId, friendEmail } = req.body;
      if (!userId || !friendEmail) return res.status(400).json({ message: "User ID and friend email required" });
      
      const friend = await storage.getUserByEmail(friendEmail);
      if (!friend) return res.status(404).json({ message: "User not found with that email" });
      if (friend.id === userId) return res.status(400).json({ message: "Cannot add yourself as a friend" });
      
      const friendRequest = await storage.addFriend(userId, friend.id);
      res.status(201).json({ ...friendRequest, friendUser: { id: friend.id, displayName: friend.displayName, email: friend.email } });
    } catch (err) {
      console.error("Add friend error:", err);
      res.status(500).json({ message: "Failed to add friend" });
    }
  });
  
  // Accept friend request
  app.post("/api/friends/accept", async (req, res) => {
    try {
      const { userId, friendId } = req.body;
      const friendship = await storage.acceptFriend(userId, friendId);
      res.json(friendship);
    } catch (err) {
      console.error("Accept friend error:", err);
      res.status(500).json({ message: "Failed to accept friend request" });
    }
  });
  
  // Get friends list
  app.get("/api/friends/:userId", async (req, res) => {
    const userId = parseInt(req.params.userId);
    const friendships = await storage.getFriends(userId);
    
    // Enrich with user info
    const enriched = await Promise.all(friendships.map(async (f) => {
      const otherUserId = f.userId === userId ? f.friendId : f.userId;
      const otherUser = await storage.getUserById(otherUserId);
      return {
        ...f,
        friend: otherUser ? { id: otherUser.id, displayName: otherUser.displayName, email: otherUser.email } : null
      };
    }));
    
    res.json(enriched);
  });
  
  // Get pending friend requests
  app.get("/api/friends/:userId/pending", async (req, res) => {
    const userId = parseInt(req.params.userId);
    const pending = await storage.getPendingFriendRequests(userId);
    
    // Enrich with requester info
    const enriched = await Promise.all(pending.map(async (f) => {
      const requester = await storage.getUserById(f.userId);
      return {
        ...f,
        requester: requester ? { id: requester.id, displayName: requester.displayName, email: requester.email } : null
      };
    }));
    
    res.json(enriched);
  });

  // ============ GROUP COLLABORATIVE SWIPING ============
  
  // Record a group swipe
  app.post("/api/groups/:groupId/swipe", async (req, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const { groupSessionId, restaurantId, restaurantName, restaurantData, userId, liked } = req.body;
      
      // Record the swipe
      const swipe = await storage.createGroupSwipe({
        groupId,
        groupSessionId,
        restaurantId,
        restaurantName,
        restaurantData,
        userId,
        liked
      });
      
      // Check if all group members have swiped on this restaurant
      const members = await storage.getGroupMembers(groupId);
      const allSwipes = await storage.getGroupSwipes(groupSessionId, restaurantId);
      
      // If all members swiped and all liked - it's a match!
      if (allSwipes.length >= members.length) {
        const allLiked = allSwipes.every(s => s.liked);
        if (allLiked) {
          const match = await storage.createGroupMatch({
            groupId,
            groupSessionId,
            restaurantId,
            restaurantName: restaurantName || "Unknown",
            restaurantData
          });
          return res.status(201).json({ swipe, match, isMatch: true });
        }
      }
      
      res.status(201).json({ swipe, isMatch: false, swipedCount: allSwipes.length, memberCount: members.length });
    } catch (err) {
      console.error("Group swipe error:", err);
      res.status(500).json({ message: "Failed to record group swipe" });
    }
  });
  
  // Get group matches
  app.get("/api/groups/:groupId/matches", async (req, res) => {
    const { groupSessionId } = req.query;
    if (!groupSessionId) return res.status(400).json({ message: "Group session ID required" });
    const matches = await storage.getGroupMatches(parseInt(groupSessionId as string));
    res.json(matches);
  });
  
  // Invite friend to group (creates member and sends notification)
  app.post("/api/groups/:groupId/invite", async (req, res) => {
    try {
      const groupId = parseInt(req.params.groupId);
      const { email } = req.body;
      
      const user = await storage.getUserByEmail(email);
      if (!user) return res.status(404).json({ message: "User not found with that email" });
      
      // Check if already a member
      const members = await storage.getGroupMembers(groupId);
      if (members.some(m => m.userId === user.id)) {
        return res.status(400).json({ message: "User is already a member of this group" });
      }
      
      // Add as member
      const member = await storage.addGroupMember({ groupId, userId: user.id, role: "member" });
      res.status(201).json({ member, user: { id: user.id, displayName: user.displayName, email: user.email } });
    } catch (err) {
      console.error("Group invite error:", err);
      res.status(500).json({ message: "Failed to invite to group" });
    }
  });

  // ==========================================
  // NEW GROUP MODE FLOW - Individual Picks + Selection Round
  // ==========================================

  // Initialize member status for individual picking phase
  app.post("/api/groups/:groupId/sessions/:sessionId/member-status", async (req, res) => {
    try {
      const sessionId = parseInt(req.params.sessionId);
      const { userId } = req.body;
      
      // Check if status already exists
      const existing = await storage.getGroupMemberStatus(sessionId, userId);
      if (existing) return res.json(existing);
      
      const status = await storage.createGroupMemberStatus({
        groupSessionId: sessionId,
        userId,
        status: "picking"
      });
      res.status(201).json(status);
    } catch (err) {
      console.error("Create member status error:", err);
      res.status(500).json({ message: "Failed to create member status" });
    }
  });

  // Get member's picking status
  app.get("/api/groups/:groupId/sessions/:sessionId/member-status/:userId", async (req, res) => {
    const sessionId = parseInt(req.params.sessionId);
    const userId = parseInt(req.params.userId);
    const status = await storage.getGroupMemberStatus(sessionId, userId);
    res.json(status || { status: "picking" });
  });

  // Get all member statuses for a session
  app.get("/api/groups/:groupId/sessions/:sessionId/all-statuses", async (req, res) => {
    const sessionId = parseInt(req.params.sessionId);
    const statuses = await storage.getAllGroupMemberStatuses(sessionId);
    const members = await storage.getGroupMembers(parseInt(req.params.groupId));
    res.json({ statuses, totalMembers: members.length, allDone: statuses.filter(s => s.status === "done").length === members.length });
  });

  // Save a member's individual pick (restaurant they liked)
  app.post("/api/groups/:groupId/sessions/:sessionId/picks", async (req, res) => {
    try {
      const sessionId = parseInt(req.params.sessionId);
      const { userId, restaurantId, restaurantName, restaurantData } = req.body;
      
      const pick = await storage.createGroupMemberPick({
        groupSessionId: sessionId,
        userId,
        restaurantId,
        restaurantName,
        restaurantData
      });
      res.status(201).json(pick);
    } catch (err) {
      console.error("Save pick error:", err);
      res.status(500).json({ message: "Failed to save pick" });
    }
  });

  // Get member's picks
  app.get("/api/groups/:groupId/sessions/:sessionId/picks/:userId", async (req, res) => {
    const sessionId = parseInt(req.params.sessionId);
    const userId = parseInt(req.params.userId);
    const picks = await storage.getGroupMemberPicks(sessionId, userId);
    res.json(picks);
  });

  // Get all picks for selection round (combined from all members)
  app.get("/api/groups/:groupId/sessions/:sessionId/all-picks", async (req, res) => {
    const sessionId = parseInt(req.params.sessionId);
    const picks = await storage.getAllGroupMemberPicks(sessionId);
    
    // Group by restaurant, removing duplicates
    const restaurantMap = new Map();
    picks.forEach(pick => {
      if (!restaurantMap.has(pick.restaurantId)) {
        restaurantMap.set(pick.restaurantId, {
          ...pick,
          pickedBy: [pick.userId],
          pickCount: 1
        });
      } else {
        const existing = restaurantMap.get(pick.restaurantId);
        existing.pickedBy.push(pick.userId);
        existing.pickCount++;
      }
    });
    
    res.json(Array.from(restaurantMap.values()));
  });

  // Mark member as done picking
  app.post("/api/groups/:groupId/sessions/:sessionId/done", async (req, res) => {
    try {
      const sessionId = parseInt(req.params.sessionId);
      const groupId = parseInt(req.params.groupId);
      const { userId } = req.body;
      
      // Update or create member status
      let status = await storage.getGroupMemberStatus(sessionId, userId);
      if (status) {
        status = await storage.updateGroupMemberStatus(sessionId, userId, "done");
      } else {
        status = await storage.createGroupMemberStatus({
          groupSessionId: sessionId,
          userId,
          status: "done"
        });
      }
      
      // Check if all members are done
      const allStatuses = await storage.getAllGroupMemberStatuses(sessionId);
      const members = await storage.getGroupMembers(groupId);
      const doneCount = allStatuses.filter(s => s.status === "done").length;
      
      // If all done, move to selection phase
      if (doneCount >= members.length) {
        await storage.updateGroupSessionPhase(sessionId, "selection");
        return res.json({ status, allDone: true, phase: "selection" });
      }
      
      res.json({ status, allDone: false, doneCount, totalMembers: members.length });
    } catch (err) {
      console.error("Mark done error:", err);
      res.status(500).json({ message: "Failed to mark as done" });
    }
  });

  // Get session phase
  app.get("/api/groups/:groupId/sessions/:sessionId/phase", async (req, res) => {
    const sessionId = parseInt(req.params.sessionId);
    const session = await storage.getActiveGroupSession(parseInt(req.params.groupId));
    if (!session || session.id !== sessionId) {
      return res.status(404).json({ message: "Session not found" });
    }
    res.json({ phase: session.phase || "individual" });
  });

  return httpServer;
}
