interface InvestmentFormProps {
  data: any;
  onChange: (updates: any) => void;
}

export function InvestmentForm({ data, onChange }: InvestmentFormProps) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Expected Monthly Rent
        </label>
        <input
          type="number"
          value={data.monthlyRent || ""}
          onChange={(e) => onChange({ monthlyRent: e.target.value ? Number(e.target.value) : undefined })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="0"
          min="0"
        />
      </div>

      <div className="bg-green-50 p-4 rounded-lg border border-green-200">
        <label className="block text-sm font-medium text-green-900 mb-1">
          💰 Rental/Operating Period (Years)
        </label>
        <input
          type="number"
          value={data.rentalStartYear || ""}
          onChange={(e) => onChange({ rentalStartYear: Number(e.target.value) })}
          className="w-full px-3 py-2 border border-green-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
          placeholder="10"
          min="1"
        />
        <p className="text-xs text-green-700 mt-2">
          📊 <strong>How long will you operate the property AFTER receiving it?</strong>
          <br/>
          <strong>Timeline Example:</strong>
          <br/>
          • Years 1-3 (Holding): Waiting for delivery, paying ONLY installments
          <br/>
          • Years 4-13 (Rental): Property delivered, collecting rent + paying expenses
          <br/>
          • <strong>If holding = 3 years and rental = 10 years → Total = 13 years</strong>
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Occupancy Rate (%)
        </label>
        <input
          type="number"
          value={data.occupancyRate || ""}
          onChange={(e) => onChange({ occupancyRate: Number(e.target.value) })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="95"
          min="0"
          max="100"
        />
        <p className="text-xs text-gray-500 mt-1">
          Percentage of time the property is occupied (accounts for vacancy)
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Annual Service Charges
        </label>
        <input
          type="number"
          value={data.serviceCharges || ""}
          onChange={(e) => onChange({ serviceCharges: Number(e.target.value) })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="0"
          min="0"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Annual Maintenance Cost (% of Property Value)
        </label>
        <input
          type="number"
          value={data.maintenanceCost || ""}
          onChange={(e) => onChange({ maintenanceCost: Number(e.target.value) })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="2"
          min="0"
          step="0.1"
        />
        <p className="text-xs text-gray-500 mt-1">
          Typical range: 1-3% of property value per year
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Annual Property Tax
        </label>
        <input
          type="number"
          value={data.propertyTax || ""}
          onChange={(e) => onChange({ propertyTax: Number(e.target.value) })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="0"
          min="0"
        />
      </div>
    </div>
  );
}
