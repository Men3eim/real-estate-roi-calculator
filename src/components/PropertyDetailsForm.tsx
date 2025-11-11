interface PropertyDetailsFormProps {
  data: any;
  onChange: (updates: any) => void;
}

export function PropertyDetailsForm({ data, onChange }: PropertyDetailsFormProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Purchase Price *
          </label>
          <input
            type="number"
            value={data.purchasePrice || ""}
            onChange={(e) => onChange({ purchasePrice: Number(e.target.value) })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="0"
            min="0"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Currency
          </label>
          <select
            value={data.currency}
            onChange={(e) => onChange({ currency: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="EGP">EGP</option>
            <option value="USD">USD</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Down Payment *
        </label>
        <input
          type="number"
          value={data.downPayment || ""}
          onChange={(e) => onChange({ downPayment: Number(e.target.value) })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="0"
          min="0"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Property Type *
          </label>
          <select
            value={data.propertyType || "new_developer"}
            onChange={(e) => onChange({ propertyType: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="new_developer">New from Developer</option>
            <option value="resale">Resale Property</option>
          </select>
        </div>
        {data.propertyType === "resale" && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Original Purchase Date *
            </label>
            <input
              type="date"
              value={data.originalPurchaseDate || ""}
              onChange={(e) => onChange({ originalPurchaseDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              max={new Date().toISOString().split('T')[0]}
            />
            <p className="text-xs text-gray-500 mt-1">
              When was this property originally purchased? (For currency/gold analysis)
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Expected Annual Price Growth (%)
          </label>
          <input
            type="number"
            value={data.annualPriceGrowth || ""}
            onChange={(e) => onChange({ annualPriceGrowth: Number(e.target.value) })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="10"
            min="0"
            step="0.1"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            🏗️ Holding Period Until Delivery (Years)
          </label>
          <input
            type="number"
            value={data.holdingPeriod || ""}
            onChange={(e) => onChange({ holdingPeriod: Number(e.target.value) })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="3"
            min="0"
          />
          <p className="text-xs text-gray-500 mt-1">
            ⏳ Time until you receive the property (construction/delivery period)
            <br/>
            During this time: NO maintenance, NO services, ONLY installment payments
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Property Size (sqm) - Optional
          </label>
          <input
            type="number"
            value={data.propertySize || ""}
            onChange={(e) => onChange({ propertySize: e.target.value ? Number(e.target.value) : undefined })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="100"
            min="0"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Property Location - Optional
          </label>
          <input
            type="text"
            value={data.propertyLocation || ""}
            onChange={(e) => onChange({ propertyLocation: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="e.g., New Cairo, Zamalek"
          />
        </div>
      </div>

      {data.propertyType === "resale" && (
        <div className="bg-amber-50 p-4 rounded-lg">
          <h4 className="font-medium text-amber-900 mb-2">💱 Currency & Gold Analysis</h4>
          <ul className="text-sm text-amber-800 space-y-1">
            <li>• Track USD/EGP exchange rate changes since original purchase</li>
            <li>• Compare gold price movements over the same period</li>
            <li>• Apply historical trends to future ROI projections</li>
            <li>• Analyze real value preservation vs inflation</li>
          </ul>
        </div>
      )}
    </div>
  );
}
