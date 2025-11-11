import { useState, useEffect } from "react";
import { useMutation, useQuery, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { PropertyDetailsForm } from "./PropertyDetailsForm";
import { InvestmentForm } from "./InvestmentForm";
import { PersonalForm } from "./PersonalForm";
import { LoanForm } from "./LoanForm";
import { ResultsDisplay } from "./ResultsDisplay";
import { InstallmentPlanForm } from "./InstallmentPlanForm";

interface CalculatorProps {
  onSaved: () => void;
}

export function Calculator({ onSaved }: CalculatorProps) {
  const [formData, setFormData] = useState({
    // Property Details
    purchasePrice: 0,
    downPayment: 0,
    currency: "EGP" as "EGP" | "USD",
    annualPriceGrowth: 10,
    holdingPeriod: 5,
    propertySize: undefined as number | undefined,
    propertyLocation: "",
    propertyType: "new_developer" as "new_developer" | "resale",
    originalPurchaseDate: "",
    
    // Mode - Only investment or personal now
    calculationMode: "investment" as "investment" | "personal",
    
    // Investment Fields
    monthlyRent: undefined as number | undefined,
    rentalStartYear: 1,
    occupancyRate: 95,
    serviceCharges: 0,
    maintenanceCost: 2,
    propertyTax: 0,
    
    // Loan Fields
    hasLoan: false,
    loanAmount: undefined as number | undefined,
    interestRate: undefined as number | undefined,
    loanDuration: undefined as number | undefined,
    installmentPlan: [] as Array<{ year?: number; amount?: number; label?: string }>,
    
    // Personal Fields
    comparableRent: undefined as number | undefined,
    
    // Gold Comparison Fields (integrated)
    includeGoldComparison: true,
    goldWeight: undefined as number | undefined,
    
    // Manual Market Data Overrides
    manualUsdRate: undefined as number | undefined,
    manualUsdDate: undefined as string | undefined,
    manualGoldPrice: undefined as number | undefined,
    manualGoldDate: undefined as string | undefined,
    
    // Metadata
    title: "",
    notes: "",
  });

  const [results, setResults] = useState<any>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  
  const saveCalculation = useMutation(api.calculations.saveCalculation);
  const fetchGoldPrices = useAction(api.goldPrices.fetchGoldPrices);
  const fetchExchangeRates = useAction(api.exchangeRates.fetchExchangeRates);
  const latestGoldPrice = useQuery(api.goldPrices.getLatestGoldPrice);
  const latestExchangeRate = useQuery(api.exchangeRates.getLatestExchangeRate, {
    fromCurrency: "USD",
    toCurrency: "EGP"
  });

  // Fetch current market data on component mount
  useEffect(() => {
    fetchGoldPrices().catch(console.error);
    fetchExchangeRates().catch(console.error);
  }, [fetchGoldPrices, fetchExchangeRates]);

  const handleCalculate = async () => {
    setIsCalculating(true);
    try {
      const sanitizedInstallments = (formData.installmentPlan || [])
        .filter(
          (entry) =>
            entry &&
            typeof entry.year === "number" &&
            !Number.isNaN(entry.year) &&
            typeof entry.amount === "number" &&
            !Number.isNaN(entry.amount)
        )
        .map((entry) => ({
          year: Number(entry.year),
          amount: Number(entry.amount),
          label: entry.label?.trim() || undefined,
        }));

      const payload = {
        ...formData,
        installmentPlan: sanitizedInstallments.length > 0 ? sanitizedInstallments : undefined,
      };

      const result = await saveCalculation(payload);
      setResults(result.results);
      toast.success("Calculation completed successfully!");
    } catch (error) {
      toast.error("Failed to calculate. Please check your inputs.");
      console.error(error);
    } finally {
      setIsCalculating(false);
    }
  };

  const updateFormData = (updates: Partial<typeof formData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const isFormValid = () => {
    const basicValid = formData.purchasePrice > 0 && formData.downPayment > 0;
    if (formData.propertyType === "resale") {
      return basicValid && formData.originalPurchaseDate;
    }
    return basicValid;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Input Forms */}
      <div className="space-y-6">
        {/* Market Data Display */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Current Market Data (API)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-green-50 p-3 rounded-lg">
              <p className="text-sm text-green-700">USD/EGP Exchange Rate</p>
              <p className="text-lg font-semibold text-green-900">
                {latestExchangeRate?.rate?.toFixed(2) || "Loading..."} EGP
              </p>
              <p className="text-xs text-green-600 mt-1">
                {latestExchangeRate?.date || ""}
              </p>
            </div>
            <div className="bg-yellow-50 p-3 rounded-lg">
              <p className="text-sm text-yellow-700">Gold Price</p>
              <p className="text-lg font-semibold text-yellow-900">
                ${latestGoldPrice?.pricePerOunce?.toFixed(2) || "Loading..."}/oz
              </p>
              <p className="text-xs text-yellow-600 mt-1">
                {latestGoldPrice?.date || ""}
              </p>
            </div>
          </div>
        </div>

        {/* Manual Market Data Overrides */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Manual Rate Inputs (Optional)</h2>
            <span className="text-xs text-gray-500">Override API rates</span>
          </div>
          
          <div className="bg-blue-50 p-4 rounded-lg mb-4">
            <p className="text-sm text-blue-800">
              💡 <strong>Use manual rates when:</strong> You have specific rates for a calculation, want to test scenarios, 
              or need rates from a specific date not available via API. Manual rates will override API data completely.
            </p>
          </div>

          <div className="space-y-4">
            {/* Manual USD Rate */}
            <div className="border border-gray-200 p-4 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-3">USD/EGP Exchange Rate</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rate (1 USD = X EGP)
                  </label>
                  <input
                    type="number"
                    value={formData.manualUsdRate || ""}
                    onChange={(e) => updateFormData({ 
                      manualUsdRate: e.target.value ? Number(e.target.value) : undefined 
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={`API: ${latestExchangeRate?.rate?.toFixed(2) || "Loading..."}`}
                    min="0"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Effective Date
                  </label>
                  <input
                    type="date"
                    value={formData.manualUsdDate || ""}
                    onChange={(e) => updateFormData({ manualUsdDate: e.target.value || undefined })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>
              {formData.manualUsdRate && (
                <div className="mt-2 text-xs text-green-600 flex items-center">
                  <span>✓ Using manual rate: {formData.manualUsdRate.toFixed(2)} EGP</span>
                  <button
                    onClick={() => updateFormData({ manualUsdRate: undefined, manualUsdDate: undefined })}
                    className="ml-2 text-red-600 hover:text-red-700 underline"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            {/* Manual Gold Price */}
            <div className="border border-gray-200 p-4 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-3">Gold Price per Ounce</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Price (USD/oz)
                  </label>
                  <input
                    type="number"
                    value={formData.manualGoldPrice || ""}
                    onChange={(e) => updateFormData({ 
                      manualGoldPrice: e.target.value ? Number(e.target.value) : undefined 
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={`API: ${latestGoldPrice?.pricePerOunce?.toFixed(2) || "Loading..."}`}
                    min="0"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Effective Date
                  </label>
                  <input
                    type="date"
                    value={formData.manualGoldDate || ""}
                    onChange={(e) => updateFormData({ manualGoldDate: e.target.value || undefined })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>
              {formData.manualGoldPrice && (
                <div className="mt-2 text-xs text-green-600 flex items-center">
                  <span>✓ Using manual price: ${formData.manualGoldPrice.toFixed(2)}/oz</span>
                  <button
                    onClick={() => updateFormData({ manualGoldPrice: undefined, manualGoldDate: undefined })}
                    className="ml-2 text-red-600 hover:text-red-700 underline"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Analysis Type Selection */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">What type of property analysis?</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div 
              className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                formData.calculationMode === "investment" 
                  ? "border-blue-500 bg-blue-50" 
                  : "border-gray-200 hover:border-gray-300"
              }`}
              onClick={() => updateFormData({ calculationMode: "investment" })}
            >
              <div className="text-center">
                <div className="text-3xl mb-2">🏢</div>
                <h3 className="font-semibold text-gray-900">Investment Property</h3>
                <p className="text-sm text-gray-600 mt-1">
                  Rental income, ROI, cash flow analysis
                </p>
              </div>
            </div>
            
            <div 
              className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                formData.calculationMode === "personal" 
                  ? "border-blue-500 bg-blue-50" 
                  : "border-gray-200 hover:border-gray-300"
              }`}
              onClick={() => updateFormData({ calculationMode: "personal" })}
            >
              <div className="text-center">
                <div className="text-3xl mb-2">🏠</div>
                <h3 className="font-semibold text-gray-900">Personal Home</h3>
                <p className="text-sm text-gray-600 mt-1">
                  Buy vs rent, mortgage analysis
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Property Details</h2>
          <PropertyDetailsForm data={formData} onChange={updateFormData} />
        </div>

        {formData.calculationMode === "investment" ? (
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-xl font-semibold mb-4">Investment Details</h2>
            <InvestmentForm data={formData} onChange={updateFormData} />
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-xl font-semibold mb-4">Personal Use Details</h2>
            <PersonalForm data={formData} onChange={updateFormData} />
          </div>
        )}

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Financing</h2>
          <LoanForm data={formData} onChange={updateFormData} />
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Installment Plan (Optional)</h2>
          <InstallmentPlanForm data={formData} onChange={updateFormData} />
        </div>

        {/* Gold Comparison Section */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Gold Investment Comparison</h2>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.includeGoldComparison}
                onChange={(e) => updateFormData({ includeGoldComparison: e.target.checked })}
                className="mr-2"
              />
              <span className="text-sm text-gray-600">Include gold analysis</span>
            </label>
          </div>
          
          {formData.includeGoldComparison && (
            <div className="space-y-4">
              <div className="bg-yellow-50 p-4 rounded-lg">
                <h4 className="font-medium text-yellow-900 mb-2">💰 Alternative Investment Analysis</h4>
                <p className="text-sm text-yellow-800">
                  Compare your real estate investment with gold as an alternative. 
                  We'll calculate what the same investment amount would return if invested in gold.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Gold Weight for Comparison (Ounces) - Optional
                </label>
                <input
                  type="number"
                  value={formData.goldWeight || ""}
                  onChange={(e) => updateFormData({ goldWeight: e.target.value ? Number(e.target.value) : undefined })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Leave empty to auto-calculate based on down payment"
                  min="0"
                  step="0.1"
                />
                <p className="text-xs text-gray-500 mt-1">
                  If left empty, we'll calculate how much gold you could buy with your down payment amount.
                  Current gold price: ${latestGoldPrice?.pricePerOunce?.toFixed(2) || "Loading..."}/oz
                </p>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">What we'll compare:</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Real estate ROI vs Gold ROI over the same period</li>
                  <li>• Historical gold price trends and projections</li>
                  <li>• Portfolio diversification insights</li>
                  <li>• Inflation hedge effectiveness comparison</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Additional Information</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Calculation Title (Optional)
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => updateFormData({ title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Downtown Apartment Investment vs Gold"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes (Optional)
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => updateFormData({ notes: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Additional notes about this calculation..."
              />
            </div>
          </div>
        </div>

        <button
          onClick={handleCalculate}
          disabled={isCalculating || !isFormValid()}
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isCalculating ? "Calculating..." : "Calculate Real Estate Returns" + (formData.includeGoldComparison ? " & Gold Comparison" : "")}
        </button>
      </div>

      {/* Results */}
      <div className="lg:sticky lg:top-24">
        {results ? (
          <ResultsDisplay 
            results={results} 
            formData={formData}
            onSaved={onSaved}
          />
        ) : (
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-xl font-semibold mb-4">Results</h2>
            <div className="text-center text-gray-500 py-12">
              <div className="text-4xl mb-4">📊</div>
              <p>
                Fill in the property details and click "Calculate" to see your results
              </p>
              {formData.includeGoldComparison && (
                <p className="text-sm text-amber-600 mt-2">
                  💡 Gold comparison analysis will be included
                </p>
              )}
              {formData.propertyType === "resale" && (
                <p className="text-sm text-amber-600 mt-2">
                  💱 Currency & gold trend analysis will be included for resale properties
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
