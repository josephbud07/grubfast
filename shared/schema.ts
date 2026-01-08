import { pgTable, text, serial, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Sessions store user preferences and state
export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(), // Client-generated UUID
  location: text("location").notNull(), // "City, State" or "Lat,Long"
  radius: integer("radius").default(5), // Miles
  priceRange: text("price_range").default("1,2,3"), // "1,2,3,4"
  selectedCuisines: text("selected_cuisines").array(), // ["Italian", "Mexican"]
  isActive: boolean("is_active").default(true),
  mode: text("mode").default("food"), // "food" or "nightlife"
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

// Types
export type Session = typeof sessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Restaurant = typeof restaurants.$inferSelect;
export type Like = typeof likes.$inferSelect;
export type InsertLike = z.infer<typeof insertLikeSchema>;
