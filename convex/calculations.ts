import { v } from "convex/values";
import { query, mutation, internalMutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Helper function to calculate monthly mortgage payment
function calculateMonthlyPayment(principal: number, annualRate: number, years: number): number {
  if (annualRate === 0) return principal / (years * 12);
  
  const monthlyRate = annualRate / 100 / 12;
  const numPayments = years * 12;
  
  return (principal * monthlyRate * Math.pow(1 + monthlyRate, numPayments)) / 
         (Math.pow(1 + monthlyRate, numPayments) - 1);
}

// Enhanced calculation function with integrated gold analysis
function performCalculations(data: any, historicalData?: any) {
  const results: any = {};
  
  const downPayment = data.downPayment || 0;
  type InstallmentEntry = { year?: number; amount?: number; label?: string };
  type NormalizedInstallment = { year: number; amount: number; label?: string };
  const rawInstallments: InstallmentEntry[] = Array.isArray(data.installmentPlan)
    ? data.installmentPlan
    : [];
  const installmentPlan: NormalizedInstallment[] = rawInstallments
    .filter(
      (entry): entry is NormalizedInstallment =>
        !!entry &&
        typeof entry === "object" &&
        typeof entry.amount === "number" &&
        !Number.isNaN(entry.amount) &&
        typeof entry.year === "number" &&
        !Number.isNaN(entry.year)
    )
    .map((entry) => ({
      year: Number(entry.year),
      amount: Number(entry.amount),
      label: entry.label,
    }))
    .sort((a, b) => a.year - b.year);

  const installmentByYear = new Map<number, number>();
  let totalInstallments = 0;
  for (const entry of installmentPlan) {
    totalInstallments += entry.amount;
    installmentByYear.set(entry.year, (installmentByYear.get(entry.year) || 0) + entry.amount);
  }

  const totalInvestment = downPayment + totalInstallments;
  const loanAmount = data.hasLoan ? (data.loanAmount || (data.purchasePrice - data.downPayment)) : 0;
  
  // Total period = holding/waiting time + rental/operating period after delivery
  const holdingPeriodUntilDelivery = data.holdingPeriod || 0; // Waiting time (no expenses)
  const rentalOperatingPeriod = data.rentalStartYear || 0; // Operating time after delivery
  const totalPeriod = holdingPeriodUntilDelivery + rentalOperatingPeriod;
  
  let annualMortgagePayment = 0;

  // Common expense calculations
  const serviceCharges = data.serviceCharges || 0;
  const maintenanceRate = (data.maintenanceCost || 0) / 100;
  const maintenanceCost = (data.purchasePrice || 0) * maintenanceRate;
  const propertyTax = data.propertyTax || 0;
  const totalExpenses = serviceCharges + maintenanceCost + propertyTax;

  results.totalInvestment = totalInvestment;
  results.totalInstallments = totalInstallments;
  results.totalCashFlow = 0;
  
  // Currency Analysis
  if (historicalData) {
    results.usdRateAtPurchase = historicalData.usdRateAtPurchase || 30; // fallback
    results.usdRateNow = historicalData.usdRateNow || 50; // fallback
    results.usdRateChange = ((results.usdRateNow - results.usdRateAtPurchase) / results.usdRateAtPurchase) * 100;
    results.usdRateSource = historicalData.usdRateSource;
    results.usdRateAsOf = historicalData.usdRateAsOf;
    
    results.goldPriceAtPurchase = historicalData.goldPriceAtPurchase || 1800;
    results.goldPriceNow = historicalData.goldPriceNow || 2000;
    results.goldPriceChange = ((results.goldPriceNow - results.goldPriceAtPurchase) / results.goldPriceAtPurchase) * 100;
    results.goldPriceSource = historicalData.goldPriceSource;
    results.goldPriceAsOf = historicalData.goldPriceAsOf;
  }
  
  // Gold comparison analysis (integrated with real estate)
  if (data.includeGoldComparison && historicalData) {
    const currentGoldPrice = historicalData.goldPriceNow || 2000;
    const historicalGoldPrice = historicalData.goldPriceAtPurchase || 1800;
    
    // Calculate gold investment equivalent
    let goldWeight = data.goldWeight;
    if (!goldWeight && data.downPayment && currentGoldPrice) {
      // Auto-calculate gold weight based on down payment
      goldWeight = data.downPayment / currentGoldPrice;
    }
    
    if (goldWeight && historicalGoldPrice && currentGoldPrice) {
      const goldInvestmentValue = goldWeight * historicalGoldPrice;
      const goldFutureValue = goldWeight * currentGoldPrice * Math.pow(1.05, totalPeriod); // Assume 5% annual gold growth over total period
      
      results.goldComparison = {
        goldWeight: goldWeight,
        goldInvestmentValue: goldInvestmentValue,
        goldFutureValue: goldFutureValue,
        goldTotalReturn: goldFutureValue - goldInvestmentValue,
        goldROI: ((goldFutureValue - goldInvestmentValue) / goldInvestmentValue) * 100,
        goldAnnualizedReturn: totalPeriod > 0 ? (Math.pow(goldFutureValue / goldInvestmentValue, 1 / totalPeriod) - 1) * 100 : 0
      };
    }
  }
  
  // Mortgage payment calculation
  if (data.hasLoan && data.interestRate && data.loanDuration) {
    results.monthlyMortgagePayment = calculateMonthlyPayment(
      loanAmount,
      data.interestRate,
      data.loanDuration
    );
  }

  if (results.monthlyMortgagePayment) {
    annualMortgagePayment = results.monthlyMortgagePayment * 12;
  }

  const grossAnnualRental = data.monthlyRent ? data.monthlyRent * 12 : 0;
  const occupancy = data.monthlyRent ? (data.occupancyRate || 100) / 100 : 0;
  const effectiveRentalIncome = grossAnnualRental * occupancy;

  if (data.calculationMode === "investment") {
    if (data.monthlyRent) {
      results.grossAnnualRental = grossAnnualRental;
      results.effectiveRentalIncome = effectiveRentalIncome;
      results.netOperatingIncome = effectiveRentalIncome - totalExpenses;
      
      // Cap Rate = NOI / Purchase Price
      if (data.purchasePrice > 0) {
        results.capRate = (results.netOperatingIncome / data.purchasePrice) * 100;
      }
    }
  }

  // Loan balance after total period for sale calculations / equity tracking
  let remainingLoanBalance = 0;
  if (data.hasLoan && data.loanDuration && results.monthlyMortgagePayment) {
    const monthlyRate = (data.interestRate || 0) / 100 / 12;
    const totalPayments = data.loanDuration * 12;
    const paymentsMade = Math.min(Math.round(totalPeriod * 12), totalPayments);
    if (monthlyRate > 0) {
      remainingLoanBalance =
        loanAmount * Math.pow(1 + monthlyRate, paymentsMade) -
        results.monthlyMortgagePayment * ((Math.pow(1 + monthlyRate, paymentsMade) - 1) / monthlyRate);
    } else {
      remainingLoanBalance = Math.max(0, loanAmount - results.monthlyMortgagePayment * paymentsMade);
    }
  } else {
    remainingLoanBalance = Math.max(0, loanAmount);
  }

  // Build cash flow schedule including installments
  const schedule: Array<{
    year: number;
    label?: string;
    rentalIncome?: number;
    operatingExpenses?: number;
    mortgagePayments?: number;
    installments?: number;
    netCashFlow: number;
    cumulativeCashFlow: number;
    cumulativeInvestment: number;
  }> = [];
  let cumulativeCashFlow = -downPayment;
  let cumulativeInvestment = downPayment;
  let totalCashFlow = -downPayment;

  if (downPayment > 0) {
    schedule.push({
      year: 0,
      label: "Down Payment",
      netCashFlow: -downPayment,
      cumulativeCashFlow,
      cumulativeInvestment,
    });
  }

  const lookupLabels = (year: number) =>
    installmentPlan
      .filter((entry) => entry.year === year && entry.label)
      .map((entry) => entry.label)
      .filter(Boolean)
      .join(", ") || undefined;

  for (let year = 1; year <= totalPeriod; year++) {
    const installmentsForYear = installmentByYear.get(year) || 0;
    if (installmentsForYear > 0) {
      cumulativeInvestment += installmentsForYear;
    }

    let rentalIncome = 0;
    let operatingExpenses = totalExpenses;
    let mortgagePayments = annualMortgagePayment;
    let netCashFlow = 0;

    // Check if property has been delivered yet
    const holdingUntilDelivery = data.holdingPeriod || 0;
    const isPropertyDelivered = year > holdingUntilDelivery;

    if (data.calculationMode === "investment") {
      if (isPropertyDelivered) {
        // Property delivered - rental income active + all expenses
        rentalIncome = effectiveRentalIncome;
        operatingExpenses = totalExpenses;
        netCashFlow = (effectiveRentalIncome - totalExpenses) - mortgagePayments - installmentsForYear;
      } else {
        // Holding period - NO rental income, NO expenses (only installments + mortgage if any)
        rentalIncome = 0;
        operatingExpenses = 0;
        netCashFlow = -mortgagePayments - installmentsForYear;
      }
    } else {
      const rentSavings = data.comparableRent ? data.comparableRent * 12 : 0;
      rentalIncome = rentSavings;
      netCashFlow = rentSavings - mortgagePayments - installmentsForYear - totalExpenses;
    }

    cumulativeCashFlow += netCashFlow;
    totalCashFlow += netCashFlow;

    schedule.push({
      year,
      label: lookupLabels(year) || (isPropertyDelivered ? undefined : "⏳ Holding Period (Waiting for Delivery)"),
      rentalIncome: rentalIncome || undefined,
      operatingExpenses: operatingExpenses || undefined,
      mortgagePayments: mortgagePayments || undefined,
      installments: installmentsForYear || undefined,
      netCashFlow,
      cumulativeCashFlow,
      cumulativeInvestment,
    });
  }

  results.installmentSchedule = schedule;
  results.totalCashFlow = totalCashFlow;
  
  if (data.calculationMode === "investment") {
    // Investment mode calculations
    if (data.monthlyRent) {
      // Get cash flow from first year with actual rental income (after delivery)
      const holdingUntilDelivery = data.holdingPeriod || 0;
      results.annualCashFlow = schedule.find((entry) => entry.year === holdingUntilDelivery + 1)?.netCashFlow;
    }
    
    // Enhanced Capital appreciation with currency/gold projections
    let growthRate = data.annualPriceGrowth / 100;
    
    // Apply currency and gold trends to future projections
    if (results.usdRateChange && results.goldPriceChange) {
      const avgInflationHedge = (Math.abs(results.usdRateChange) + Math.abs(results.goldPriceChange)) / 200; // Convert to decimal
      growthRate = Math.max(growthRate, growthRate + avgInflationHedge); // Boost growth if currency/gold indicate inflation
    }
    
    // Property appreciates over the TOTAL period (construction + holding)
    const futureValue = data.purchasePrice * Math.pow(1 + growthRate, totalPeriod);
    const grossCapitalGain = futureValue - data.purchasePrice;
    const saleProceeds = futureValue - remainingLoanBalance;
    results.capitalGain = grossCapitalGain;
    
    // Total returns
    const totalNetProfit = totalCashFlow + saleProceeds;
    results.totalNetProfit = totalNetProfit;
    
    // ROI calculations
    if (totalInvestment > 0) {
      results.roiPercentage = (totalNetProfit / totalInvestment) * 100;
    }
    
    // Inflation-adjusted ROI - Uses Fisher equation
    if (results.usdRateChange && totalPeriod > 0) {
      // usdRateChange is total % change over the period, convert to total inflation rate
      const totalInflationRate = Math.abs(results.usdRateChange) / 100;
      const nominalROI = results.roiPercentage / 100;
      // Fisher equation: Real Return = (1 + Nominal) / (1 + Inflation) - 1
      const realROI = ((1 + nominalROI) / (1 + totalInflationRate)) - 1;
      results.inflationAdjustedROI = realROI * 100;
      
      // Also calculate annualized inflation rate for reference
      const annualizedInflation = (Math.pow(1 + totalInflationRate, 1 / totalPeriod) - 1) * 100;
      results.annualizedInflationRate = annualizedInflation;
    }
    
    // Real value preservation analysis - Uses Fisher equation for accurate comparison
    if (results.usdRateChange && totalPeriod > 0) {
      const totalInflationRate = Math.abs(results.usdRateChange) / 100;
      const nominalROI = results.roiPercentage / 100;
      // How much real value was preserved after accounting for inflation
      const realReturn = ((1 + nominalROI) / (1 + totalInflationRate)) - 1;
      results.realValuePreservation = realReturn * 100;
    }
    
    if (results.goldPriceChange && totalPeriod > 0) {
      const goldInflationRate = results.goldPriceChange / 100;
      const nominalROI = results.roiPercentage / 100;
      // How property performed vs gold as inflation hedge
      const realReturnVsGold = ((1 + nominalROI) / (1 + goldInflationRate)) - 1;
      results.goldHedgeEffectiveness = realReturnVsGold * 100;
    }
    
    // Cash-on-cash return from first year with actual rental income (after delivery)
    // Uses actual capital invested up to that point, not total future investment
    const holdingUntilDelivery = data.holdingPeriod || 0;
    const firstYearEntry = schedule.find((entry) => entry.year === holdingUntilDelivery + 1);
    if (firstYearEntry && firstYearEntry.cumulativeInvestment > 0) {
      results.cashOnCashReturn = (firstYearEntry.netCashFlow / firstYearEntry.cumulativeInvestment) * 100;
    }
    
    const paybackEntry = schedule.find((entry) => entry.cumulativeCashFlow >= 0);
    if (paybackEntry) {
      const previousEntry = schedule
        .filter((entry) => entry.year < paybackEntry.year)
        .reverse()
        .find((entry) => entry.cumulativeCashFlow < 0);
      if (previousEntry && paybackEntry.netCashFlow !== 0) {
        const fraction =
          (-previousEntry.cumulativeCashFlow) / (paybackEntry.netCashFlow || 1);
        results.paybackPeriod = previousEntry.year + Math.min(Math.max(fraction, 0), 1);
      } else {
        results.paybackPeriod = paybackEntry.year;
      }
    }
    
  } else if (data.calculationMode === "personal") {
    // Personal mode calculations with inflation analysis
    if (data.comparableRent && results.monthlyMortgagePayment) {
      const monthlySavings = data.comparableRent - results.monthlyMortgagePayment;
      results.totalSavingsVsRenting = monthlySavings * 12 * totalPeriod;
      
      // Adjust for inflation
      if (results.usdRateChange) {
        const inflationRate = Math.abs(results.usdRateChange) / 100;
        const realSavings = results.totalSavingsVsRenting / Math.pow(1 + inflationRate, totalPeriod);
        results.inflationAdjustedSavings = realSavings;
      }
    }
    
    // Equity built over time - CORRECTED CALCULATION
    if (data.hasLoan && data.loanDuration && results.monthlyMortgagePayment) {
      const monthlyRate = (data.interestRate || 0) / 100 / 12;
      const paymentsMade = totalPeriod * 12;
      
      // Calculate remaining balance using proper amortization
      let remainingBalance = loanAmount;
      if (monthlyRate > 0) {
        const totalPayments = data.loanDuration * 12;
        if (paymentsMade < totalPayments) {
          remainingBalance = loanAmount * Math.pow(1 + monthlyRate, paymentsMade) - 
                           results.monthlyMortgagePayment * (Math.pow(1 + monthlyRate, paymentsMade) - 1) / monthlyRate;
        } else {
          remainingBalance = 0;
        }
      } else {
        remainingBalance = Math.max(0, loanAmount - (results.monthlyMortgagePayment * paymentsMade));
      }
      
      const principalPaidDown = loanAmount - remainingBalance;
      results.equityBuilt = data.downPayment + principalPaidDown;
    }
    
    // Enhanced capital appreciation
    let growthRate = data.annualPriceGrowth / 100;
    if (results.usdRateChange && results.goldPriceChange) {
      const avgInflationHedge = (Math.abs(results.usdRateChange) + Math.abs(results.goldPriceChange)) / 200;
      growthRate = Math.max(growthRate, growthRate + avgInflationHedge);
    }
    
    const futureValue = data.purchasePrice * Math.pow(1 + growthRate, totalPeriod);
    results.capitalGain = futureValue - data.purchasePrice;
    const saleProceeds = futureValue - remainingLoanBalance;
    const totalNetProfit = totalCashFlow + saleProceeds;
    results.totalNetProfit = totalNetProfit;
    if (totalInvestment > 0) {
      results.roiPercentage = (totalNetProfit / totalInvestment) * 100;
    }
  }
  
  return results;
}

export const saveCalculation = mutation({
  args: {
    purchasePrice: v.optional(v.number()),
    downPayment: v.optional(v.number()),
    currency: v.union(v.literal("EGP"), v.literal("USD")),
    annualPriceGrowth: v.optional(v.number()),
    holdingPeriod: v.optional(v.number()),
    propertySize: v.optional(v.number()),
    propertyLocation: v.optional(v.string()),
    propertyType: v.union(v.literal("new_developer"), v.literal("resale")),
    originalPurchaseDate: v.optional(v.string()),
    calculationMode: v.union(v.literal("investment"), v.literal("personal")),
    monthlyRent: v.optional(v.number()),
    rentalStartYear: v.optional(v.number()),
    occupancyRate: v.optional(v.number()),
    serviceCharges: v.optional(v.number()),
    maintenanceCost: v.optional(v.number()),
    propertyTax: v.optional(v.number()),
    hasLoan: v.optional(v.boolean()),
    loanAmount: v.optional(v.number()),
    interestRate: v.optional(v.number()),
    loanDuration: v.optional(v.number()),
    installmentPlan: v.optional(
      v.array(
        v.object({
          year: v.number(),
          amount: v.number(),
          label: v.optional(v.string()),
        })
      )
    ),
    comparableRent: v.optional(v.number()),
    includeGoldComparison: v.optional(v.boolean()),
    goldWeight: v.optional(v.number()),
    manualUsdRate: v.optional(v.number()),
    manualUsdDate: v.optional(v.string()),
    manualGoldPrice: v.optional(v.number()),
    manualGoldDate: v.optional(v.string()),
    title: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    
    // Set defaults for calculations
    const calculationData = {
      ...args,
      purchasePrice: args.purchasePrice || 0,
      downPayment: args.downPayment || 0,
      hasLoan: args.hasLoan || false,
      annualPriceGrowth: args.annualPriceGrowth || 0,
      holdingPeriod: args.holdingPeriod || 1,
      propertyType: args.propertyType || "new_developer",
      includeGoldComparison: args.includeGoldComparison || false,
    };
    
    // Get historical data for currency and gold analysis
    let historicalData = null;
    
    // Determine USD rate (manual override or API)
    let currentUsdRate: number;
    let usdRateSource: "manual" | "api";
    let usdRateDate: string;
    
    if (calculationData.manualUsdRate !== undefined) {
      // Use manual USD rate
      currentUsdRate = calculationData.manualUsdRate;
      usdRateSource = "manual";
      usdRateDate = calculationData.manualUsdDate || new Date().toISOString().split('T')[0];
    } else {
      // Fetch from API
      const apiUsdRate = await ctx.db
        .query("exchangeRates")
        .filter((q) => 
          q.and(
            q.eq(q.field("fromCurrency"), "USD"),
            q.eq(q.field("toCurrency"), "EGP")
          )
        )
        .order("desc")
        .first();
      currentUsdRate = apiUsdRate?.rate || 50;
      usdRateSource = "api";
      usdRateDate = apiUsdRate?.date || new Date().toISOString().split('T')[0];
    }
    
    // Determine Gold price (manual override or API)
    let currentGoldPrice: number;
    let goldPriceSource: "manual" | "api";
    let goldPriceDate: string;
    
    if (calculationData.manualGoldPrice !== undefined) {
      // Use manual gold price
      currentGoldPrice = calculationData.manualGoldPrice;
      goldPriceSource = "manual";
      goldPriceDate = calculationData.manualGoldDate || new Date().toISOString().split('T')[0];
    } else {
      // Fetch from API
      const apiGoldPrice = await ctx.db
        .query("goldPrices")
        .order("desc")
        .first();
      currentGoldPrice = apiGoldPrice?.pricePerOunce || 2000;
      goldPriceSource = "api";
      goldPriceDate = apiGoldPrice?.date || new Date().toISOString().split('T')[0];
    }
    
    if (calculationData.originalPurchaseDate) {
      // Fetch historical USD and Gold rates for resale properties
      const historicalUsdRate = await ctx.db
        .query("exchangeRates")
        .withIndex("by_date_and_pair", (q) => 
          q.eq("date", calculationData.originalPurchaseDate!)
           .eq("fromCurrency", "USD")
           .eq("toCurrency", "EGP")
        )
        .first();
      
      const historicalGoldPrice = await ctx.db
        .query("goldPrices")
        .withIndex("by_date", (q) => q.eq("date", calculationData.originalPurchaseDate!))
        .first();
      
      historicalData = {
        usdRateAtPurchase: historicalUsdRate?.rate || 30,
        usdRateNow: currentUsdRate,
        goldPriceAtPurchase: historicalGoldPrice?.pricePerOunce || 1800,
        goldPriceNow: currentGoldPrice,
        usdRateSource,
        usdRateAsOf: usdRateDate,
        goldPriceSource,
        goldPriceAsOf: goldPriceDate,
      };
    } else {
      // For new properties, use current prices as baseline
      historicalData = {
        usdRateAtPurchase: currentUsdRate,
        usdRateNow: currentUsdRate,
        goldPriceAtPurchase: currentGoldPrice,
        goldPriceNow: currentGoldPrice,
        usdRateSource,
        usdRateAsOf: usdRateDate,
        goldPriceSource,
        goldPriceAsOf: goldPriceDate,
      };
    }
    
    // Perform calculations with historical data
    const results = performCalculations(calculationData, historicalData);
    
    const calculationId = await ctx.db.insert("calculations", {
      userId: userId || undefined,
      ...calculationData,
      results,
    });
    
    return { calculationId, results };
  },
});

export const getCalculation = query({
  args: { calculationId: v.id("calculations") },
  handler: async (ctx, args) => {
    const calculation = await ctx.db.get(args.calculationId);
    if (!calculation) {
      throw new Error("Calculation not found");
    }
    
    return calculation;
  },
});

export const getUserCalculations = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }
    
    return await ctx.db
      .query("calculations")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

