import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { invokeLLM } from "./_core/llm";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as db from "./db";

// ============ PRODUCTS ROUTER ============

const productsRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        status: z.array(z.string()).optional(),
        priority: z.array(z.string()).optional(),
        category: z.string().optional(),
        limit: z.number().optional(),
      }).optional()
    )
    .query(async ({ input }) => {
      return await db.getProducts(input);
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const product = await db.getProductById(input.id);
      if (!product) throw new TRPCError({ code: "NOT_FOUND" });
      return product;
    }),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string(),
        listedPrice: z.number(),
        targetBuyPrice: z.number(),
        estimatedResale: z.number(),
        projectedProfit: z.number(),
        category: z.string(),
        condition: z.string(),
        priority: z.enum(["hot", "high", "medium"]),
        listingUrl: z.string(),
        location: z.string().optional(),
        listingId: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return await db.createProduct(input);
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["new", "contacted", "negotiating", "approved", "passed", "purchased"]).optional(),
        sellerName: z.string().optional(),
        sellerPhone: z.string().optional(),
        notes: z.string().optional(),
        reviewedBy: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...updates } = input;
      const updateData: any = { ...updates };
      
      if (updates.status && ["approved", "passed"].includes(updates.status)) {
        updateData.reviewedAt = new Date();
        updateData.reviewedBy = ctx.user.id;
      }
      
      return await db.updateProduct(id, updateData);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      return await db.deleteProduct(input.id);
    }),

  generateInsights: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const product = await db.getProductById(input.id);
      if (!product) throw new TRPCError({ code: "NOT_FOUND" });

      // Generate AI insights
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content: "You are a resale business expert. Analyze products and provide actionable insights.",
          },
          {
            role: "user",
            content: `Analyze this product for resale:
Title: ${product.title}
Listed Price: $${product.listedPrice / 100}
Category: ${product.category}
Condition: ${product.condition}
Projected Profit: $${product.projectedProfit / 100}

Provide insights on:
1. Market demand and pricing
2. Negotiation strategy
3. Potential risks
4. Best resale channels`,
          },
        ],
      });

      const insights = typeof response.choices[0].message.content === 'string' 
        ? response.choices[0].message.content 
        : JSON.stringify(response.choices[0].message.content);
      await db.updateProduct(input.id, { aiInsights: insights });

      return { insights };
    }),
});

// ============ INVENTORY ROUTER ============

const inventoryRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        status: z.array(z.string()).optional(),
        category: z.string().optional(),
      }).optional()
    )
    .query(async ({ input }) => {
      return await db.getInventory(input);
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const item = await db.getInventoryById(input.id);
      if (!item) throw new TRPCError({ code: "NOT_FOUND" });
      return item;
    }),

  create: protectedProcedure
    .input(
      z.object({
        productId: z.number().optional(),
        title: z.string(),
        purchasePrice: z.number(),
        targetResalePrice: z.number(),
        category: z.string(),
        condition: z.string(),
        location: z.string().optional(),
        notes: z.string().optional(),
        purchasedAt: z.date(),
      })
    )
    .mutation(async ({ input }) => {
      return await db.createInventoryItem(input);
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["in_stock", "listed", "sold", "returned"]).optional(),
        targetResalePrice: z.number().optional(),
        actualResalePrice: z.number().optional(),
        listingUrl: z.string().optional(),
        location: z.string().optional(),
        notes: z.string().optional(),
        listedAt: z.date().optional(),
        soldAt: z.date().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...updates } = input;
      return await db.updateInventoryItem(id, updates);
    }),
});

// ============ SCHEDULES ROUTER ============

const schedulesRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        type: z.enum(["pickup", "dropoff"]).optional(),
        status: z.array(z.string()).optional(),
        dateFrom: z.date().optional(),
        dateTo: z.date().optional(),
      }).optional()
    )
    .query(async ({ input }) => {
      return await db.getSchedules(input);
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const schedule = await db.getScheduleById(input.id);
      if (!schedule) throw new TRPCError({ code: "NOT_FOUND" });
      return schedule;
    }),

  create: protectedProcedure
    .input(
      z.object({
        type: z.enum(["pickup", "dropoff"]),
        productId: z.number().optional(),
        inventoryId: z.number().optional(),
        title: z.string(),
        address: z.string(),
        contactName: z.string().optional(),
        contactPhone: z.string().optional(),
        scheduledAt: z.date(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return await db.createSchedule(input);
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["scheduled", "completed", "cancelled"]).optional(),
        scheduledAt: z.date().optional(),
        notes: z.string().optional(),
        completedAt: z.date().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...updates } = input;
      return await db.updateSchedule(id, updates);
    }),
});

// ============ SCRAPER CONFIG ROUTER ============

