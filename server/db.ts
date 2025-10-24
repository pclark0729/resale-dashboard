import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  analytics,
  insights,
  InsertAnalytics,
  InsertInsight,
  InsertInventory,
  InsertProduct,
  InsertScraperConfig,
  InsertScraperRun,
  InsertSchedule,
  InsertUser,
  inventory,
  products,
  scraperConfigs,
  scraperRuns,
  schedules,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============ USER HELPERS ============

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUser(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============ PRODUCT HELPERS ============

export async function createProduct(product: InsertProduct) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(products).values(product);
  return result;
}

export async function getProducts(filters?: {
  status?: string[];
  priority?: string[];
  category?: string;
  limit?: number;
}) {
  const db = await getDb();
  if (!db) return [];

  let query = db.select().from(products);

  const conditions = [];
  if (filters?.status && filters.status.length > 0) {
    conditions.push(sql`${products.status} IN (${sql.join(filters.status.map(s => sql`${s}`), sql`, `)})`);
  }
  if (filters?.priority && filters.priority.length > 0) {
    conditions.push(sql`${products.priority} IN (${sql.join(filters.priority.map(p => sql`${p}`), sql`, `)})`);
  }
  if (filters?.category) {
    conditions.push(eq(products.category, filters.category));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }

  query = query.orderBy(desc(products.foundAt)) as any;

  if (filters?.limit) {
    query = query.limit(filters.limit) as any;
  }

  return await query;
}

export async function getProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateProduct(id: number, updates: Partial<InsertProduct>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(products).set(updates).where(eq(products.id, id));
}

export async function deleteProduct(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.delete(products).where(eq(products.id, id));
}

// ============ INVENTORY HELPERS ============

export async function createInventoryItem(item: InsertInventory) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(inventory).values(item);
}

export async function getInventory(filters?: { status?: string[]; category?: string }) {
  const db = await getDb();
  if (!db) return [];

  let query = db.select().from(inventory);

  const conditions = [];
  if (filters?.status && filters.status.length > 0) {
    conditions.push(sql`${inventory.status} IN (${sql.join(filters.status.map(s => sql`${s}`), sql`, `)})`);
  }
  if (filters?.category) {
    conditions.push(eq(inventory.category, filters.category));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }

  return await query.orderBy(desc(inventory.purchasedAt));
}

export async function getInventoryById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(inventory).where(eq(inventory.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateInventoryItem(id: number, updates: Partial<InsertInventory>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(inventory).set(updates).where(eq(inventory.id, id));
}

// ============ SCHEDULE HELPERS ============

export async function createSchedule(schedule: InsertSchedule) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(schedules).values(schedule);
}

export async function getSchedules(filters?: {
  type?: string;
  status?: string[];
  dateFrom?: Date;
  dateTo?: Date;
}) {
  const db = await getDb();
  if (!db) return [];

  let query = db.select().from(schedules);

  const conditions = [];
  if (filters?.type) {
    conditions.push(eq(schedules.type, filters.type as any));
  }
  if (filters?.status && filters.status.length > 0) {
    conditions.push(sql`${schedules.status} IN (${sql.join(filters.status.map(s => sql`${s}`), sql`, `)})`);
  }
  if (filters?.dateFrom) {
    conditions.push(gte(schedules.scheduledAt, filters.dateFrom));
  }
  if (filters?.dateTo) {
    conditions.push(lte(schedules.scheduledAt, filters.dateTo));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }

  return await query.orderBy(schedules.scheduledAt);
}

export async function getScheduleById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(schedules).where(eq(schedules.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateSchedule(id: number, updates: Partial<InsertSchedule>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(schedules).set(updates).where(eq(schedules.id, id));
}

// ============ SCRAPER CONFIG HELPERS ============

export async function createScraperConfig(config: InsertScraperConfig) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(scraperConfigs).values(config);
}

export async function getScraperConfigs(enabledOnly = false) {
  const db = await getDb();
  if (!db) return [];

  let query = db.select().from(scraperConfigs);
  if (enabledOnly) {
    query = query.where(eq(scraperConfigs.enabled, true)) as any;
  }

  return await query.orderBy(scraperConfigs.name);
}

export async function getScraperConfigById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(scraperConfigs).where(eq(scraperConfigs.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateScraperConfig(id: number, updates: Partial<InsertScraperConfig>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(scraperConfigs).set(updates).where(eq(scraperConfigs.id, id));
}

export async function deleteScraperConfig(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.delete(scraperConfigs).where(eq(scraperConfigs.id, id));
}

// ============ SCRAPER RUN HELPERS ============

export async function createScraperRun(run: InsertScraperRun) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(scraperRuns).values(run);
  return result;
}

export async function getScraperRuns(limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(scraperRuns).orderBy(desc(scraperRuns.startedAt)).limit(limit);
}

export async function updateScraperRun(id: number, updates: Partial<InsertScraperRun>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(scraperRuns).set(updates).where(eq(scraperRuns.id, id));
}

// ============ ANALYTICS HELPERS ============

export async function createAnalytic(analytic: InsertAnalytics) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(analytics).values(analytic);
}

export async function getAnalytics(filters?: {
  metric?: string;
  category?: string;
  dateFrom?: Date;
  dateTo?: Date;
}) {
  const db = await getDb();
  if (!db) return [];

  let query = db.select().from(analytics);

  const conditions = [];
  if (filters?.metric) {
    conditions.push(eq(analytics.metric, filters.metric));
  }
  if (filters?.category) {
    conditions.push(eq(analytics.category, filters.category));
  }
  if (filters?.dateFrom) {
    conditions.push(gte(analytics.date, filters.dateFrom));
  }
  if (filters?.dateTo) {
    conditions.push(lte(analytics.date, filters.dateTo));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }

  return await query.orderBy(desc(analytics.date));
}

// ============ INSIGHTS HELPERS ============

export async function createInsight(insight: InsertInsight) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(insights).values(insight);
}

export async function getInsights(filters?: { type?: string; dismissed?: boolean }) {
  const db = await getDb();
  if (!db) return [];

  let query = db.select().from(insights);

  const conditions = [];
  if (filters?.type) {
    conditions.push(eq(insights.type, filters.type as any));
  }
  if (filters?.dismissed !== undefined) {
    conditions.push(eq(insights.dismissed, filters.dismissed));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }

  return await query.orderBy(desc(insights.createdAt));
}

export async function updateInsight(id: number, updates: Partial<InsertInsight>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(insights).set(updates).where(eq(insights.id, id));
}

// ============ DASHBOARD STATS ============

export async function getDashboardStats() {
  const db = await getDb();
  if (!db) return null;

  const [
    pendingProducts,
    totalInventory,
    upcomingSchedules,
    totalProfit,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(products).where(eq(products.status, "new")),
    db.select({ count: sql<number>`count(*)` }).from(inventory).where(eq(inventory.status, "in_stock")),
    db.select({ count: sql<number>`count(*)` }).from(schedules).where(eq(schedules.status, "scheduled")),
    db.select({ total: sql<number>`sum(${inventory.actualResalePrice} - ${inventory.purchasePrice})` })
      .from(inventory)
      .where(eq(inventory.status, "sold")),
  ]);

  return {
    pendingProducts: pendingProducts[0]?.count || 0,
    totalInventory: totalInventory[0]?.count || 0,
    upcomingSchedules: upcomingSchedules[0]?.count || 0,
    totalProfit: totalProfit[0]?.total || 0,
  };
}

