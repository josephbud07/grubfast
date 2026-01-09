import { pgTable, text, serial, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table for authentication and subscription tracking
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(), // Hashed password
  displayName: text("display_name"),
  isPremium: boolean("is_premium").default(false), // Single $2.99 one-time premium unlock
  premiumPurchasedAt: timestamp("premium_purchased_at"),
  swipesUsedToday: integer("swipes_used_today").default(0),
  lastSwipeReset: timestamp("last_swipe_reset").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Favorites for premium users
export const favorites = pgTable("favorites", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  restaurantId: integer("restaurant_id").notNull(),
  name: text("name").notNull(),
  cuisine: text("cuisine"),
  address: text("address"),
  rating: text("rating"),
  priceLevel: text("price_level"),
  imageUrl: text("image_url"),
  category: text("category").default("food"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Groups for collaborative decision making
export const groups = pgTable("groups", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull(),
  name: text("name").notNull(),
  inviteCode: text("invite_code").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Group members
export const groupMembers = pgTable("group_members", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull(),
  userId: integer("user_id").notNull(),
  role: text("role").default("member"), // "owner", "member"
  joinedAt: timestamp("joined_at").defaultNow(),
});

// Group voting sessions
export const groupSessions = pgTable("group_sessions", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull(),
  sessionId: text("session_id").notNull(), // Links to sessions table
  status: text("status").default("active"), // "active", "voting", "decided", "closed"
  phase: text("phase").default("individual"), // "individual" or "selection"
  winningRestaurantId: integer("winning_restaurant_id"),
  startedAt: timestamp("started_at").defaultNow(),
  closedAt: timestamp("closed_at"),
});

// Track member progress in group sessions
export const groupMemberStatus = pgTable("group_member_status", {
  id: serial("id").primaryKey(),
  groupSessionId: integer("group_session_id").notNull(),
  userId: integer("user_id").notNull(),
  status: text("status").default("picking"), // "picking", "done"
  completedAt: timestamp("completed_at"),
});

// Individual member picks during the individual phase
export const groupMemberPicks = pgTable("group_member_picks", {
  id: serial("id").primaryKey(),
  groupSessionId: integer("group_session_id").notNull(),
  userId: integer("user_id").notNull(),
  restaurantId: integer("restaurant_id").notNull(),
  restaurantName: text("restaurant_name").notNull(),
  restaurantData: json("restaurant_data"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Votes for group sessions
export const votes = pgTable("votes", {
  id: serial("id").primaryKey(),
  groupSessionId: integer("group_session_id").notNull(),
  restaurantId: integer("restaurant_id").notNull(),
  userId: integer("user_id").notNull(),
  voteType: text("vote_type").notNull(), // "like", "dislike", "super_like"
  createdAt: timestamp("created_at").defaultNow(),
});

// Decision history for groups
export const decisions = pgTable("decisions", {
  id: serial("id").primaryKey(),
  groupSessionId: integer("group_session_id").notNull(),
  groupId: integer("group_id").notNull(),
  winningRestaurantName: text("winning_restaurant_name").notNull(),
  winningRestaurantData: json("winning_restaurant_data"), // Full restaurant snapshot
  participantCount: integer("participant_count"),
  totalVotes: integer("total_votes"),
  decidedAt: timestamp("decided_at").defaultNow(),
});

// Friends table for social connections
export const friends = pgTable("friends", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  friendId: integer("friend_id").notNull(),
  status: text("status").default("pending"), // "pending", "accepted", "declined"
  createdAt: timestamp("created_at").defaultNow(),
});

// Group swipes for collaborative matching
export const groupSwipes = pgTable("group_swipes", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull(),
  groupSessionId: integer("group_session_id").notNull(),
  restaurantId: integer("restaurant_id").notNull(),
  restaurantName: text("restaurant_name"),
  restaurantData: json("restaurant_data"), // Full restaurant snapshot
  userId: integer("user_id").notNull(),
  liked: boolean("liked").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Group matches when all members swipe right
export const groupMatches = pgTable("group_matches", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull(),
  groupSessionId: integer("group_session_id").notNull(),
  restaurantId: integer("restaurant_id").notNull(),
  restaurantName: text("restaurant_name").notNull(),
  restaurantData: json("restaurant_data"),
  matchedAt: timestamp("matched_at").defaultNow(),
});

// Sessions store user preferences and state
export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(), // Client-generated UUID
  location: text("location").notNull(), // "City, State" or "Lat,Long"
  radius: integer("radius").default(5), // Miles
  priceRange: text("price_range").default("1,2,3"), // "1,2,3,4"
  selectedCuisines: text("selected_cuisines").array(), // ["Italian", "Mexican"]
  isActive: boolean("is_active").default(true),
  mode: text("mode").default("food"), // "food", "nightlife", or "group"
  isAgeVerified: boolean("is_age_verified").default(false),
});

export const restaurants = pgTable("restaurants", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  cuisine: text("cuisine").notNull(),
  address: text("address").notNull(),
  rating: text("rating"), // "4.5"
  priceLevel: text("price_level"), // "$$"
  imageUrl: text("image_url"),
  source: text("source").default("ai"), // "ai" or "manual"
  category: text("category").default("food"), // "food" or "nightlife"
});

export const likes = pgTable("likes", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  restaurantId: integer("restaurant_id").notNull(),
  liked: boolean("liked").notNull(),
  name: text("name"),
  cuisine: text("cuisine"),
  address: text("address"),
  rating: text("rating"),
  priceLevel: text("price_level"),
  imageUrl: text("image_url"),
  category: text("category").default("food"),
});

