interface PersonalFormProps {
  data: any;
  onChange: (updates: any) => void;
}

export function PersonalForm({ data, onChange }: PersonalFormProps) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Comparable Monthly Rent
        </label>
        <input
          type="number"
          value={data.comparableRent || ""}
          onChange={(e) => onChange({ comparableRent: e.target.value ? Number(e.target.value) : undefined })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="0"
          min="0"
        />
        <p className="text-xs text-gray-500 mt-1">
          What would you pay to rent a similar property?
        </p>
      </div>

      <div className="bg-blue-50 p-4 rounded-lg">
        <h4 className="font-medium text-blue-900 mb-2">Personal Use Benefits</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Calculate savings vs. renting over time</li>
          <li>• Track equity building through mortgage payments</li>
          <li>• Factor in property appreciation</li>
          <li>• Understand the cost of waiting to buy</li>
        </ul>
      </div>
    </div>
  );
}
