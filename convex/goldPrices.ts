import { v } from "convex/values";
import { query, mutation, internalQuery, internalMutation, action, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";

// Action to fetch gold prices from API
export const fetchGoldPrices = action({
  args: {},
  returns: v.object({
    success: v.boolean(),
    price: v.number(),
    source: v.optional(v.string()),
    cached: v.optional(v.boolean()),
    fallback: v.optional(v.boolean()),
    error: v.optional(v.string()),
  }),
  handler: async (ctx, _args): Promise<{
    success: boolean;
    price: number;
    source?: string;
    cached?: boolean;
    fallback?: boolean;
    error?: string;
  }> => {
    const today = new Date().toISOString().split('T')[0];
    
    // Check if we already have today's price
    const existingToday = await ctx.runQuery(internal.goldPrices.getGoldPriceByDateInternal, {
      date: today,
    });
    
    if (existingToday) {
      return { success: true, price: existingToday.pricePerOunce, cached: true };
    }
    
    // Try multiple APIs for reliability
    const apis: Array<{
      name: string;
      url: string;
      headers: Record<string, string>;
      parsePrice: (data: any) => number | null;
    }> = [
      {
        name: "GoldAPI.io",
        url: "https://www.goldapi.io/api/XAU/USD",
        headers: { "x-access-token": "goldapi-demo" }, // Demo key, replace with real key
        parsePrice: (data: any) => data?.price || null,
      },
      {
        name: "Metals.live",
        url: "https://api.metals.live/v1/spot/gold",
        headers: {},
        parsePrice: (data: any) => data?.price || null,
      },
    ];
    
    for (const api of apis) {
      try {
        const response = await fetch(api.url, {
          method: "GET",
          headers: Object.keys(api.headers).length > 0 ? api.headers : undefined,
        });
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        const price = api.parsePrice(data);
        
        if (price && price > 0) {
          await ctx.runMutation(internal.goldPrices.storeGoldPrice, {
            pricePerOunce: price,
            currency: "USD",
            date: today,
          });
          
          return { success: true, price, source: api.name };
        }
      } catch (error) {
        console.log(`${api.name} failed:`, error);
      }
    }
    
    // All APIs failed - use fallback price
    console.error("All gold price APIs failed, using fallback");
    const fallbackPrice = 2650; // Updated realistic fallback for 2024/2025
    
    await ctx.runMutation(internal.goldPrices.storeGoldPrice, {
      pricePerOunce: fallbackPrice,
      currency: "USD",
      date: today,
    });
    
    return { 
      success: false, 
      price: fallbackPrice, 
      error: "API unavailable, using fallback price",
      fallback: true 
    };
  },
});

// Internal mutation to store gold price
export const storeGoldPrice = internalMutation({
  args: {
    pricePerOunce: v.number(),
    currency: v.string(),
    date: v.string(),
  },
  handler: async (ctx, args) => {
    // Check if we already have a price for this date
    const existing = await ctx.db
      .query("goldPrices")
      .withIndex("by_date", (q) => q.eq("date", args.date))
      .first();
    
    if (existing) {
      // Update existing price
      await ctx.db.patch(existing._id, {
        pricePerOunce: args.pricePerOunce,
        currency: args.currency,
      });
    } else {
      // Insert new price
      await ctx.db.insert("goldPrices", args);
    }
  },
});

// Query to get gold price for a specific date
export const getGoldPriceByDate = query({
  args: { date: v.string() },
  handler: async (ctx, args) => {
    const price = await ctx.db
      .query("goldPrices")
      .withIndex("by_date", (q) => q.eq("date", args.date))
      .first();
    
    return price;
  },
});

// Internal query version for use in actions
export const getGoldPriceByDateInternal = internalQuery({
  args: { date: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("goldPrices"),
      _creationTime: v.number(),
      date: v.string(),
      pricePerOunce: v.number(),
      currency: v.string(),
    })
  ),
  handler: async (ctx, args) => {
    const price = await ctx.db
      .query("goldPrices")
      .withIndex("by_date", (q) => q.eq("date", args.date))
      .first();
    
    return price;
  },
});

// Query to get latest gold price
export const getLatestGoldPrice = query({
  args: {},
  handler: async (ctx) => {
    const price = await ctx.db
      .query("goldPrices")
      .order("desc")
      .first();
    
    return price;
  },
});

// Query to get gold prices for a date range
export const getGoldPricesInRange = query({
  args: {
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (ctx, args) => {
    const prices = await ctx.db
      .query("goldPrices")
      .withIndex("by_date", (q) => 
        q.gte("date", args.startDate).lte("date", args.endDate)
      )
      .collect();
    
    return prices;
  },
});

// Internal action for cron job
export const updateGoldPricesDaily = internalAction({
  args: {},
  returns: v.object({
    success: v.boolean(),
    price: v.optional(v.number()),
    source: v.optional(v.string()),
    error: v.optional(v.string()),
  }),
  handler: async (ctx, _args) => {
    const today = new Date().toISOString().split('T')[0];
    
    // Try multiple APIs for reliability
    const apis: Array<{
      name: string;
      url: string;
      headers: Record<string, string>;
      parsePrice: (data: any) => number | null;
    }> = [
      {
        name: "GoldAPI.io",
        url: "https://www.goldapi.io/api/XAU/USD",
        headers: { "x-access-token": "goldapi-demo" },
        parsePrice: (data: any) => data?.price || null,
      },
      {
        name: "Metals.live",
        url: "https://api.metals.live/v1/spot/gold",
        headers: {},
        parsePrice: (data: any) => data?.price || null,
      },
    ];
    
    for (const api of apis) {
      try {
        const response = await fetch(api.url, {
          method: "GET",
          headers: Object.keys(api.headers).length > 0 ? api.headers : undefined,
        });
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        const price = api.parsePrice(data);
        
        if (price && price > 0) {
          await ctx.runMutation(internal.goldPrices.storeGoldPrice, {
            pricePerOunce: price,
            currency: "USD",
            date: today,
          });
          
          return { success: true, price, source: api.name };
        }
      } catch (error) {
        console.log(`${api.name} cron failed:`, error);
      }
    }
    
    // Fallback if all APIs fail
    const fallbackPrice = 2650;
    await ctx.runMutation(internal.goldPrices.storeGoldPrice, {
      pricePerOunce: fallbackPrice,
      currency: "USD",
      date: today,
    });
    
    return { 
      success: false, 
      price: fallbackPrice,
      error: "All APIs failed, using fallback" 
    };
  },
});