const scraperConfigRouter = router({
  list: protectedProcedure
    .input(z.object({ enabledOnly: z.boolean().optional() }).optional())
    .query(async ({ input }) => {
      return await db.getScraperConfigs(input?.enabledOnly);
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const config = await db.getScraperConfigById(input.id);
      if (!config) throw new TRPCError({ code: "NOT_FOUND" });
      return config;
    }),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string(),
        category: z.string(),
        searchTerm: z.string(),
        minPrice: z.number(),
        maxPrice: z.number(),
        daysListed: z.number(),
        filterKeywords: z.string(), // JSON array as string
        typicalMargin: z.number(),
        minProfitTarget: z.number(),
        enabled: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return await db.createScraperConfig(input);
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        searchTerm: z.string().optional(),
        minPrice: z.number().optional(),
        maxPrice: z.number().optional(),
        daysListed: z.number().optional(),
        filterKeywords: z.string().optional(),
        typicalMargin: z.number().optional(),
        minProfitTarget: z.number().optional(),
        enabled: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...updates } = input;
      return await db.updateScraperConfig(id, updates);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      return await db.deleteScraperConfig(input.id);
    }),
});

// ============ SCRAPER RUNS ROUTER ============

const scraperRunsRouter = router({
  list: protectedProcedure
    .input(z.object({ limit: z.number().optional() }).optional())
    .query(async ({ input }) => {
      return await db.getScraperRuns(input?.limit);
    }),

  create: protectedProcedure
    .input(
      z.object({
        configId: z.number().optional(),
        status: z.enum(["running", "completed", "failed"]),
        listingsFound: z.number().optional(),
        profitableDeals: z.number().optional(),
        productsAdded: z.number().optional(),
        errorMessage: z.string().optional(),
        completedAt: z.date().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return await db.createScraperRun(input);
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["running", "completed", "failed"]).optional(),
        listingsFound: z.number().optional(),
        profitableDeals: z.number().optional(),
        productsAdded: z.number().optional(),
        errorMessage: z.string().optional(),
        completedAt: z.date().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...updates } = input;
      return await db.updateScraperRun(id, updates);
    }),
});

// ============ ANALYTICS ROUTER ============

const analyticsRouter = router({
  getDashboardStats: protectedProcedure.query(async () => {
    return await db.getDashboardStats();
  }),

  getMetrics: protectedProcedure
    .input(
      z.object({
        metric: z.string().optional(),
        category: z.string().optional(),
        dateFrom: z.date().optional(),
        dateTo: z.date().optional(),
      }).optional()
    )
    .query(async ({ input }) => {
      return await db.getAnalytics(input);
    }),

  createMetric: protectedProcedure
    .input(
      z.object({
        metric: z.string(),
        value: z.number(),
        category: z.string().optional(),
        date: z.date(),
        metadata: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return await db.createAnalytic(input);
    }),
});

// ============ INSIGHTS ROUTER ============

const insightsRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        type: z.string().optional(),
        dismissed: z.boolean().optional(),
      }).optional()
    )
    .query(async ({ input }) => {
      return await db.getInsights(input);
    }),

  create: protectedProcedure
    .input(
      z.object({
        type: z.enum(["product", "market", "performance", "recommendation"]),
        title: z.string(),
        content: z.string(),
        priority: z.enum(["high", "medium", "low"]).optional(),
        productId: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return await db.createInsight(input);
    }),

  dismiss: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      return await db.updateInsight(input.id, { dismissed: true });
    }),

  generateMarketInsights: protectedProcedure.mutation(async () => {
    // Get recent products to analyze
    const recentProducts = await db.getProducts({ limit: 50 });
    
    if (recentProducts.length === 0) {
      return { message: "No data available for insights" };
    }

    // Analyze with AI
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: "You are a data analyst for a resale business. Analyze trends and provide strategic insights.",
        },
        {
          role: "user",
          content: `Analyze these recent marketplace findings and provide 3-5 key insights:

Products analyzed: ${recentProducts.length}
Categories: ${Array.from(new Set(recentProducts.map(p => p.category))).join(", ")}
Average profit: $${(recentProducts.reduce((sum, p) => sum + p.projectedProfit, 0) / recentProducts.length / 100).toFixed(2)}

Provide insights on:
1. Most profitable categories
2. Market trends
3. Pricing strategies
4. Recommendations for focus areas`,
        },
      ],
    });

    const content = typeof response.choices[0].message.content === 'string'
      ? response.choices[0].message.content
      : JSON.stringify(response.choices[0].message.content);

    // Create insight record
    await db.createInsight({
      type: "market",
      title: "Market Analysis - " + new Date().toLocaleDateString(),
      content,
      priority: "high",
    });

    return { content };
  }),
});

// ============ MAIN APP ROUTER ============

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  products: productsRouter,
  inventory: inventoryRouter,
  schedules: schedulesRouter,
  scraperConfig: scraperConfigRouter,
  scraperRuns: scraperRunsRouter,
  analytics: analyticsRouter,
  insights: insightsRouter,
});

export type AppRouter = typeof appRouter;

