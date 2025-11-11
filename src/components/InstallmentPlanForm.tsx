interface InstallmentPlanFormProps {
  data: any;
  onChange: (updates: any) => void;
}

interface InstallmentEntry {
  year?: number;
  amount?: number;
  label?: string;
}

export function InstallmentPlanForm({ data, onChange }: InstallmentPlanFormProps) {
  const plan: InstallmentEntry[] = Array.isArray(data.installmentPlan) ? data.installmentPlan : [];

  const updateEntry = (index: number, updates: Partial<InstallmentEntry>) => {
    const next = [...plan];
    next[index] = { ...next[index], ...updates };
    onChange({
      installmentPlan: next.map((entry) => ({
        ...entry,
        year: entry.year !== undefined ? Number(entry.year) : undefined,
        amount: entry.amount !== undefined ? Number(entry.amount) : undefined,
      })),
    });
  };

  const addEntry = () => {
    const lastYear = plan.length > 0 ? plan[plan.length - 1]?.year ?? plan.length : plan.length;
    onChange({
      installmentPlan: [
        ...plan,
        {
          year: (lastYear || 0) + 1,
          amount: 0,
          label: "",
        },
      ],
    });
  };

  const removeEntry = (index: number) => {
    const next = plan.filter((_, i) => i !== index);
    onChange({ installmentPlan: next });
  };

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-blue-900 mb-1">Why add an installment plan?</h3>
        <p className="text-xs text-blue-700">
          Include scheduled payments that occur after the initial down payment. We&apos;ll add them to your
          investment cost and cash flow analysis for each year.
        </p>
      </div>

      <div className="space-y-3">
        {plan.length === 0 && (
          <p className="text-sm text-gray-500">
            No installments added yet. Use &quot;Add installment&quot; to include future payments or balloon payments.
          </p>
        )}

        {plan.map((entry, index) => (
          <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-3">
            <div className="flex justify-between items-center">
              <h4 className="font-medium text-gray-700">Installment {index + 1}</h4>
              <button
                type="button"
                onClick={() => removeEntry(index)}
                className="text-xs text-red-600 hover:text-red-700"
              >
                Remove
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Year</label>
                <input
                  type="number"
                  min={1}
                  value={entry.year ?? ""}
                  onChange={(e) =>
                    updateEntry(index, {
                      year: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="1"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Amount</label>
                <input
                  type="number"
                  min={0}
                  value={entry.amount ?? ""}
                  onChange={(e) =>
                    updateEntry(index, {
                      amount: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="500000"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Label (optional)</label>
                <input
                  type="text"
                  value={entry.label ?? ""}
                  onChange={(e) =>
                    updateEntry(index, {
                      label: e.target.value || undefined,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Delivery payment"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addEntry}
        className="w-full border border-dashed border-blue-400 text-blue-600 py-2 px-4 rounded-md hover:bg-blue-50 transition-colors text-sm font-medium"
      >
        + Add installment
      </button>
    </div>
  );
}

