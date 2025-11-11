import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Update gold prices daily at 9 AM UTC
crons.interval("update gold prices", { hours: 24 }, internal.goldPrices.updateGoldPricesDaily, {});

// Update exchange rates daily at 10 AM UTC
crons.interval("update exchange rates", { hours: 24 }, internal.exchangeRates.updateExchangeRatesDaily, {});

export default crons;
