import { v } from "convex/values";
import { query, mutation, internalQuery, internalMutation, action, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";

// Action to fetch exchange rates from API
export const fetchExchangeRates = action({
  args: {},
  returns: v.object({
    success: v.boolean(),
    usdToEgp: v.number(),
    source: v.optional(v.string()),
    cached: v.optional(v.boolean()),
    fallback: v.optional(v.boolean()),
    error: v.optional(v.string()),
  }),
  handler: async (ctx, _args): Promise<{
    success: boolean;
    usdToEgp: number;
    source?: string;
    cached?: boolean;
    fallback?: boolean;
    error?: string;
  }> => {
    const today = new Date().toISOString().split('T')[0];
    
    // Check if we already have today's rate
    const existingToday = await ctx.runQuery(internal.exchangeRates.getExchangeRateByDateInternal, {
      date: today,
      fromCurrency: "USD",
      toCurrency: "EGP",
    });
    
    if (existingToday) {
      return { success: true, usdToEgp: existingToday.rate, cached: true };
    }
    
    // Try multiple APIs for reliability
    const apis: Array<{
      name: string;
      url: string;
      parseRate: (data: any) => number | null;
    }> = [
      {
        name: "ExchangeRate-API",
        url: "https://api.exchangerate-api.com/v4/latest/USD",
        parseRate: (data: any) => data?.rates?.EGP || null,
      },
      {
        name: "Fixer.io",
        url: "https://api.fixer.io/latest?base=USD&symbols=EGP",
        parseRate: (data: any) => data?.rates?.EGP || null,
      },
    ];
    
    for (const api of apis) {
      try {
        const response = await fetch(api.url);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        const rate = api.parseRate(data);
        
        if (rate && rate > 0) {
          await ctx.runMutation(internal.exchangeRates.storeExchangeRate, {
            fromCurrency: "USD",
            toCurrency: "EGP",
            rate: rate,
            date: today,
          });
          
          return { success: true, usdToEgp: rate, source: api.name };
        }
      } catch (error) {
        console.log(`${api.name} failed:`, error);
      }
    }
    
    // All APIs failed - use fallback rate
    console.error("All exchange rate APIs failed, using fallback");
    const fallbackRate = 50; // Realistic fallback for USD/EGP
    
    await ctx.runMutation(internal.exchangeRates.storeExchangeRate, {
      fromCurrency: "USD",
      toCurrency: "EGP",
      rate: fallbackRate,
      date: today,
    });
    
    return { 
      success: false, 
      usdToEgp: fallbackRate, 
      error: "API unavailable, using fallback rate",
      fallback: true 
    };
  },
});

// Internal mutation to store exchange rate
export const storeExchangeRate = internalMutation({
  args: {
    fromCurrency: v.string(),
    toCurrency: v.string(),
    rate: v.number(),
    date: v.string(),
  },
  handler: async (ctx, args) => {
    // Check if we already have a rate for this date and pair
    const existing = await ctx.db
      .query("exchangeRates")
      .withIndex("by_date_and_pair", (q) => 
        q.eq("date", args.date)
         .eq("fromCurrency", args.fromCurrency)
         .eq("toCurrency", args.toCurrency)
      )
      .first();
    
    if (existing) {
      // Update existing rate
      await ctx.db.patch(existing._id, {
        rate: args.rate,
      });
    } else {
      // Insert new rate
      await ctx.db.insert("exchangeRates", args);
    }
  },
});

// Query to get exchange rate for a specific date
export const getExchangeRateByDate = query({
  args: { 
    date: v.string(),
    fromCurrency: v.string(),
    toCurrency: v.string(),
  },
  handler: async (ctx, args) => {
    const rate = await ctx.db
      .query("exchangeRates")
      .withIndex("by_date_and_pair", (q) => 
        q.eq("date", args.date)
         .eq("fromCurrency", args.fromCurrency)
         .eq("toCurrency", args.toCurrency)
      )
      .first();
    
    return rate;
  },
});

// Internal query version for use in actions
export const getExchangeRateByDateInternal = internalQuery({
  args: { 
    date: v.string(),
    fromCurrency: v.string(),
    toCurrency: v.string(),
  },
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("exchangeRates"),
      _creationTime: v.number(),
      date: v.string(),
      fromCurrency: v.string(),
      toCurrency: v.string(),
      rate: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const rate = await ctx.db
      .query("exchangeRates")
      .withIndex("by_date_and_pair", (q) => 
        q.eq("date", args.date)
         .eq("fromCurrency", args.fromCurrency)
         .eq("toCurrency", args.toCurrency)
      )
      .first();
    
    return rate;
  },
});

// Query to get latest exchange rate
export const getLatestExchangeRate = query({
  args: {
    fromCurrency: v.string(),
    toCurrency: v.string(),
  },
  handler: async (ctx, args) => {
    const rate = await ctx.db
      .query("exchangeRates")
      .filter((q) => 
        q.and(
          q.eq(q.field("fromCurrency"), args.fromCurrency),
          q.eq(q.field("toCurrency"), args.toCurrency)
        )
      )
      .order("desc")
      .first();
    
    return rate;
  },
});

// Internal action for cron job
export const updateExchangeRatesDaily = internalAction({
  args: {},
  returns: v.object({
    success: v.boolean(),
    usdToEgp: v.optional(v.number()),
    source: v.optional(v.string()),
    error: v.optional(v.string()),
  }),
  handler: async (ctx) => {
    const today = new Date().toISOString().split('T')[0];
    
    // Try multiple APIs for reliability
    const apis = [
      {
        name: "ExchangeRate-API",
        url: "https://api.exchangerate-api.com/v4/latest/USD",
        parseRate: (data: any) => data?.rates?.EGP || null,
      },
      {
        name: "Fixer.io",
        url: "https://api.fixer.io/latest?base=USD&symbols=EGP",
        parseRate: (data: any) => data?.rates?.EGP || null,
      },
    ];
    
    for (const api of apis) {
      try {
        const response = await fetch(api.url);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        const rate = api.parseRate(data);
        
        if (rate && rate > 0) {
          await ctx.runMutation(internal.exchangeRates.storeExchangeRate, {
            fromCurrency: "USD",
            toCurrency: "EGP",
            rate: rate,
            date: today,
          });
          
          return { success: true, usdToEgp: rate, source: api.name };
        }
      } catch (error) {
        console.log(`${api.name} cron failed:`, error);
      }
    }
    
    // Fallback if all APIs fail
    const fallbackRate = 50;
    await ctx.runMutation(internal.exchangeRates.storeExchangeRate, {
      fromCurrency: "USD",
      toCurrency: "EGP",
      rate: fallbackRate,
      date: today,
    });
    
    return { 
      success: false, 
      usdToEgp: fallbackRate,
      error: "All APIs failed, using fallback" 
    };
  },
});
