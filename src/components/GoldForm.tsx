import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

interface GoldFormProps {
  data: any;
  onChange: (updates: any) => void;
  latestGoldPrice: any;
}

export function GoldForm({ data, onChange, latestGoldPrice }: GoldFormProps) {
  const currentYear = new Date().getFullYear();
  
  // Get gold prices for purchase and sell years
  const purchaseYearPrice = useQuery(api.goldPrices.getGoldPriceByDate, 
    data.purchaseYear ? { date: `${data.purchaseYear}-01-01` } : "skip"
  );
  const sellYearPrice = useQuery(api.goldPrices.getGoldPriceByDate, 
    data.sellYear ? { date: `${data.sellYear}-01-01` } : "skip"
  );

  // Auto-update gold prices when years change
  const handlePurchaseYearChange = (year: number) => {
    onChange({ 
      purchaseYear: year,
      goldPurchasePrice: purchaseYearPrice?.pricePerOunce || latestGoldPrice?.pricePerOunce || 2000
    });
  };

  const handleSellYearChange = (year: number) => {
    onChange({ 
      sellYear: year,
      goldSellPrice: sellYearPrice?.pricePerOunce || latestGoldPrice?.pricePerOunce || 2000
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-yellow-50 p-4 rounded-lg mb-4">
        <h4 className="font-medium text-yellow-900 mb-2">💰 Current Gold Price</h4>
        <p className="text-lg font-semibold text-yellow-800">
          ${latestGoldPrice?.pricePerOunce?.toFixed(2) || "Loading..."} per ounce
        </p>
        <p className="text-sm text-yellow-700">
          Last updated: {latestGoldPrice?.date || "N/A"}
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Gold Weight (Ounces) *
        </label>
        <input
          type="number"
          value={data.goldWeight || ""}
          onChange={(e) => onChange({ goldWeight: e.target.value ? Number(e.target.value) : undefined })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="10"
          min="0"
          step="0.1"
        />
        <p className="text-xs text-gray-500 mt-1">
          1 ounce = 31.1 grams
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Purchase Year *
          </label>
          <select
            value={data.purchaseYear || currentYear}
            onChange={(e) => handlePurchaseYearChange(Number(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {Array.from({ length: 20 }, (_, i) => currentYear - 10 + i).map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Sell Year *
          </label>
          <select
            value={data.sellYear || currentYear + 5}
            onChange={(e) => handleSellYearChange(Number(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {Array.from({ length: 20 }, (_, i) => currentYear + i).map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Purchase Price per Ounce ($)
          </label>
          <input
            type="number"
            value={data.goldPurchasePrice || ""}
            onChange={(e) => onChange({ goldPurchasePrice: e.target.value ? Number(e.target.value) : undefined })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder={purchaseYearPrice?.pricePerOunce?.toString() || latestGoldPrice?.pricePerOunce?.toString() || "2000"}
            min="0"
            step="0.01"
          />
          {purchaseYearPrice && (
            <p className="text-xs text-green-600 mt-1">
              Historical price for {data.purchaseYear}: ${purchaseYearPrice.pricePerOunce.toFixed(2)}
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Expected Sell Price per Ounce ($)
          </label>
          <input
            type="number"
            value={data.goldSellPrice || ""}
            onChange={(e) => onChange({ goldSellPrice: e.target.value ? Number(e.target.value) : undefined })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder={sellYearPrice?.pricePerOunce?.toString() || latestGoldPrice?.pricePerOunce?.toString() || "2500"}
            min="0"
            step="0.01"
          />
          {sellYearPrice && (
            <p className="text-xs text-green-600 mt-1">
              Historical price for {data.sellYear}: ${sellYearPrice.pricePerOunce.toFixed(2)}
            </p>
          )}
        </div>
      </div>

      <div className="bg-blue-50 p-4 rounded-lg">
        <h4 className="font-medium text-blue-900 mb-2">Gold Investment Benefits</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Hedge against inflation and currency devaluation</li>
          <li>• Portfolio diversification and risk management</li>
          <li>• Historical store of value over long periods</li>
          <li>• Liquidity and global market acceptance</li>
        </ul>
      </div>
    </div>
  );
}
