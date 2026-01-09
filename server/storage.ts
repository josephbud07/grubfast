import { db } from "./db";
import {
  sessions,
  restaurants,
  likes,
  users,
  favorites,
  groups,
  groupMembers,
  groupSessions,
  votes,
  decisions,
  type Session,
  type InsertSession,
  type Restaurant,
  type Like,
  type InsertLike,
  type User,
  type InsertUser,
  type Favorite,
  type InsertFavorite,
  type Group,
  type InsertGroup,
  type GroupMember,
  type InsertGroupMember,
  type GroupSession,
  type Vote,
  type InsertVote,
  type Decision
} from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";

export interface IStorage {
  createSession(session: InsertSession): Promise<Session>;
  getSession(sessionId: string): Promise<Session | undefined>;
  updateSessionCuisines(sessionId: string, cuisines: string[]): Promise<Session>;
  getRestaurantsByCuisine(cuisines: string[]): Promise<Restaurant[]>;
  createRestaurant(restaurant: Restaurant): Promise<Restaurant>;
  createLike(like: InsertLike): Promise<Like>;
  getLikes(sessionId: string): Promise<Like[]>;
  
  // User operations
  createUser(user: InsertUser): Promise<User>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserById(id: number): Promise<User | undefined>;
  upgradeToPremium(userId: number): Promise<User>;
  incrementSwipeCount(userId: number): Promise<User>;
  resetSwipeCount(userId: number): Promise<User>;
  
  // Favorites operations
  createFavorite(favorite: InsertFavorite): Promise<Favorite>;
  getFavoritesByUser(userId: number): Promise<Favorite[]>;
  deleteFavorite(userId: number, restaurantId: number): Promise<void>;
  
  // Group operations
  createGroup(group: InsertGroup): Promise<Group>;
  getGroupById(id: number): Promise<Group | undefined>;
  getGroupByInviteCode(code: string): Promise<Group | undefined>;
  getGroupsByUser(userId: number): Promise<Group[]>;
  
  // Group member operations
  addGroupMember(member: InsertGroupMember): Promise<GroupMember>;
  getGroupMembers(groupId: number): Promise<GroupMember[]>;
  
  // Group session operations
  createGroupSession(groupId: number, sessionId: string): Promise<GroupSession>;
  getActiveGroupSession(groupId: number): Promise<GroupSession | undefined>;
  updateGroupSessionStatus(id: number, status: string, winningRestaurantId?: number): Promise<GroupSession>;
  
  // Vote operations
  createVote(vote: InsertVote): Promise<Vote>;
  getVotesBySession(groupSessionId: number): Promise<Vote[]>;
  
  // Decision history
  createDecision(decision: Omit<Decision, 'id' | 'decidedAt'>): Promise<Decision>;
  getDecisionsByGroup(groupId: number): Promise<Decision[]>;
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

  async getRestaurantsByCuisine(cuisines: string[], category: string = "food"): Promise<Restaurant[]> {
    return await db.select().from(restaurants).where(eq(restaurants.category, category));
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

  // User operations
  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserById(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upgradeToPremium(userId: number): Promise<User> {
    const [updated] = await db.update(users)
      .set({ isPremium: true, premiumPurchasedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async incrementSwipeCount(userId: number): Promise<User> {
    const user = await this.getUserById(userId);
    if (!user) throw new Error("User not found");
    
    const today = new Date();
    const lastReset = user.lastSwipeReset ? new Date(user.lastSwipeReset) : new Date(0);
    
    // Reset count if it's a new day
    if (today.toDateString() !== lastReset.toDateString()) {
      const [updated] = await db.update(users)
        .set({ swipesUsedToday: 1, lastSwipeReset: today })
        .where(eq(users.id, userId))
        .returning();
      return updated;
    }
    
    const [updated] = await db.update(users)
      .set({ swipesUsedToday: (user.swipesUsedToday || 0) + 1 })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async resetSwipeCount(userId: number): Promise<User> {
    const [updated] = await db.update(users)
      .set({ swipesUsedToday: 0, lastSwipeReset: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  // Favorites operations
  async createFavorite(favorite: InsertFavorite): Promise<Favorite> {
    const [newFavorite] = await db.insert(favorites).values(favorite).returning();
    return newFavorite;
  }

  async getFavoritesByUser(userId: number): Promise<Favorite[]> {
    return await db.select().from(favorites)
      .where(eq(favorites.userId, userId))
      .orderBy(desc(favorites.createdAt));
  }

  async deleteFavorite(userId: number, restaurantId: number): Promise<void> {
    await db.delete(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.restaurantId, restaurantId)));
  }

  // Group operations
  async createGroup(group: InsertGroup): Promise<Group> {
    const [newGroup] = await db.insert(groups).values(group).returning();
    return newGroup;
  }

  async getGroupById(id: number): Promise<Group | undefined> {
    const [group] = await db.select().from(groups).where(eq(groups.id, id));
    return group;
  }

  async getGroupByInviteCode(code: string): Promise<Group | undefined> {
    const [group] = await db.select().from(groups).where(eq(groups.inviteCode, code));
    return group;
  }

  async getGroupsByUser(userId: number): Promise<Group[]> {
    const memberships = await db.select().from(groupMembers).where(eq(groupMembers.userId, userId));
    const groupIds = memberships.map(m => m.groupId);
    if (groupIds.length === 0) return [];
    
    const result: Group[] = [];
    for (const gid of groupIds) {
      const [g] = await db.select().from(groups).where(eq(groups.id, gid));
      if (g) result.push(g);
    }
    return result;
  }

  // Group member operations
  async addGroupMember(member: InsertGroupMember): Promise<GroupMember> {
    const [newMember] = await db.insert(groupMembers).values(member).returning();
    return newMember;
  }

  async getGroupMembers(groupId: number): Promise<GroupMember[]> {
    return await db.select().from(groupMembers).where(eq(groupMembers.groupId, groupId));
  }

  // Group session operations
  async createGroupSession(groupId: number, sessionId: string): Promise<GroupSession> {
    const [newSession] = await db.insert(groupSessions).values({ groupId, sessionId }).returning();
    return newSession;
  }

  async getActiveGroupSession(groupId: number): Promise<GroupSession | undefined> {
    const [session] = await db.select().from(groupSessions)
      .where(and(eq(groupSessions.groupId, groupId), eq(groupSessions.status, "active")));
    return session;
  }

  async updateGroupSessionStatus(id: number, status: string, winningRestaurantId?: number): Promise<GroupSession> {
    const updateData: any = { status };
    if (winningRestaurantId) updateData.winningRestaurantId = winningRestaurantId;
    if (status === "closed") updateData.closedAt = new Date();
    
    const [updated] = await db.update(groupSessions)
      .set(updateData)
      .where(eq(groupSessions.id, id))
      .returning();
    return updated;
  }

  // Vote operations
  async createVote(vote: InsertVote): Promise<Vote> {
    const [newVote] = await db.insert(votes).values(vote).returning();
    return newVote;
  }

  async getVotesBySession(groupSessionId: number): Promise<Vote[]> {
    return await db.select().from(votes).where(eq(votes.groupSessionId, groupSessionId));
  }

  // Decision history
  async createDecision(decision: Omit<Decision, 'id' | 'decidedAt'>): Promise<Decision> {
    const [newDecision] = await db.insert(decisions).values(decision).returning();
    return newDecision;
  }

  async getDecisionsByGroup(groupId: number): Promise<Decision[]> {
    return await db.select().from(decisions)
      .where(eq(decisions.groupId, groupId))
      .orderBy(desc(decisions.decidedAt));
  }
}

export const storage = new DatabaseStorage();
