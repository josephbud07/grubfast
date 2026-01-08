import { db } from "./db";
import {
  sessions,
  restaurants,
  likes,
  type Session,
  type InsertSession,
  type Restaurant,
  type Like,
  type InsertLike
} from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IStorage {
  createSession(session: InsertSession): Promise<Session>;
  getSession(sessionId: string): Promise<Session | undefined>;
  updateSessionCuisines(sessionId: string, cuisines: string[]): Promise<Session>;
  getRestaurantsByCuisine(cuisines: string[]): Promise<Restaurant[]>;
  createRestaurant(restaurant: Restaurant): Promise<Restaurant>; // For caching AI results
  createLike(like: InsertLike): Promise<Like>;
  getLikes(sessionId: string): Promise<Like[]>;
}

export class DatabaseStorage implements IStorage {
  async createSession(session: InsertSession): Promise<Session> {
    const [newSession] = await db.insert(sessions).values(session).returning();
    return newSession;
  }

  async getSession(sessionId: string): Promise<Session | undefined> {
    const [session] = await db.select().from(sessions).where(eq(sessions.sessionId, sessionId));
    return session;
  }

  async updateSessionCuisines(sessionId: string, cuisines: string[]): Promise<Session> {
    // First get the ID
    const [existing] = await db.select().from(sessions).where(eq(sessions.sessionId, sessionId));
    if (!existing) throw new Error("Session not found");

    const [updated] = await db.update(sessions)
      .set({ selectedCuisines: cuisines })
      .where(eq(sessions.id, existing.id))
      .returning();
    return updated;
  }

  async getRestaurantsByCuisine(cuisines: string[]): Promise<Restaurant[]> {
    // In a real app, this would query DB. Here we might return cached ones.
    // For now, return all and filter in memory or let route handle AI generation
    return await db.select().from(restaurants);
  }

  async createRestaurant(restaurant: Restaurant): Promise<Restaurant> {
    const [newRest] = await db.insert(restaurants).values(restaurant).returning();
    return newRest;
  }

  async createLike(like: InsertLike): Promise<Like> {
    const [newLike] = await db.insert(likes).values(like).returning();
    return newLike;
  }

  async getLikes(sessionId: string): Promise<Like[]> {
    return await db.select().from(likes).where(eq(likes.sessionId, sessionId));
  }
}

export const storage = new DatabaseStorage();
