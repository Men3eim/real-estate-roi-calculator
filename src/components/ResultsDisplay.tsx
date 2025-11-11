import { useState } from "react";

interface ResultsDisplayProps {
  results: any;
  formData: any;
  onSaved: () => void;
}

export function ResultsDisplay({ results, formData, onSaved }: ResultsDisplayProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [isPrintView, setIsPrintView] = useState(false);

  // Calculate total period (holding period + rental/operating period)
  const totalPeriod = (formData.holdingPeriod || 0) + (formData.rentalStartYear || 0);

  const handlePrint = () => {
    // Create a print-optimized window instead of printing the entire page
    const printWindow = window.open('', '', 'width=800,height=600');
    if (!printWindow) {
      alert("Please allow pop-ups to export the report");
      return;
    }

    const title = formData.title || `${formData.calculationMode === "investment" ? "Investment Property" : "Personal Home"} Analysis`;
    
    let scheduleRows = '';
    if (results.installmentSchedule && results.installmentSchedule.length > 0) {
      // Limit to first 50 rows for reasonable PDF size
      const limitedSchedule = results.installmentSchedule.slice(0, 50);
      const hasMore = results.installmentSchedule.length > 50;
      
      scheduleRows = limitedSchedule.map((entry: any) => `
        <tr>
          <td style="border: 1px solid #ddd; padding: 6px; font-weight: bold;">${entry.year === 0 ? 'Year 0' : `Year ${entry.year}`}</td>
          <td style="border: 1px solid #ddd; padding: 6px; font-size: 10px;">${entry.label || (entry.year === 0 ? "Down payment" : "—")}</td>
          <td style="border: 1px solid #ddd; padding: 6px; text-align: right;">${entry.rentalIncome !== undefined ? formatCurrency(entry.rentalIncome) : '—'}</td>
          <td style="border: 1px solid #ddd; padding: 6px; text-align: right;">${entry.operatingExpenses !== undefined ? formatCurrency(entry.operatingExpenses) : '—'}</td>
          <td style="border: 1px solid #ddd; padding: 6px; text-align: right;">${entry.mortgagePayments !== undefined ? formatCurrency(entry.mortgagePayments) : '—'}</td>
          <td style="border: 1px solid #ddd; padding: 6px; text-align: right;">${entry.installments !== undefined ? formatCurrency(entry.installments) : '—'}</td>
          <td style="border: 1px solid #ddd; padding: 6px; text-align: right; font-weight: bold; color: ${entry.netCashFlow >= 0 ? 'green' : 'red'};">${formatCashFlow(entry.netCashFlow)}</td>
          <td style="border: 1px solid #ddd; padding: 6px; text-align: right; font-weight: bold; color: ${entry.cumulativeCashFlow >= 0 ? 'green' : 'red'};">${formatCashFlow(entry.cumulativeCashFlow)}</td>
        </tr>
      `).join('');
      
      if (hasMore) {
        scheduleRows += `
          <tr>
            <td colspan="8" style="border: 1px solid #ddd; padding: 8px; text-align: center; background: #fff3cd; color: #856404;">
              ⚠️ Showing first 50 years only. Full schedule available in the web version.
            </td>
          </tr>
        `;
      }
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${title}</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            margin: 15px; 
            font-size: 11px;
            max-width: 100%;
          }
          h1 { 
            color: #1e40af; 
            font-size: 18px;
            margin-bottom: 5px;
          }
          h2 { 
            color: #374151; 
            font-size: 14px;
            margin-top: 15px;
            margin-bottom: 8px;
            border-bottom: 2px solid #e5e7eb;
            padding-bottom: 4px;
          }
          .header { 
            margin-bottom: 15px; 
            border-bottom: 3px solid #1e40af;
            padding-bottom: 8px;
          }
          .info-grid { 
            display: grid; 
            grid-template-columns: repeat(4, 1fr); 
            gap: 8px; 
            margin-bottom: 12px;
          }
          .info-box { 
            background: #f9fafb; 
            padding: 8px; 
            border-radius: 4px;
            border: 1px solid #e5e7eb;
          }
          .info-label { 
            font-size: 9px; 
            color: #6b7280; 
            text-transform: uppercase;
            margin-bottom: 2px;
          }
          .info-value { 
            font-weight: bold; 
            color: #111827;
            font-size: 11px;
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 8px;
            font-size: 9px;
          }
          th { 
            background-color: #f3f4f6; 
            padding: 6px; 
            text-align: left; 
            border: 1px solid #ddd;
            font-size: 9px;
          }
          td { 
            padding: 4px; 
            border: 1px solid #ddd;
            font-size: 9px;
          }
          .metric-box {
            background: #f0f9ff;
            padding: 10px;
            border-radius: 4px;
            border: 1px solid #bfdbfe;
            margin-bottom: 8px;
          }
          .warning-box {
            background: #fef3c7;
            padding: 8px;
            border-radius: 4px;
            border: 1px solid #fbbf24;
            margin-top: 15px;
            font-size: 9px;
          }
          @media print {
            body { margin: 8mm; font-size: 10px; }
            .no-print { display: none; }
            h2 { page-break-after: avoid; }
            .info-grid { page-break-inside: avoid; }
            table { page-break-inside: auto; }
            tr { page-break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${title}</h1>
          <p style="color: #6b7280; margin: 3px 0; font-size: 10px;">Generated: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
        </div>

        <h2>📋 Executive Summary</h2>
        <div class="info-grid">
          <div class="metric-box">
            <div class="info-label">Total Investment</div>
            <div class="info-value" style="font-size: 14px;">${formatCurrency(results.totalInvestment || formData.downPayment)}</div>
          </div>
          <div class="metric-box">
            <div class="info-label">Projected ROI</div>
            <div class="info-value" style="font-size: 14px; color: #059669;">${results.roiPercentage ? formatPercentage(results.roiPercentage) : "N/A"}</div>
          </div>
          <div class="metric-box">
            <div class="info-label">Analysis Period</div>
            <div class="info-value" style="font-size: 14px;">${totalPeriod} years</div>
          </div>
          <div class="metric-box">
            <div class="info-label">Total Net Profit</div>
            <div class="info-value" style="font-size: 14px; color: #059669;">${results.totalNetProfit ? formatCurrency(results.totalNetProfit) : "N/A"}</div>
          </div>
        </div>

        <h2>🏢 Property Details</h2>
        <div class="info-grid">
          <div class="info-box">
            <div class="info-label">Purchase Price</div>
            <div class="info-value">${formatCurrency(formData.purchasePrice)}</div>
          </div>
          <div class="info-box">
            <div class="info-label">Down Payment</div>
            <div class="info-value">${formatCurrency(formData.downPayment)}</div>
          </div>
          ${formData.propertySize ? `
          <div class="info-box">
            <div class="info-label">Size</div>
            <div class="info-value">${formData.propertySize} sqm</div>
          </div>` : ''}
          ${formData.propertyLocation ? `
          <div class="info-box">
            <div class="info-label">Location</div>
            <div class="info-value">${formData.propertyLocation}</div>
          </div>` : ''}
        </div>

        ${formData.hasLoan ? `
        <h2>🏦 Financing</h2>
        <div class="info-grid">
          <div class="info-box">
            <div class="info-label">Loan Amount</div>
            <div class="info-value">${formatCurrency(formData.loanAmount || (formData.purchasePrice - formData.downPayment))}</div>
          </div>
          ${formData.interestRate ? `
          <div class="info-box">
            <div class="info-label">Interest Rate</div>
            <div class="info-value">${formData.interestRate}%</div>
          </div>` : ''}
          ${formData.loanDuration ? `
          <div class="info-box">
            <div class="info-label">Duration</div>
            <div class="info-value">${formData.loanDuration} years</div>
          </div>` : ''}
          ${results.monthlyMortgagePayment ? `
          <div class="info-box">
            <div class="info-label">Monthly Payment</div>
            <div class="info-value">${formatCurrency(results.monthlyMortgagePayment)}</div>
          </div>` : ''}
        </div>` : ''}

        <h2>📈 Key Performance Metrics</h2>
        <div class="info-grid">
          ${formData.calculationMode === 'investment' ? `
            ${results.annualCashFlow !== undefined ? `
            <div class="info-box" style="background: #dbeafe;">
              <div class="info-label">Annual Cash Flow</div>
              <div class="info-value">${formatCurrency(results.annualCashFlow)}</div>
            </div>` : ''}
            ${results.cashOnCashReturn !== undefined ? `
            <div class="info-box" style="background: #dbeafe;">
              <div class="info-label">Cash-on-Cash Return</div>
              <div class="info-value">${formatPercentage(results.cashOnCashReturn)}</div>
            </div>` : ''}
            ${results.capitalGain !== undefined ? `
            <div class="info-box" style="background: #dcfce7;">
              <div class="info-label">Capital Gain</div>
              <div class="info-value">${formatCurrency(results.capitalGain)}</div>
            </div>` : ''}
            ${results.paybackPeriod !== undefined ? `
            <div class="info-box" style="background: #fef3c7;">
              <div class="info-label">Payback Period</div>
              <div class="info-value">${formatYears(results.paybackPeriod)}</div>
            </div>` : ''}
          ` : `
            ${results.totalSavingsVsRenting !== undefined ? `
            <div class="info-box" style="background: #dcfce7;">
              <div class="info-label">Savings vs Renting</div>
              <div class="info-value">${formatCurrency(results.totalSavingsVsRenting)}</div>
            </div>` : ''}
            ${results.equityBuilt !== undefined ? `
            <div class="info-box" style="background: #dbeafe;">
              <div class="info-label">Equity Built</div>
              <div class="info-value">${formatCurrency(results.equityBuilt)}</div>
            </div>` : ''}
          `}
        </div>

        ${formData.includeGoldComparison && results.goldComparison ? `
        <h2>🥇 Gold Comparison</h2>
        <div class="info-grid">
          <div class="info-box" style="background: #fef3c7;">
            <div class="info-label">Gold ROI</div>
            <div class="info-value">${formatPercentage(results.goldComparison.goldROI)}</div>
          </div>
          <div class="info-box" style="background: #fef3c7;">
            <div class="info-label">Gold Return</div>
            <div class="info-value">$${results.goldComparison.goldTotalReturn.toLocaleString()}</div>
          </div>
          <div class="info-box" style="background: #fef3c7;">
            <div class="info-label">Weight</div>
            <div class="info-value">${results.goldComparison.goldWeight?.toFixed(2)} oz</div>
          </div>
        </div>` : ''}

        ${scheduleRows ? `
        <h2>💵 Cash Flow Schedule ${results.installmentSchedule.length > 50 ? '(First 50 Years)' : ''}</h2>
        <table>
          <thead>
            <tr>
              <th style="width: 8%;">Year</th>
              <th style="width: 15%;">Label</th>
              <th style="text-align: right; width: 11%;">Income</th>
              <th style="text-align: right; width: 11%;">Operating</th>
              <th style="text-align: right; width: 11%;">Mortgage</th>
              <th style="text-align: right; width: 12%;">Installments</th>
              <th style="text-align: right; width: 13%;">Net Cash</th>
              <th style="text-align: right; width: 13%;">Cumulative</th>
            </tr>
          </thead>
          <tbody>
            ${scheduleRows}
          </tbody>
        </table>` : ''}

        ${formData.notes ? `
        <div style="margin-top: 15px; background: #f0f9ff; padding: 8px; border-radius: 4px; border: 1px solid #bfdbfe;">
          <strong style="font-size: 10px;">Notes:</strong>
          <p style="margin: 4px 0 0 0; font-size: 10px;">${formData.notes}</p>
        </div>` : ''}

        <div class="no-print" style="margin-top: 20px; text-align: center;">
          <button onclick="window.print()" style="background: #2563eb; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; font-size: 12px; margin-right: 10px;">
            Print / Save as PDF
          </button>
          <button onclick="window.close()" style="background: #6b7280; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; font-size: 12px;">
            Close
          </button>
        </div>

        <div style="margin-top: 20px; padding-top: 10px; border-top: 1px solid #ddd; text-align: center; font-size: 8px; color: #6b7280;">
          <p>Real Estate ROI Calculator | Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</p>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const formatCurrency = (amount: number, currency?: string) => {
    const curr = currency || formData.currency || "USD";
    return `${amount.toLocaleString()} ${curr}`;
  };

  const formatCashFlow = (amount: number, currency?: string) => {
    const formatted = formatCurrency(Math.abs(amount), currency);
    return amount < 0 ? `- ${formatted}` : formatted;
  };

  const formatPercentage = (percentage: number) => {
    return `${percentage.toFixed(2)}%`;
  };

  const formatYears = (years: number) => {
    return `${years.toFixed(1)} years`;
  };

  return (
    <>
      {/* Print Styles */}
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 15mm 15mm 20mm 15mm;
          }
          
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          
          /* Hide scrollbars */
          ::-webkit-scrollbar { display: none; }
          
          /* Page breaks */
          .page-break-before { page-break-before: always; }
          .page-break-after { page-break-after: always; }
          .page-break-avoid { page-break-inside: avoid; }
          
          /* Typography */
          h1, h2, h3, h4 { 
            page-break-after: avoid;
            font-weight: bold;
          }
          
          /* Tables */
          table { 
            page-break-inside: auto;
            border-collapse: collapse;
          }
          tr { page-break-inside: avoid; }
          
          /* Ensure backgrounds print */
          .print-bg { 
            background: #f3f4f6 !important;
            -webkit-print-color-adjust: exact;
          }
          
          /* Footer on every page */
          @page {
            @bottom-center {
              content: "Page " counter(page) " of " counter(pages);
            }
          }
        }
      `}</style>

      <div className="bg-white rounded-lg shadow-sm border p-6 print:shadow-none print:border-0 print:p-0">
        {/* Print Cover Page */}
        <div className="hidden print:block page-break-after">
          <div className="text-center pt-32">
            <div className="mb-12">
              <div className="inline-block px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg mb-6">
                <h1 className="text-4xl font-bold">Real Estate Investment Analysis</h1>
              </div>
            </div>
            
            <div className="mb-12 space-y-4">
              <h2 className="text-3xl font-bold text-gray-900">
                {formData.title || `${formData.calculationMode === "investment" ? "Investment Property" : "Personal Home"} Analysis`}
              </h2>
              {formData.propertyLocation && (
                <p className="text-xl text-gray-600">📍 {formData.propertyLocation}</p>
              )}
            </div>
            
            <div className="grid grid-cols-3 gap-8 max-w-4xl mx-auto mb-16">
              <div className="bg-blue-50 p-6 rounded-lg">
                <p className="text-sm text-blue-600 font-medium mb-2">Property Value</p>
                <p className="text-2xl font-bold text-blue-900">{formatCurrency(formData.purchasePrice)}</p>
              </div>
              <div className="bg-green-50 p-6 rounded-lg">
                <p className="text-sm text-green-600 font-medium mb-2">Projected ROI</p>
                <p className="text-2xl font-bold text-green-900">
                  {results.roiPercentage ? formatPercentage(results.roiPercentage) : "N/A"}
                </p>
              </div>
              <div className="bg-purple-50 p-6 rounded-lg">
                <p className="text-sm text-purple-600 font-medium mb-2">Analysis Period</p>
                <p className="text-2xl font-bold text-purple-900">{totalPeriod} Years</p>
              </div>
            </div>
            
            <div className="border-t-2 border-gray-200 pt-8 mt-16">
              <p className="text-sm text-gray-600 mb-2">Report Generated On</p>
              <p className="text-lg font-semibold text-gray-900">
                {new Date().toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </p>
              <p className="text-sm text-gray-500 mt-1">{new Date().toLocaleTimeString()}</p>
            </div>
            
            <div className="mt-24 text-xs text-gray-500">
              <p>This is a confidential financial analysis document</p>
              <p className="mt-1">Prepared for investment decision-making purposes</p>
            </div>
          </div>
        </div>

        {/* Report Header */}
        <div className="mb-8 pb-6 border-b-2 border-gray-200 print:mb-6 print:pb-4 print:hidden">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Real Estate Investment Analysis Report
        </h1>
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-xl text-gray-700">
              {formData.title || `${formData.calculationMode === "investment" ? "Investment Property" : "Personal Home"} Analysis`}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}
            </p>
          </div>
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium print:hidden"
          >
            {showDetails ? "Hide Details" : "Show Full Report"}
          </button>
        </div>
      </div>

      {/* Print Page Header (appears on every page) */}
      <div className="hidden print:block print:mb-8">
        <div className="flex justify-between items-center border-b-2 border-gray-300 pb-3 mb-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Real Estate Investment Analysis</h2>
            <p className="text-sm text-gray-600">
              {formData.title || `${formData.calculationMode === "investment" ? "Investment" : "Personal"} Property Report`}
            </p>
          </div>
          <div className="text-right text-sm text-gray-600">
            <p>{new Date().toLocaleDateString()}</p>
            <p className="font-semibold text-gray-900">{formatCurrency(formData.purchasePrice)}</p>
          </div>
        </div>
      </div>

      {/* Executive Summary */}
      <div className="mb-6 page-break-avoid">
        <h3 className="text-lg font-bold text-gray-900 mb-3 border-b pb-2 print:text-xl">📋 Executive Summary</h3>
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg print:bg-blue-50">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Investment</p>
              <p className="text-2xl font-bold text-blue-900">
                {formatCurrency(results.totalInvestment || formData.downPayment)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Projected ROI</p>
              <p className="text-2xl font-bold text-green-900">
                {results.roiPercentage ? formatPercentage(results.roiPercentage) : "N/A"}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Analysis Period</p>
              <p className="text-2xl font-bold text-purple-900">
                {totalPeriod} years
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Property Details Section */}
      <div className="mb-6 page-break-avoid">
        <h3 className="text-lg font-bold text-gray-900 mb-3 border-b pb-2 print:text-xl">🏢 Property Information</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-50 p-3 rounded">
            <p className="text-xs text-gray-600 mb-1">Purchase Price</p>
            <p className="font-semibold text-gray-900">{formatCurrency(formData.purchasePrice)}</p>
          </div>
          <div className="bg-gray-50 p-3 rounded">
            <p className="text-xs text-gray-600 mb-1">Down Payment</p>
            <p className="font-semibold text-gray-900">{formatCurrency(formData.downPayment)}</p>
          </div>
          {formData.propertySize && (
            <div className="bg-gray-50 p-3 rounded">
              <p className="text-xs text-gray-600 mb-1">Property Size</p>
              <p className="font-semibold text-gray-900">{formData.propertySize} sqm</p>
            </div>
          )}
          {formData.propertyLocation && (
            <div className="bg-gray-50 p-3 rounded">
              <p className="text-xs text-gray-600 mb-1">Location</p>
              <p className="font-semibold text-gray-900">{formData.propertyLocation}</p>
            </div>
          )}
          <div className="bg-gray-50 p-3 rounded">
            <p className="text-xs text-gray-600 mb-1">Property Type</p>
            <p className="font-semibold text-gray-900 capitalize">
              {formData.propertyType === "new_developer" ? "New from Developer" : "Resale"}
            </p>
          </div>
          <div className="bg-gray-50 p-3 rounded">
            <p className="text-xs text-gray-600 mb-1">Analysis Type</p>
            <p className="font-semibold text-gray-900 capitalize">{formData.calculationMode}</p>
          </div>
        </div>
        {formData.notes && (
          <div className="mt-3 p-3 bg-blue-50 rounded border border-blue-200">
            <p className="text-xs text-blue-700 font-medium mb-1">Notes:</p>
            <p className="text-sm text-blue-900">{formData.notes}</p>
          </div>
        )}
      </div>

      {/* Investment Assumptions */}
      {formData.calculationMode === "investment" && (
        <div className="mb-6 page-break-avoid">
          <h3 className="text-lg font-bold text-gray-900 mb-3 border-b pb-2 print:text-xl">💼 Investment Assumptions</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {formData.monthlyRent && (
              <div className="bg-gray-50 p-3 rounded">
                <p className="text-xs text-gray-600 mb-1">Monthly Rent</p>
                <p className="font-semibold text-gray-900">{formatCurrency(formData.monthlyRent)}</p>
              </div>
            )}
            <div className="bg-gray-50 p-3 rounded">
              <p className="text-xs text-gray-600 mb-1">Occupancy Rate</p>
              <p className="font-semibold text-gray-900">{formData.occupancyRate}%</p>
            </div>
            <div className="bg-gray-50 p-3 rounded">
              <p className="text-xs text-gray-600 mb-1">Annual Growth</p>
              <p className="font-semibold text-gray-900">{formData.annualPriceGrowth}%</p>
            </div>
          </div>
        </div>
      )}

      {/* Financing Details */}
      {formData.hasLoan && (
        <div className="mb-6 page-break-avoid">
          <h3 className="text-lg font-bold text-gray-900 mb-3 border-b pb-2 print:text-xl">🏦 Financing Structure</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gray-50 p-3 rounded">
              <p className="text-xs text-gray-600 mb-1">Loan Amount</p>
              <p className="font-semibold text-gray-900">
                {formatCurrency(formData.loanAmount || (formData.purchasePrice - formData.downPayment))}
              </p>
            </div>
            {formData.interestRate && (
              <div className="bg-gray-50 p-3 rounded">
                <p className="text-xs text-gray-600 mb-1">Interest Rate</p>
                <p className="font-semibold text-gray-900">{formData.interestRate}%</p>
              </div>
            )}
            {formData.loanDuration && (
              <div className="bg-gray-50 p-3 rounded">
                <p className="text-xs text-gray-600 mb-1">Loan Duration</p>
                <p className="font-semibold text-gray-900">{formData.loanDuration} years</p>
              </div>
            )}
            {results.monthlyMortgagePayment && (
              <div className="bg-gray-50 p-3 rounded">
                <p className="text-xs text-gray-600 mb-1">Monthly Payment</p>
                <p className="font-semibold text-gray-900">{formatCurrency(results.monthlyMortgagePayment)}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Key Performance Metrics */}
      <div className="mb-6 page-break-before">
        <h3 className="text-lg font-bold text-gray-900 mb-3 border-b pb-2 print:text-xl">📈 Key Performance Metrics</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 print:grid-cols-2">
        {formData.calculationMode === "investment" ? (
          <>
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-green-800 mb-1">Total ROI</h3>
              <p className="text-2xl font-bold text-green-900">
                {results.roiPercentage ? formatPercentage(results.roiPercentage) : "N/A"}
              </p>
              <p className="text-xs text-green-700">Over {totalPeriod} years</p>
            </div>
            
            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-blue-800 mb-1">Annual Cash Flow</h3>
              <p className="text-2xl font-bold text-blue-900">
                {results.annualCashFlow ? formatCurrency(results.annualCashFlow) : "N/A"}
              </p>
              <p className="text-xs text-blue-700">Net income after expenses</p>
            </div>

            <div className="bg-purple-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-purple-800 mb-1">Cash-on-Cash Return</h3>
              <p className="text-2xl font-bold text-purple-900">
                {results.cashOnCashReturn ? formatPercentage(results.cashOnCashReturn) : "N/A"}
              </p>
              <p className="text-xs text-purple-700">Annual return on cash invested</p>
            </div>

            <div className="bg-orange-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-orange-800 mb-1">Capital Appreciation</h3>
              <p className="text-2xl font-bold text-orange-900">
                {results.capitalGain ? formatCurrency(results.capitalGain) : "N/A"}
              </p>
              <p className="text-xs text-orange-700">Property value increase</p>
            </div>

            {results.totalInvestment !== undefined && (
              <div className="bg-slate-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-slate-800 mb-1">Total Cash Invested</h3>
                <p className="text-2xl font-bold text-slate-900">
                  {formatCurrency(results.totalInvestment)}
                </p>
                <p className="text-xs text-slate-700">
                  Down payment + installments over {totalPeriod} years
                </p>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-green-800 mb-1">Total Savings vs Renting</h3>
              <p className="text-2xl font-bold text-green-900">
                {results.totalSavingsVsRenting ? formatCurrency(results.totalSavingsVsRenting) : "N/A"}
              </p>
              <p className="text-xs text-green-700">Over {totalPeriod} years</p>
            </div>

            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-blue-800 mb-1">Equity Built</h3>
              <p className="text-2xl font-bold text-blue-900">
                {results.equityBuilt ? formatCurrency(results.equityBuilt) : "N/A"}
              </p>
              <p className="text-xs text-blue-700">Through mortgage payments</p>
            </div>

            <div className="bg-purple-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-purple-800 mb-1">Monthly Mortgage</h3>
              <p className="text-2xl font-bold text-purple-900">
                {results.monthlyMortgagePayment ? formatCurrency(results.monthlyMortgagePayment) : "N/A"}
              </p>
              <p className="text-xs text-purple-700">Principal + Interest</p>
            </div>

            <div className="bg-orange-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-orange-800 mb-1">Capital Appreciation</h3>
              <p className="text-2xl font-bold text-orange-900">
                {results.capitalGain ? formatCurrency(results.capitalGain) : "N/A"}
              </p>
              <p className="text-xs text-orange-700">Property value increase</p>
            </div>
          </>
        )}
      </div>

      {/* Gold Comparison Section */}
      {formData.includeGoldComparison && results.goldComparison && (
        <div className="mb-6 p-4 bg-yellow-50 rounded-lg border page-break-avoid print:bg-yellow-50">
          <h4 className="font-medium text-yellow-900 mb-3">🥇 Gold Investment Comparison</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-sm text-yellow-700">Gold ROI</p>
              <p className="text-xl font-bold text-yellow-900">
                {formatPercentage(results.goldComparison.goldROI)}
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-yellow-700">Gold Annual Return</p>
              <p className="text-xl font-bold text-yellow-900">
                {formatPercentage(results.goldComparison.goldAnnualizedReturn)}
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-yellow-700">Gold Total Profit</p>
              <p className="text-xl font-bold text-yellow-900">
                {formatCurrency(results.goldComparison.goldTotalReturn, "USD")}
              </p>
            </div>
          </div>
          <div className="mt-3 text-center">
            <p className="text-sm text-yellow-800">
              <strong>Comparison:</strong> Real Estate ROI: {results.roiPercentage ? formatPercentage(results.roiPercentage) : "N/A"} 
              {" vs "} Gold ROI: {formatPercentage(results.goldComparison.goldROI)}
            </p>
          </div>
        </div>
      )}

      {/* Rates Used Section */}
      {(results.usdRateSource || results.goldPriceSource) && (
        <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200 page-break-avoid print:bg-blue-50">
          <h4 className="font-semibold text-blue-900 mb-3 flex items-center">
            📊 Market Rates Used in Calculation
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* USD Rate */}
            {results.usdRateSource && (
              <div className="bg-white p-3 rounded-lg shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">USD/EGP Exchange Rate</span>
                  <span className={`text-xs px-2 py-1 rounded ${
                    results.usdRateSource === "manual" 
                      ? "bg-purple-100 text-purple-700" 
                      : "bg-green-100 text-green-700"
                  }`}>
                    {results.usdRateSource === "manual" ? "Manual" : "API"}
                  </span>
                </div>
                <div className="text-lg font-bold text-gray-900">
                  {results.usdRateNow?.toFixed(2)} EGP
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  As of: {results.usdRateAsOf || "N/A"}
                </div>
                {results.usdRateChange !== undefined && formData.propertyType === "resale" && (
                  <div className="text-xs text-gray-600 mt-2">
                    Change: {formatPercentage(results.usdRateChange)}
                  </div>
                )}
              </div>
            )}

            {/* Gold Price */}
            {results.goldPriceSource && (
              <div className="bg-white p-3 rounded-lg shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Gold Price per Ounce</span>
                  <span className={`text-xs px-2 py-1 rounded ${
                    results.goldPriceSource === "manual" 
                      ? "bg-purple-100 text-purple-700" 
                      : "bg-green-100 text-green-700"
                  }`}>
                    {results.goldPriceSource === "manual" ? "Manual" : "API"}
                  </span>
                </div>
                <div className="text-lg font-bold text-gray-900">
                  ${results.goldPriceNow?.toFixed(2)}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  As of: {results.goldPriceAsOf || "N/A"}
                </div>
                {results.goldPriceChange !== undefined && formData.propertyType === "resale" && (
                  <div className="text-xs text-gray-600 mt-2">
                    Change: {formatPercentage(results.goldPriceChange)}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Currency & Gold Analysis */}
      {formData.propertyType === "resale" && (results.usdRateChange || results.goldPriceChange) && (
        <div className="mb-4 p-3 bg-amber-50 rounded border">
          <h4 className="font-medium text-amber-900 mb-2">💱 Currency & Gold Trend Analysis</h4>
          <div className="text-sm space-y-1">
            {results.usdRateChange && <div>USD/EGP Change: {formatPercentage(results.usdRateChange)}</div>}
            {results.goldPriceChange && <div>Gold Price Change: {formatPercentage(results.goldPriceChange)}</div>}
            {results.realValuePreservation && <div>Real Value Preservation: {formatPercentage(results.realValuePreservation)}</div>}
          </div>
        </div>
      )}

      {/* Detailed Breakdown */}
      {showDetails && (
        <div className="border-t-2 pt-6 mt-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">📑 Detailed Financial Analysis</h3>
          
          {/* Operating Income Breakdown */}
          {formData.calculationMode === "investment" && (
            <div className="mb-6 page-break-avoid">
              <h4 className="text-lg font-semibold text-gray-900 mb-3 border-b pb-2 print:text-xl">💰 Operating Income Analysis</h4>
              <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-gray-700 font-medium">Gross Annual Rental Income:</span>
                  <span className="font-semibold text-gray-900">
                    {results.grossAnnualRental ? formatCurrency(results.grossAnnualRental) : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-gray-700">Less: Vacancy Loss ({100 - (formData.occupancyRate || 0)}%):</span>
                  <span className="font-medium text-red-600">
                    {results.grossAnnualRental 
                      ? `- ${formatCurrency(results.grossAnnualRental * (1 - (formData.occupancyRate || 100) / 100))}`
                      : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-gray-700 font-medium">Effective Rental Income:</span>
                  <span className="font-semibold text-green-600">
                    {results.effectiveRentalIncome ? formatCurrency(results.effectiveRentalIncome) : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-gray-700">Less: Operating Expenses:</span>
                  <span className="font-medium text-red-600">
                    - {formatCurrency((formData.serviceCharges || 0) + (formData.purchasePrice * (formData.maintenanceCost || 0) / 100) + (formData.propertyTax || 0))}
                  </span>
                </div>
                <div className="flex justify-between pt-2 bg-white p-3 rounded">
                  <span className="text-gray-900 font-bold">Net Operating Income (NOI):</span>
                  <span className="font-bold text-blue-600 text-lg">
                    {results.netOperatingIncome ? formatCurrency(results.netOperatingIncome) : "N/A"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Return Metrics */}
          {formData.calculationMode === "investment" && (
            <div className="mb-6 page-break-avoid">
              <h4 className="text-lg font-semibold text-gray-900 mb-3 border-b pb-2 print:text-xl">📊 Return Metrics</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-green-50 p-4 rounded-lg">
                  <p className="text-sm text-green-700 mb-1">Total Net Profit (after {totalPeriod} years)</p>
                  <p className="text-xl font-bold text-green-900">
                    {results.totalNetProfit ? formatCurrency(results.totalNetProfit) : "N/A"}
                  </p>
                </div>
                {results.paybackPeriod && (
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <p className="text-sm text-blue-700 mb-1">Payback Period</p>
                    <p className="text-xl font-bold text-blue-900">{formatYears(results.paybackPeriod)}</p>
                  </div>
                )}
                {results.inflationAdjustedROI !== undefined && (
                  <div className="bg-purple-50 p-4 rounded-lg">
                    <p className="text-sm text-purple-700 mb-1">Inflation-Adjusted ROI</p>
                    <p className="text-xl font-bold text-purple-900">
                      {formatPercentage(results.inflationAdjustedROI)}
                    </p>
                  </div>
                )}
                {results.realValuePreservation !== undefined && (
                  <div className="bg-amber-50 p-4 rounded-lg">
                    <p className="text-sm text-amber-700 mb-1">Real Value Preservation</p>
                    <p className="text-xl font-bold text-amber-900">
                      {formatPercentage(results.realValuePreservation)}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Gold Comparison Details */}
          {formData.includeGoldComparison && results.goldComparison && (
            <div className="mt-6 p-4 bg-yellow-50 rounded-lg page-break-avoid print:bg-yellow-50">
              <h4 className="font-medium text-yellow-900 mb-3 print:text-lg">Gold Investment Details</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-yellow-700">Gold Weight:</span>
                  <span className="font-medium">{results.goldComparison.goldWeight.toFixed(2)} ounces</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-yellow-700">Initial Investment:</span>
                  <span className="font-medium">{formatCurrency(results.goldComparison.goldInvestmentValue, "USD")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-yellow-700">Future Value:</span>
                  <span className="font-medium">{formatCurrency(results.goldComparison.goldFutureValue, "USD")}</span>
                </div>
              </div>
            </div>
          )}

          {/* Projected Cash Flow Schedule */}
          {results.installmentSchedule && results.installmentSchedule.length > 0 && (
            <div className="mt-6 page-break-before">
              <h4 className="text-lg font-semibold text-gray-900 mb-3 border-b pb-2 print:text-xl">
                💵 Projected Cash Flow Schedule ({results.installmentSchedule.length - 1} Years Analysis)
              </h4>
              <p className="text-sm text-gray-600 mb-3 print:mb-2">
                Year-by-year breakdown of cash flows, investments, and cumulative returns over {totalPeriod} years
              </p>
              <div className="overflow-x-auto rounded-lg border-2 border-gray-200 shadow-sm print:shadow-none print:border print:border-gray-300">
                <table className="min-w-full divide-y divide-gray-200 text-sm print:text-xs">
                  <thead className="bg-gradient-to-r from-gray-100 to-gray-50 print:bg-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left font-bold text-gray-700 print:px-2 print:py-2">Year</th>
                      <th className="px-4 py-3 text-left font-bold text-gray-700 print:px-2 print:py-2">Details</th>
                      <th className="px-4 py-3 text-right font-bold text-gray-700 print:px-2 print:py-2">Income</th>
                      <th className="px-4 py-3 text-right font-bold text-gray-700 print:px-2 print:py-2">Operating</th>
                      <th className="px-4 py-3 text-right font-bold text-gray-700 print:px-2 print:py-2">Mortgage</th>
                      <th className="px-4 py-3 text-right font-bold text-gray-700 print:px-2 print:py-2">Installments</th>
                      <th className="px-4 py-3 text-right font-bold text-gray-700 bg-blue-50 print:px-2 print:py-2 print:bg-blue-100">Net Cash</th>
                      <th className="px-4 py-3 text-right font-bold text-gray-700 bg-green-50 print:px-2 print:py-2 print:bg-green-100">Cumulative</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {results.installmentSchedule.map((entry: any, index: number) => (
                      <tr key={entry.year} className={`page-break-avoid ${index % 2 === 0 ? "bg-gray-50 print:bg-gray-100" : "bg-white"}`}>
                        <td className="px-4 py-3 text-gray-900 font-bold print:px-2 print:py-1">
                          {entry.year === 0 ? "Year 0" : `Year ${entry.year}`}
                        </td>
                        <td className="px-4 py-3 text-gray-600 text-xs print:px-2 print:py-1 print:text-[10px]">
                          {entry.label || (entry.year === 0 ? "Down payment" : "Operating period")}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-700 font-medium print:px-2 print:py-1">
                          {entry.rentalIncome !== undefined ? formatCurrency(entry.rentalIncome) : "—"}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-700 print:px-2 print:py-1">
                          {entry.operatingExpenses !== undefined ? `(${formatCurrency(entry.operatingExpenses)})` : "—"}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-700 print:px-2 print:py-1">
                          {entry.mortgagePayments !== undefined ? `(${formatCurrency(entry.mortgagePayments)})` : "—"}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-700 print:px-2 print:py-1">
                          {entry.installments !== undefined ? `(${formatCurrency(entry.installments)})` : "—"}
                        </td>
                        <td className={`px-4 py-3 text-right font-bold text-base print:px-2 print:py-1 print:text-sm ${entry.netCashFlow >= 0 ? "text-green-700 bg-green-50 print:bg-green-100" : "text-red-700 bg-red-50 print:bg-red-100"}`}>
                          {formatCashFlow(entry.netCashFlow)}
                        </td>
                        <td className={`px-4 py-3 text-right font-bold print:px-2 print:py-1 print:text-sm ${entry.cumulativeCashFlow >= 0 ? "text-green-700 bg-green-50 print:bg-green-100" : "text-red-600 bg-red-50 print:bg-red-100"}`}>
                          {formatCashFlow(entry.cumulativeCashFlow)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-100 border-t-2 border-gray-300 print:bg-gray-200">
                    <tr className="page-break-avoid">
                      <td colSpan={6} className="px-4 py-3 text-right font-bold text-gray-900 print:px-2 print:py-2">
                        Total Cumulative Cash Flow:
                      </td>
                      <td colSpan={2} className={`px-4 py-3 text-right font-bold text-lg print:px-2 print:py-2 print:text-base ${
                        results.totalCashFlow >= 0 ? "text-green-700" : "text-red-700"
                      }`}>
                        {formatCashFlow(results.totalCashFlow)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <div className="mt-3 p-3 bg-blue-50 rounded border border-blue-200">
                <p className="text-xs text-blue-800">
                  <strong>Note:</strong> Parentheses ( ) indicate outgoing payments/expenses. 
                  Cumulative cash flow shows your net position at the end of each year.
                  {results.installmentSchedule.length > 6 && (
                    <span className="block mt-1 font-semibold">
                      📊 Scroll down to see all {results.installmentSchedule.length - 1} years of projections.
                    </span>
                  )}
                </p>
              </div>
            </div>
          )}

        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-8 pt-6 border-t-2 border-gray-200 print:hidden">
        <div className="flex flex-col md:flex-row gap-3">
          <button
            onClick={onSaved}
            className="flex-1 bg-gradient-to-r from-green-600 to-green-700 text-white py-3 px-6 rounded-lg font-semibold hover:from-green-700 hover:to-green-800 transition-all shadow-md hover:shadow-lg flex items-center justify-center"
          >
            <span className="mr-2">💾</span> Save Calculation
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 px-6 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all shadow-md hover:shadow-lg flex items-center justify-center"
          >
            <span className="mr-2">📄</span> Export Professional PDF
          </button>
        </div>
        <p className="text-xs text-gray-500 text-center mt-3">
          💡 Tip: Use your browser's print function (Ctrl+P / Cmd+P) to save this report as a PDF
        </p>
      </div>

      {/* Print-only Footer */}
      <div className="hidden print:block mt-12 pt-6 border-t-2 border-gray-400">
        <div className="grid grid-cols-3 gap-4 text-xs text-gray-700 mb-4">
          <div>
            <p className="font-bold text-gray-900 mb-1">Report Information</p>
            <p>Generated: {new Date().toLocaleDateString()}</p>
            <p>Time: {new Date().toLocaleTimeString()}</p>
          </div>
          <div className="text-center">
            <p className="font-bold text-gray-900 mb-1">Real Estate ROI Calculator</p>
            <p>Professional Investment Analysis Tool</p>
            <p className="text-[10px] mt-1 text-gray-500">v1.0 - Confidential Document</p>
          </div>
          <div className="text-right">
            <p className="font-bold text-gray-900 mb-1">Property Details</p>
            <p>{formData.propertyLocation || "N/A"}</p>
            <p>{formatCurrency(formData.purchasePrice)}</p>
          </div>
        </div>
        <div className="text-center text-[10px] text-gray-500 pt-3 border-t border-gray-200">
          <p>This is a computer-generated financial analysis. All figures are projections based on provided inputs.</p>
          <p className="mt-1">© {new Date().getFullYear()} Real Estate ROI Calculator. All Rights Reserved.</p>
        </div>
      </div>
    </div>
    </>
  );
}
