import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  calculations: defineTable({
    userId: v.optional(v.id("users")),
    
    // Property Details
    purchasePrice: v.number(),
    downPayment: v.number(),
    currency: v.union(v.literal("EGP"), v.literal("USD")),
    annualPriceGrowth: v.number(), // percentage
    holdingPeriod: v.number(), // years
    propertySize: v.optional(v.number()),
    propertyLocation: v.optional(v.string()),
    
    // Property Type & Purchase Info
    propertyType: v.optional(v.union(v.literal("new_developer"), v.literal("resale"))),
    originalPurchaseDate: v.optional(v.string()), // YYYY-MM-DD for resale properties
    
    // Mode - Only investment or personal now
    calculationMode: v.union(v.literal("investment"), v.literal("personal")),
    
    // Investment Mode Fields
    monthlyRent: v.optional(v.number()),
    rentalStartYear: v.optional(v.number()), // Year when rental income starts (e.g., 1, 2, 3)
    occupancyRate: v.optional(v.number()), // percentage
    serviceCharges: v.optional(v.number()), // annual
    maintenanceCost: v.optional(v.number()), // annual percentage
    propertyTax: v.optional(v.number()), // annual
    
    // Loan Details
    hasLoan: v.boolean(),
    loanAmount: v.optional(v.number()),
    interestRate: v.optional(v.number()), // percentage
    loanDuration: v.optional(v.number()), // years
    
    // Manual Market Data Overrides
    manualUsdRate: v.optional(v.number()),
    manualUsdDate: v.optional(v.string()), // YYYY-MM-DD
    manualGoldPrice: v.optional(v.number()),
    manualGoldDate: v.optional(v.string()), // YYYY-MM-DD
    
    // Installment Plan
    installmentPlan: v.optional(
      v.array(
        v.object({
          year: v.number(),
          amount: v.number(),
          label: v.optional(v.string()),
        })
      )
    ),
    
    // Personal Mode Fields
    comparableRent: v.optional(v.number()),
    
    // Gold Comparison Fields (integrated)
    includeGoldComparison: v.optional(v.boolean()),
    goldWeight: v.optional(v.number()), // in ounces
    
    // Results (cached)
    results: v.object({
      // Real Estate Results
      grossAnnualRental: v.optional(v.number()),
      effectiveRentalIncome: v.optional(v.number()),
      netOperatingIncome: v.optional(v.number()),
      capRate: v.optional(v.number()), // Cap Rate = NOI / Purchase Price
      capitalGain: v.optional(v.number()),
      annualCashFlow: v.optional(v.number()),
      totalNetProfit: v.optional(v.number()),
      roiPercentage: v.optional(v.number()),
      cashOnCashReturn: v.optional(v.number()),
      paybackPeriod: v.optional(v.number()),
      monthlyMortgagePayment: v.optional(v.number()),
      totalSavingsVsRenting: v.optional(v.number()),
      equityBuilt: v.optional(v.number()),
      
      // Gold comparison results (integrated)
      goldComparison: v.optional(v.object({
        goldWeight: v.number(),
        goldInvestmentValue: v.number(),
        goldFutureValue: v.number(),
        goldTotalReturn: v.number(),
        goldROI: v.number(),
        goldAnnualizedReturn: v.number(),
      })),
      
      // Currency & Inflation Analysis
      usdRateAtPurchase: v.optional(v.number()),
      usdRateNow: v.optional(v.number()),
      usdRateChange: v.optional(v.number()), // percentage
      usdRateSource: v.optional(v.union(v.literal("manual"), v.literal("api"))),
      usdRateAsOf: v.optional(v.string()),
      goldPriceAtPurchase: v.optional(v.number()),
      goldPriceNow: v.optional(v.number()),
      goldPriceChange: v.optional(v.number()), // percentage
      goldPriceSource: v.optional(v.union(v.literal("manual"), v.literal("api"))),
      goldPriceAsOf: v.optional(v.string()),
      inflationAdjustedROI: v.optional(v.number()),
      annualizedInflationRate: v.optional(v.number()), // Annualized inflation rate over the period
      realValuePreservation: v.optional(v.number()), // vs USD
      goldHedgeEffectiveness: v.optional(v.number()), // vs Gold
      inflationAdjustedSavings: v.optional(v.number()), // for personal mode
      totalInvestment: v.optional(v.number()),
      totalInstallments: v.optional(v.number()),
      totalCashFlow: v.optional(v.number()),
      installmentSchedule: v.optional(
        v.array(
          v.object({
            year: v.number(),
            label: v.optional(v.string()),
            rentalIncome: v.optional(v.number()),
            operatingExpenses: v.optional(v.number()),
            mortgagePayments: v.optional(v.number()),
            installments: v.optional(v.number()),
            netCashFlow: v.number(),
            cumulativeCashFlow: v.number(),
            cumulativeInvestment: v.number(),
          })
        )
      ),
    }),
    
    // Metadata
    title: v.optional(v.string()),
    notes: v.optional(v.string()),
  }).index("by_user", ["userId"]),
  
  reports: defineTable({
    calculationId: v.id("calculations"),
    userId: v.optional(v.id("users")),
    reportType: v.union(v.literal("pdf"), v.literal("summary")),
    fileId: v.optional(v.id("_storage")),
    clientEmail: v.optional(v.string()),
    clientName: v.optional(v.string()),
  }).index("by_calculation", ["calculationId"])
    .index("by_user", ["userId"]),
  
  goldPrices: defineTable({
    date: v.string(), // YYYY-MM-DD format
    pricePerOunce: v.number(),
    currency: v.string(),
  }).index("by_date", ["date"]),
  
  exchangeRates: defineTable({
    date: v.string(), // YYYY-MM-DD format
    fromCurrency: v.string(), // e.g., "USD"
    toCurrency: v.string(), // e.g., "EGP"
    rate: v.number(), // 1 USD = X EGP
  }).index("by_date_and_pair", ["date", "fromCurrency", "toCurrency"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
