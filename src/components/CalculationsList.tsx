import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface CalculationsListProps {
  onEdit: () => void;
}

export function CalculationsList({ onEdit }: CalculationsListProps) {
  const calculations = useQuery(api.calculations.getUserCalculations);
  const deleteCalculation = useMutation(api.calculations.deleteCalculation);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleDelete = async (calculationId: string) => {
    if (confirm("Are you sure you want to delete this calculation?")) {
      try {
        await deleteCalculation({ calculationId: calculationId as any });
        toast.success("Calculation deleted successfully");
      } catch (error) {
        toast.error("Failed to delete calculation");
      }
    }
  };

  const handleExport = (calc: any) => {
    // Create a print-friendly version of just this calculation
    const printWindow = window.open('', '', 'width=800,height=600');
    if (!printWindow) {
      toast.error("Please allow pop-ups to export calculations");
      return;
    }

    const title = calc.title || `${calc.calculationMode === "investment" ? "Investment Property" : "Personal Property"} Analysis`;
    
    let scheduleRows = '';
    if (calc.results?.installmentSchedule && calc.results.installmentSchedule.length > 0) {
      scheduleRows = calc.results.installmentSchedule.map((entry: any) => `
        <tr>
          <td style="border: 1px solid #ddd; padding: 8px;">${entry.year === 0 ? '0 (purchase)' : entry.year}</td>
          <td style="border: 1px solid #ddd; padding: 8px;">${entry.label || '—'}</td>
          <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">${entry.rentalIncome !== undefined ? formatCurrency(entry.rentalIncome, calc.currency) : '—'}</td>
          <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">${entry.operatingExpenses !== undefined ? formatCurrency(entry.operatingExpenses, calc.currency) : '—'}</td>
          <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">${entry.mortgagePayments !== undefined ? formatCurrency(entry.mortgagePayments, calc.currency) : '—'}</td>
          <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">${entry.installments !== undefined ? formatCurrency(entry.installments, calc.currency) : '—'}</td>
          <td style="border: 1px solid #ddd; padding: 8px; text-align: right; color: ${entry.netCashFlow >= 0 ? 'green' : 'red'};">${formatCashFlow(entry.netCashFlow, calc.currency)}</td>
          <td style="border: 1px solid #ddd; padding: 8px; text-align: right; color: ${entry.cumulativeCashFlow >= 0 ? 'green' : 'red'};">${formatCashFlow(entry.cumulativeCashFlow, calc.currency)}</td>
        </tr>
      `).join('');
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${title}</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            margin: 20px; 
            font-size: 12px;
            max-width: 1200px;
          }
          h1 { 
            color: #1e40af; 
            font-size: 20px;
            margin-bottom: 5px;
          }
          h2 { 
            color: #374151; 
            font-size: 16px;
            margin-top: 20px;
            margin-bottom: 10px;
            border-bottom: 2px solid #e5e7eb;
            padding-bottom: 5px;
          }
          .header { 
            margin-bottom: 20px; 
            border-bottom: 3px solid #1e40af;
            padding-bottom: 10px;
          }
          .info-grid { 
            display: grid; 
            grid-template-columns: repeat(4, 1fr); 
            gap: 10px; 
            margin-bottom: 15px;
          }
          .info-box { 
            background: #f9fafb; 
            padding: 10px; 
            border-radius: 5px;
            border: 1px solid #e5e7eb;
          }
          .info-label { 
            font-size: 10px; 
            color: #6b7280; 
            text-transform: uppercase;
            margin-bottom: 3px;
          }
          .info-value { 
            font-weight: bold; 
            color: #111827;
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 10px;
            font-size: 10px;
          }
          th { 
            background-color: #f3f4f6; 
            padding: 8px; 
            text-align: left; 
            border: 1px solid #ddd;
            font-size: 10px;
          }
          td { 
            padding: 6px; 
            border: 1px solid #ddd;
          }
          @media print {
            body { margin: 10px; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${title}</h1>
          <p style="color: #6b7280; margin: 5px 0;">Created: ${new Date(calc._creationTime).toLocaleDateString()}</p>
        </div>

        <h2>Property Details</h2>
        <div class="info-grid">
          <div class="info-box">
            <div class="info-label">Purchase Price</div>
            <div class="info-value">${formatCurrency(calc.purchasePrice, calc.currency)}</div>
          </div>
          <div class="info-box">
            <div class="info-label">Down Payment</div>
            <div class="info-value">${formatCurrency(calc.downPayment, calc.currency)}</div>
          </div>
          <div class="info-box">
            <div class="info-label">Holding Period</div>
            <div class="info-value">${calc.holdingPeriod} years</div>
          </div>
          <div class="info-box">
            <div class="info-label">Mode</div>
            <div class="info-value" style="text-transform: capitalize;">${calc.calculationMode}</div>
          </div>
          ${calc.propertySize ? `
          <div class="info-box">
            <div class="info-label">Property Size</div>
            <div class="info-value">${calc.propertySize.toLocaleString()} sqm</div>
          </div>` : ''}
          ${calc.propertyLocation ? `
          <div class="info-box">
            <div class="info-label">Location</div>
            <div class="info-value">${calc.propertyLocation}</div>
          </div>` : ''}
          ${calc.propertyType ? `
          <div class="info-box">
            <div class="info-label">Property Type</div>
            <div class="info-value" style="text-transform: capitalize;">${calc.propertyType.replace('_', ' ')}</div>
          </div>` : ''}
          ${calc.originalPurchaseDate ? `
          <div class="info-box">
            <div class="info-label">Original Purchase</div>
            <div class="info-value">${new Date(calc.originalPurchaseDate).toLocaleDateString()}</div>
          </div>` : ''}
        </div>

        ${calc.hasLoan ? `
        <h2>Financing Details</h2>
        <div class="info-grid">
          <div class="info-box">
            <div class="info-label">Loan Amount</div>
            <div class="info-value">${formatCurrency(calc.loanAmount || 0, calc.currency)}</div>
          </div>
          <div class="info-box">
            <div class="info-label">Interest Rate</div>
            <div class="info-value">${formatPercentage(calc.interestRate)}</div>
          </div>
          <div class="info-box">
            <div class="info-label">Loan Duration</div>
            <div class="info-value">${calc.loanDuration} years</div>
          </div>
          ${calc.results?.monthlyMortgagePayment ? `
          <div class="info-box">
            <div class="info-label">Monthly Payment</div>
            <div class="info-value">${formatCurrency(calc.results.monthlyMortgagePayment, calc.currency)}</div>
          </div>` : ''}
        </div>` : ''}

        ${calc.results ? `
        <h2>Performance Results</h2>
        <div class="info-grid">
          <div class="info-box">
            <div class="info-label">Total ROI</div>
            <div class="info-value" style="color: #059669;">${formatPercentage(calc.results.roiPercentage)}</div>
          </div>
          ${calc.results.totalNetProfit !== undefined ? `
          <div class="info-box">
            <div class="info-label">Total Net Profit</div>
            <div class="info-value">${formatCurrency(calc.results.totalNetProfit, calc.currency)}</div>
          </div>` : ''}
          ${calc.results.capitalGain !== undefined ? `
          <div class="info-box">
            <div class="info-label">Capital Gain</div>
            <div class="info-value">${formatCurrency(calc.results.capitalGain, calc.currency)}</div>
          </div>` : ''}
          ${calc.calculationMode === 'investment' ? `
            ${calc.results.annualCashFlow !== undefined ? `
            <div class="info-box">
              <div class="info-label">Annual Cash Flow</div>
              <div class="info-value">${formatCurrency(calc.results.annualCashFlow, calc.currency)}</div>
            </div>` : ''}
            ${calc.results.cashOnCashReturn !== undefined ? `
            <div class="info-box">
              <div class="info-label">Cash-on-Cash Return</div>
              <div class="info-value">${formatPercentage(calc.results.cashOnCashReturn)}</div>
            </div>` : ''}
            ${calc.results.paybackPeriod !== undefined ? `
            <div class="info-box">
              <div class="info-label">Payback Period</div>
              <div class="info-value">${formatYears(calc.results.paybackPeriod)}</div>
            </div>` : ''}
            ${calc.results.capRate !== undefined ? `
            <div class="info-box">
              <div class="info-label">Cap Rate</div>
              <div class="info-value">${formatPercentage(calc.results.capRate)}</div>
            </div>` : ''}
          ` : `
            ${calc.results.totalSavingsVsRenting !== undefined ? `
            <div class="info-box">
              <div class="info-label">Savings vs Renting</div>
              <div class="info-value">${formatCurrency(calc.results.totalSavingsVsRenting, calc.currency)}</div>
            </div>` : ''}
            ${calc.results.equityBuilt !== undefined ? `
            <div class="info-box">
              <div class="info-label">Equity Built</div>
              <div class="info-value">${formatCurrency(calc.results.equityBuilt, calc.currency)}</div>
            </div>` : ''}
          `}
          ${calc.results.inflationAdjustedROI !== undefined ? `
          <div class="info-box">
            <div class="info-label">Inflation Adjusted ROI</div>
            <div class="info-value">${formatPercentage(calc.results.inflationAdjustedROI)}</div>
          </div>` : ''}
        </div>` : ''}

        ${calc.includeGoldComparison && calc.results?.goldComparison ? `
        <h2>Gold Comparison</h2>
        <div class="info-grid">
          <div class="info-box" style="background: #fef3c7;">
            <div class="info-label">Gold ROI</div>
            <div class="info-value">${formatPercentage(calc.results.goldComparison.goldROI)}</div>
          </div>
          <div class="info-box" style="background: #fef3c7;">
            <div class="info-label">Gold Total Return</div>
            <div class="info-value">$${calc.results.goldComparison.goldTotalReturn.toLocaleString()}</div>
          </div>
          <div class="info-box" style="background: #fef3c7;">
            <div class="info-label">Gold Weight</div>
            <div class="info-value">${calc.results.goldComparison.goldWeight?.toFixed(2)} oz</div>
          </div>
        </div>` : ''}

        ${scheduleRows ? `
        <h2>Cash Flow Timeline</h2>
        <table>
          <thead>
            <tr>
              <th>Year</th>
              <th>Label</th>
              <th style="text-align: right;">Income</th>
              <th style="text-align: right;">Operating</th>
              <th style="text-align: right;">Mortgage</th>
              <th style="text-align: right;">Installments</th>
              <th style="text-align: right;">Net Cash Flow</th>
              <th style="text-align: right;">Cumulative</th>
            </tr>
          </thead>
          <tbody>
            ${scheduleRows}
          </tbody>
        </table>` : ''}

        ${calc.notes ? `
        <h2>Notes</h2>
        <p style="background: #f9fafb; padding: 10px; border-radius: 5px; border: 1px solid #e5e7eb;">${calc.notes}</p>
        ` : ''}

        <div class="no-print" style="margin-top: 30px; text-align: center;">
          <button onclick="window.print()" style="background: #2563eb; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; font-size: 14px;">
            Print / Save as PDF
          </button>
          <button onclick="window.close()" style="background: #6b7280; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; font-size: 14px; margin-left: 10px;">
            Close
          </button>
        </div>

        <script>
          // Auto-print dialog after a short delay
          setTimeout(() => {
            // Uncomment the line below to auto-open print dialog
            // window.print();
          }, 500);
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    toast.success("Export window opened - you can now print or save as PDF");
  };

  const formatCurrency = (amount: number, currency: string) => {
    return `${amount.toLocaleString()} ${currency}`;
  };

  const formatPercentage = (value?: number | null) => {
    if (value === undefined || value === null || Number.isNaN(value)) {
      return "N/A";
    }
    return `${value.toFixed(2)}%`;
  };

  const formatYears = (value?: number | null) => {
    if (value === undefined || value === null || Number.isNaN(value)) {
      return "N/A";
    }
    return `${value.toFixed(1)} years`;
  };

  const formatCashFlow = (amount?: number | null, currency?: string) => {
    if (amount === undefined || amount === null || Number.isNaN(amount)) {
      return "N/A";
    }
    const formatted = formatCurrency(Math.abs(amount), currency || "USD");
    return amount < 0 ? `- ${formatted}` : formatted;
  };

  const toggleDetails = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  if (calculations === undefined) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (calculations.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
        <div className="text-4xl mb-4">📊</div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No calculations yet</h3>
        <p className="text-gray-600 mb-4">
          Create your first calculation to help analyze real estate investments.
        </p>
        <button
          onClick={onEdit}
          className="bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors"
        >
          Create New Calculation
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Saved Calculations</h2>
        <button
          onClick={onEdit}
          className="bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors"
        >
          New Calculation
        </button>
      </div>

      <div className="grid gap-4">
        {calculations.map((calc) => (
          <div key={calc._id} className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {calc.title || `${calc.calculationMode === "investment" ? "Investment Property" : "Personal Property"} Analysis`}
                  {calc.includeGoldComparison && " (with Gold Comparison)"}
                </h3>
                <p className="text-sm text-gray-600">
                  Created {new Date(calc._creationTime).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => toggleDetails(calc._id)}
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                >
                  {expandedId === calc._id ? "Hide Details" : "View Details"}
                </button>
                <button
                  onClick={() => handleExport(calc)}
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                >
                  Export PDF
                </button>
                <button
                  onClick={() => handleDelete(calc._id)}
                  className="text-red-600 hover:text-red-700 text-sm font-medium"
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div>
                <p className="text-xs text-gray-500">Purchase Price</p>
                <p className="font-medium">{formatCurrency(calc.purchasePrice, calc.currency)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Down Payment</p>
                <p className="font-medium">{formatCurrency(calc.downPayment, calc.currency)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Holding Period</p>
                <p className="font-medium">{calc.holdingPeriod} years</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Mode</p>
                <p className="font-medium capitalize">{calc.calculationMode}</p>
              </div>
            </div>

            {calc.results && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4 border-t">
                {calc.calculationMode === "investment" ? (
                  <>
                    <div>
                      <p className="text-xs text-gray-500">Total ROI</p>
                      <p className="font-semibold text-green-600">
                        {calc.results.roiPercentage ? `${calc.results.roiPercentage.toFixed(2)}%` : "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Annual Cash Flow</p>
                      <p className="font-semibold">
                        {calc.results.annualCashFlow ? formatCurrency(calc.results.annualCashFlow, calc.currency) : "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Capital Gain</p>
                      <p className="font-semibold">
                        {calc.results.capitalGain ? formatCurrency(calc.results.capitalGain, calc.currency) : "N/A"}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <p className="text-xs text-gray-500">Savings vs Renting</p>
                      <p className="font-semibold text-green-600">
                        {calc.results.totalSavingsVsRenting ? formatCurrency(calc.results.totalSavingsVsRenting, calc.currency) : "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Monthly Payment</p>
                      <p className="font-semibold">
                        {calc.results.monthlyMortgagePayment ? formatCurrency(calc.results.monthlyMortgagePayment, calc.currency) : "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Capital Gain</p>
                      <p className="font-semibold">
                        {calc.results.capitalGain ? formatCurrency(calc.results.capitalGain, calc.currency) : "N/A"}
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Gold Comparison Results */}
            {calc.includeGoldComparison && calc.results?.goldComparison && (
              <div className="mt-4 pt-4 border-t bg-yellow-50 p-3 rounded-lg">
                <p className="text-xs text-yellow-700 mb-2">Gold Comparison</p>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-yellow-600">Gold ROI: </span>
                    <span className="font-semibold">{calc.results.goldComparison.goldROI.toFixed(2)}%</span>
                  </div>
                  <div>
                    <span className="text-yellow-600">Gold Profit: </span>
                    <span className="font-semibold">${calc.results.goldComparison.goldTotalReturn.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            )}

            {calc.propertyLocation && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-gray-500">Location</p>
                <p className="text-sm">{calc.propertyLocation}</p>
              </div>
            )}

            {calc.notes && (
              <div className="mt-2">
                <p className="text-xs text-gray-500">Notes</p>
                <p className="text-sm">{calc.notes}</p>
              </div>
            )}

            {expandedId === calc._id && (
              <div className="mt-6 border-t pt-6 space-y-6">
                <div>
                  <h4 className="text-md font-semibold text-gray-900 mb-3">Property Details</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs uppercase tracking-wide text-slate-500">Property Type</p>
                      <p className="font-medium capitalize">{calc.propertyType || "N/A"}</p>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs uppercase tracking-wide text-slate-500">Property Size</p>
                      <p className="font-medium">
                        {calc.propertySize ? `${calc.propertySize.toLocaleString()} sqm` : "N/A"}
                      </p>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs uppercase tracking-wide text-slate-500">Original Purchase</p>
                      <p className="font-medium">
                        {calc.originalPurchaseDate
                          ? new Date(calc.originalPurchaseDate).toLocaleDateString()
                          : "N/A"}
                      </p>
                    </div>
                    {calc.comparableRent && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="text-xs uppercase tracking-wide text-slate-500">Comparable Rent</p>
                        <p className="font-medium">{formatCurrency(calc.comparableRent, calc.currency)}</p>
                      </div>
                    )}
                    {calc.serviceCharges && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="text-xs uppercase tracking-wide text-slate-500">Service Charges</p>
                        <p className="font-medium">{formatCurrency(calc.serviceCharges, calc.currency)}</p>
                      </div>
                    )}
                    {calc.maintenanceCost && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="text-xs uppercase tracking-wide text-slate-500">Maintenance Cost</p>
                        <p className="font-medium">{`${calc.maintenanceCost.toFixed(2)}% of purchase`}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="text-md font-semibold text-gray-900 mb-3">Financing Snapshot</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="bg-emerald-50 p-3 rounded-lg">
                      <p className="text-xs uppercase tracking-wide text-emerald-700">Loan Amount</p>
                      <p className="font-medium">
                        {calc.loanAmount ? formatCurrency(calc.loanAmount, calc.currency) : "No loan"}
                      </p>
                    </div>
                    <div className="bg-emerald-50 p-3 rounded-lg">
                      <p className="text-xs uppercase tracking-wide text-emerald-700">Interest Rate</p>
                      <p className="font-medium">
                        {calc.interestRate ? formatPercentage(calc.interestRate) : "N/A"}
                      </p>
                    </div>
                    <div className="bg-emerald-50 p-3 rounded-lg">
                      <p className="text-xs uppercase tracking-wide text-emerald-700">Loan Duration</p>
                      <p className="font-medium">
                        {calc.loanDuration ? `${calc.loanDuration} years` : "N/A"}
                      </p>
                    </div>
                    {calc.results?.monthlyMortgagePayment && (
                      <div className="bg-emerald-50 p-3 rounded-lg">
                        <p className="text-xs uppercase tracking-wide text-emerald-700">Monthly Mortgage</p>
                        <p className="font-medium">
                          {formatCurrency(calc.results.monthlyMortgagePayment, calc.currency)}
                        </p>
                      </div>
                    )}
                    {calc.results?.totalInvestment !== undefined && (
                      <div className="bg-emerald-50 p-3 rounded-lg">
                        <p className="text-xs uppercase tracking-wide text-emerald-700">Total Cash Invested</p>
                        <p className="font-medium">
                          {formatCurrency(calc.results.totalInvestment, calc.currency)}
                        </p>
                      </div>
                    )}
                    {calc.results?.totalCashFlow !== undefined && (
                      <div className="bg-emerald-50 p-3 rounded-lg">
                        <p className="text-xs uppercase tracking-wide text-emerald-700">Cumulative Cash Flow</p>
                        <p className="font-medium">
                          {formatCashFlow(calc.results.totalCashFlow, calc.currency)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {calc.results && (
                  <div>
                    <h4 className="text-md font-semibold text-gray-900 mb-3">Performance Highlights</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div className="bg-blue-50 p-3 rounded-lg">
                        <p className="text-xs uppercase tracking-wide text-blue-700">Overall ROI</p>
                        <p className="font-semibold text-blue-900">
                          {formatPercentage(calc.results.roiPercentage)}
                        </p>
                      </div>
                      {calc.calculationMode === "investment" ? (
                        <>
                          <div className="bg-blue-50 p-3 rounded-lg">
                            <p className="text-xs uppercase tracking-wide text-blue-700">Cash-on-Cash Return</p>
                            <p className="font-semibold text-blue-900">
                              {formatPercentage(calc.results.cashOnCashReturn)}
                            </p>
                          </div>
                          <div className="bg-blue-50 p-3 rounded-lg">
                            <p className="text-xs uppercase tracking-wide text-blue-700">Payback Period</p>
                            <p className="font-semibold text-blue-900">
                              {calc.results.paybackPeriod
                                ? formatYears(calc.results.paybackPeriod)
                                : "N/A"}
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="bg-blue-50 p-3 rounded-lg">
                            <p className="text-xs uppercase tracking-wide text-blue-700">Total Savings vs Renting</p>
                            <p className="font-semibold text-blue-900">
                              {calc.results.totalSavingsVsRenting
                                ? formatCurrency(calc.results.totalSavingsVsRenting, calc.currency)
                                : "N/A"}
                            </p>
                          </div>
                          <div className="bg-blue-50 p-3 rounded-lg">
                            <p className="text-xs uppercase tracking-wide text-blue-700">Equity Built</p>
                            <p className="font-semibold text-blue-900">
                              {calc.results.equityBuilt
                                ? formatCurrency(calc.results.equityBuilt, calc.currency)
                                : "N/A"}
                            </p>
                          </div>
                        </>
                      )}
                      {calc.results.inflationAdjustedROI && (
                        <div className="bg-blue-50 p-3 rounded-lg">
                          <p className="text-xs uppercase tracking-wide text-blue-700">Inflation Adjusted ROI</p>
                          <p className="font-semibold text-blue-900">
                            {formatPercentage(calc.results.inflationAdjustedROI)}
                          </p>
                        </div>
                      )}
                      {calc.results.totalNetProfit !== undefined && (
                        <div className="bg-blue-50 p-3 rounded-lg">
                          <p className="text-xs uppercase tracking-wide text-blue-700">Total Net Profit</p>
                          <p className="font-semibold text-blue-900">
                            {formatCurrency(calc.results.totalNetProfit, calc.currency)}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {calc.includeGoldComparison && calc.results?.goldComparison && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <h4 className="text-md font-semibold text-yellow-900 mb-2">Gold Comparison</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-xs uppercase tracking-wide text-yellow-700">Gold ROI</p>
                        <p className="font-semibold text-yellow-900">
                          {formatPercentage(calc.results.goldComparison.goldROI)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-yellow-700">Gold Total Profit</p>
                        <p className="font-semibold text-yellow-900">
                          {formatCurrency(calc.results.goldComparison.goldTotalReturn, "USD")}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-yellow-700">Gold Weight</p>
                        <p className="font-semibold text-yellow-900">
                          {calc.results.goldComparison.goldWeight?.toFixed(2)} oz
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {calc.results?.installmentSchedule && calc.results.installmentSchedule.length > 0 && (
                  <div>
                    <h4 className="text-md font-semibold text-gray-900 mb-3">Cash Flow Timeline</h4>
                    <div className="overflow-x-auto rounded-lg border border-gray-200">
                      <table className="min-w-full divide-y divide-gray-200 text-xs md:text-sm">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-2 text-left font-medium text-gray-600">Year</th>
                            <th className="px-4 py-2 text-left font-medium text-gray-600">Label</th>
                            <th className="px-4 py-2 text-right font-medium text-gray-600">Income</th>
                            <th className="px-4 py-2 text-right font-medium text-gray-600">Operating</th>
                            <th className="px-4 py-2 text-right font-medium text-gray-600">Mortgage</th>
                            <th className="px-4 py-2 text-right font-medium text-gray-600">Installments</th>
                            <th className="px-4 py-2 text-right font-medium text-gray-600">Net Cash Flow</th>
                            <th className="px-4 py-2 text-right font-medium text-gray-600">Cumulative</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                          {calc.results.installmentSchedule.map((entry: any) => (
                            <tr key={entry.year}>
                              <td className="px-4 py-2 font-medium text-gray-700">
                                {entry.year === 0 ? "0 (purchase)" : entry.year}
                              </td>
                              <td className="px-4 py-2 text-gray-500">{entry.label || "—"}</td>
                              <td className="px-4 py-2 text-right text-gray-700">
                                {entry.rentalIncome !== undefined
                                  ? formatCurrency(entry.rentalIncome, calc.currency)
                                  : "—"}
                              </td>
                              <td className="px-4 py-2 text-right text-gray-700">
                                {entry.operatingExpenses !== undefined
                                  ? formatCurrency(entry.operatingExpenses, calc.currency)
                                  : "—"}
                              </td>
                              <td className="px-4 py-2 text-right text-gray-700">
                                {entry.mortgagePayments !== undefined
                                  ? formatCurrency(entry.mortgagePayments, calc.currency)
                                  : "—"}
                              </td>
                              <td className="px-4 py-2 text-right text-gray-700">
                                {entry.installments !== undefined
                                  ? formatCurrency(entry.installments, calc.currency)
                                  : "—"}
                              </td>
                              <td
                                className={`px-4 py-2 text-right font-medium ${
                                  entry.netCashFlow >= 0 ? "text-green-600" : "text-red-600"
                                }`}
                              >
                                {formatCashFlow(entry.netCashFlow, calc.currency)}
                              </td>
                              <td
                                className={`px-4 py-2 text-right ${
                                  entry.cumulativeCashFlow >= 0 ? "text-green-600" : "text-red-500"
                                }`}
                              >
                                {formatCashFlow(entry.cumulativeCashFlow, calc.currency)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