export const updateCalculation = mutation({
  args: {
    calculationId: v.id("calculations"),
    purchasePrice: v.optional(v.number()),
    downPayment: v.optional(v.number()),
    currency: v.union(v.literal("EGP"), v.literal("USD")),
    annualPriceGrowth: v.optional(v.number()),
    holdingPeriod: v.optional(v.number()),
    propertySize: v.optional(v.number()),
    propertyLocation: v.optional(v.string()),
    propertyType: v.union(v.literal("new_developer"), v.literal("resale")),
    originalPurchaseDate: v.optional(v.string()),
    calculationMode: v.union(v.literal("investment"), v.literal("personal")),
    monthlyRent: v.optional(v.number()),
    rentalStartYear: v.optional(v.number()),
    occupancyRate: v.optional(v.number()),
    serviceCharges: v.optional(v.number()),
    maintenanceCost: v.optional(v.number()),
    propertyTax: v.optional(v.number()),
    hasLoan: v.optional(v.boolean()),
    loanAmount: v.optional(v.number()),
    interestRate: v.optional(v.number()),
    loanDuration: v.optional(v.number()),
    installmentPlan: v.optional(
      v.array(
        v.object({
          year: v.number(),
          amount: v.number(),
          label: v.optional(v.string()),
        })
      )
    ),
    comparableRent: v.optional(v.number()),
    includeGoldComparison: v.optional(v.boolean()),
    goldWeight: v.optional(v.number()),
    manualUsdRate: v.optional(v.number()),
    manualUsdDate: v.optional(v.string()),
    manualGoldPrice: v.optional(v.number()),
    manualGoldDate: v.optional(v.string()),
    title: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    const { calculationId, ...updateData } = args;
    
    const existing = await ctx.db.get(calculationId);
    if (!existing) {
      throw new Error("Calculation not found");
    }
    
    if (existing.userId !== userId) {
      throw new Error("Unauthorized");
    }
    
    // Perform calculations
    const results = performCalculations(updateData);
    
    await ctx.db.patch(calculationId, {
      ...updateData,
      results,
    });
    
    return { calculationId, results };
  },
});

export const deleteCalculation = mutation({
  args: { calculationId: v.id("calculations") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    
    const calculation = await ctx.db.get(args.calculationId);
    if (!calculation) {
      throw new Error("Calculation not found");
    }
    
    if (calculation.userId !== userId) {
      throw new Error("Unauthorized");
    }
    
    await ctx.db.delete(args.calculationId);
    return { success: true };
  },
});

export const clearAllCalculations = internalMutation({
  args: {},
  handler: async (ctx) => {
    const calculations = await ctx.db.query("calculations").collect();
    for (const calculation of calculations) {
      await ctx.db.delete(calculation._id);
    }
    return { deleted: calculations.length };
  },
});