// Schemas
export const insertSessionSchema = createInsertSchema(sessions).omit({ 
  id: true, 
  selectedCuisines: true, 
  isActive: true,
  isAgeVerified: true
});
export const updateSessionSchema = createInsertSchema(sessions).pick({
  selectedCuisines: true,
  mode: true,
  isAgeVerified: true,
});

export const insertLikeSchema = createInsertSchema(likes).omit({ id: true });

export const insertUserSchema = createInsertSchema(users).omit({ 
  id: true, 
  isPremium: true,
  premiumPurchasedAt: true,
  swipesUsedToday: true,
  lastSwipeReset: true,
  createdAt: true 
});

export const insertFavoriteSchema = createInsertSchema(favorites).omit({ 
  id: true, 
  createdAt: true 
});

export const insertGroupSchema = createInsertSchema(groups).omit({ 
  id: true, 
  createdAt: true 
});

export const insertGroupMemberSchema = createInsertSchema(groupMembers).omit({ 
  id: true, 
  joinedAt: true 
});

export const insertVoteSchema = createInsertSchema(votes).omit({ 
  id: true, 
  createdAt: true 
});

export const insertFriendSchema = createInsertSchema(friends).omit({ 
  id: true, 
  createdAt: true 
});

export const insertGroupSwipeSchema = createInsertSchema(groupSwipes).omit({ 
  id: true, 
  createdAt: true 
});

export const insertGroupMatchSchema = createInsertSchema(groupMatches).omit({ 
  id: true, 
  matchedAt: true 
});

export const insertGroupMemberStatusSchema = createInsertSchema(groupMemberStatus).omit({ 
  id: true, 
  completedAt: true 
});

export const insertGroupMemberPickSchema = createInsertSchema(groupMemberPicks).omit({ 
  id: true, 
  createdAt: true 
});

// Types
export type Session = typeof sessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Restaurant = typeof restaurants.$inferSelect;
export type Like = typeof likes.$inferSelect;
export type InsertLike = z.infer<typeof insertLikeSchema>;

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Favorite = typeof favorites.$inferSelect;
export type InsertFavorite = z.infer<typeof insertFavoriteSchema>;
export type Group = typeof groups.$inferSelect;
export type InsertGroup = z.infer<typeof insertGroupSchema>;
export type GroupMember = typeof groupMembers.$inferSelect;
export type InsertGroupMember = z.infer<typeof insertGroupMemberSchema>;
export type GroupSession = typeof groupSessions.$inferSelect;
export type Vote = typeof votes.$inferSelect;
export type InsertVote = z.infer<typeof insertVoteSchema>;
export type Decision = typeof decisions.$inferSelect;
export type Friend = typeof friends.$inferSelect;
export type InsertFriend = z.infer<typeof insertFriendSchema>;
export type GroupSwipe = typeof groupSwipes.$inferSelect;
export type InsertGroupSwipe = z.infer<typeof insertGroupSwipeSchema>;
export type GroupMatch = typeof groupMatches.$inferSelect;
export type InsertGroupMatch = z.infer<typeof insertGroupMatchSchema>;
export type GroupMemberStatus = typeof groupMemberStatus.$inferSelect;
export type InsertGroupMemberStatus = z.infer<typeof insertGroupMemberStatusSchema>;
export type GroupMemberPick = typeof groupMemberPicks.$inferSelect;
export type InsertGroupMemberPick = z.infer<typeof insertGroupMemberPickSchema>;
