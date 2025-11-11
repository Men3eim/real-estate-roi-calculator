interface LoanFormProps {
  data: any;
  onChange: (updates: any) => void;
}

export function LoanForm({ data, onChange }: LoanFormProps) {
  const loanAmount = data.loanAmount || (data.purchasePrice - data.downPayment);

  return (
    <div className="space-y-4">
      <div>
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={data.hasLoan}
            onChange={(e) => onChange({ hasLoan: e.target.checked })}
            className="mr-2"
          />
          <span className="text-sm font-medium text-gray-700">
            Using financing/mortgage
          </span>
        </label>
      </div>

      {data.hasLoan && (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Loan Amount
            </label>
            <input
              type="number"
              value={data.loanAmount || ""}
              onChange={(e) => onChange({ loanAmount: e.target.value ? Number(e.target.value) : undefined })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder={loanAmount.toString()}
              min="0"
            />
            <p className="text-xs text-gray-500 mt-1">
              Default: Purchase Price - Down Payment = {loanAmount.toLocaleString()} {data.currency}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Interest Rate (%)
              </label>
              <input
                type="number"
                value={data.interestRate || ""}
                onChange={(e) => onChange({ interestRate: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="8.5"
                min="0"
                step="0.1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Loan Duration (Years)
              </label>
              <input
                type="number"
                value={data.loanDuration || ""}
                onChange={(e) => onChange({ loanDuration: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="20"
                min="1"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
