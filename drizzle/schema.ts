import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, decimal } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Products found by scraper - pending review
 */
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 500 }).notNull(),
  listedPrice: int("listedPrice").notNull(), // in cents
  targetBuyPrice: int("targetBuyPrice").notNull(), // in cents
  estimatedResale: int("estimatedResale").notNull(), // in cents
  projectedProfit: int("projectedProfit").notNull(), // in cents
  category: varchar("category", { length: 100 }).notNull(),
  condition: varchar("condition", { length: 50 }).notNull(),
  priority: mysqlEnum("priority", ["hot", "high", "medium"]).notNull(),
  status: mysqlEnum("status", ["new", "contacted", "negotiating", "approved", "passed", "purchased"]).default("new").notNull(),
  location: varchar("location", { length: 200 }),
  listingUrl: text("listingUrl").notNull(),
  listingId: varchar("listingId", { length: 100 }),
  sellerName: varchar("sellerName", { length: 200 }),
  sellerPhone: varchar("sellerPhone", { length: 50 }),
  notes: text("notes"),
  aiInsights: text("aiInsights"), // JSON string of AI-generated insights
  foundAt: timestamp("foundAt").defaultNow().notNull(),
  reviewedAt: timestamp("reviewedAt"),
  reviewedBy: int("reviewedBy"), // user id
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

/**
 * Inventory - products that have been purchased
 */
export const inventory = mysqlTable("inventory", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId"), // reference to original product
  title: varchar("title", { length: 500 }).notNull(),
  purchasePrice: int("purchasePrice").notNull(), // actual purchase price in cents
  targetResalePrice: int("targetResalePrice").notNull(), // in cents
  actualResalePrice: int("actualResalePrice"), // in cents (when sold)
  category: varchar("category", { length: 100 }).notNull(),
  condition: varchar("condition", { length: 50 }).notNull(),
  status: mysqlEnum("status", ["in_stock", "listed", "sold", "returned"]).default("in_stock").notNull(),
  location: varchar("location", { length: 200 }), // storage location
  listingUrl: text("listingUrl"), // resale listing URL
  photos: text("photos"), // JSON array of photo URLs
  notes: text("notes"),
  purchasedAt: timestamp("purchasedAt").notNull(),
  listedAt: timestamp("listedAt"),
  soldAt: timestamp("soldAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Inventory = typeof inventory.$inferSelect;
export type InsertInventory = typeof inventory.$inferInsert;

/**
 * Pickup and dropoff scheduling
 */
export const schedules = mysqlTable("schedules", {
  id: int("id").autoincrement().primaryKey(),
  type: mysqlEnum("type", ["pickup", "dropoff"]).notNull(),
  productId: int("productId"), // for pickups
  inventoryId: int("inventoryId"), // for dropoffs
  title: varchar("title", { length: 300 }).notNull(),
  address: text("address").notNull(),
  contactName: varchar("contactName", { length: 200 }),
  contactPhone: varchar("contactPhone", { length: 50 }),
  scheduledAt: timestamp("scheduledAt").notNull(),
  status: mysqlEnum("status", ["scheduled", "completed", "cancelled"]).default("scheduled").notNull(),
  notes: text("notes"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Schedule = typeof schedules.$inferSelect;
export type InsertSchedule = typeof schedules.$inferInsert;

/**
 * Scraper configurations
 */
export const scraperConfigs = mysqlTable("scraperConfigs", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  searchTerm: varchar("searchTerm", { length: 300 }).notNull(),
  minPrice: int("minPrice").notNull(), // in cents
  maxPrice: int("maxPrice").notNull(), // in cents
  daysListed: int("daysListed").default(1).notNull(),
  filterKeywords: text("filterKeywords").notNull(), // JSON array
  typicalMargin: int("typicalMargin").notNull(), // percentage * 100 (e.g., 35% = 3500)
  minProfitTarget: int("minProfitTarget").default(50000).notNull(), // in cents ($500 = 50000)
  enabled: boolean("enabled").default(true).notNull(),
  lastRun: timestamp("lastRun"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ScraperConfig = typeof scraperConfigs.$inferSelect;
export type InsertScraperConfig = typeof scraperConfigs.$inferInsert;

/**
 * Scraper run history and logs
 */
export const scraperRuns = mysqlTable("scraperRuns", {
  id: int("id").autoincrement().primaryKey(),
  configId: int("configId"),
  status: mysqlEnum("status", ["running", "completed", "failed"]).notNull(),
  listingsFound: int("listingsFound").default(0).notNull(),
  profitableDeals: int("profitableDeals").default(0).notNull(),
  productsAdded: int("productsAdded").default(0).notNull(),
  errorMessage: text("errorMessage"),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ScraperRun = typeof scraperRuns.$inferSelect;
export type InsertScraperRun = typeof scraperRuns.$inferInsert;

/**
 * Analytics and metrics tracking
 */
export const analytics = mysqlTable("analytics", {
  id: int("id").autoincrement().primaryKey(),
  metric: varchar("metric", { length: 100 }).notNull(),
  value: int("value").notNull(),
  category: varchar("category", { length: 100 }),
  date: timestamp("date").notNull(),
  metadata: text("metadata"), // JSON string for additional data
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Analytics = typeof analytics.$inferSelect;
export type InsertAnalytics = typeof analytics.$inferInsert;

/**
 * AI-generated insights and recommendations
 */
export const insights = mysqlTable("insights", {
  id: int("id").autoincrement().primaryKey(),
  type: mysqlEnum("type", ["product", "market", "performance", "recommendation"]).notNull(),
  title: varchar("title", { length: 300 }).notNull(),
  content: text("content").notNull(),
  priority: mysqlEnum("priority", ["high", "medium", "low"]).default("medium").notNull(),
  productId: int("productId"), // if related to specific product
  dismissed: boolean("dismissed").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Insight = typeof insights.$inferSelect;
export type InsertInsight = typeof insights.$inferInsert;

