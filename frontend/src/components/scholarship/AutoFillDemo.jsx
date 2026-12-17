import { FileText, CheckCircle } from 'lucide-react'

export default function AutoFillDemo({ isVisible = true, extractedData = null }) {
  if (!isVisible || !extractedData) return null

  const formFields = [
    { label: 'Full Name', value: extractedData.name || '', filled: Boolean(extractedData.name) },
    { label: 'Aadhaar Number (Masked)', value: extractedData.aadhaarNumber || '', filled: Boolean(extractedData.aadhaarNumber) },
    { label: 'Annual Family Income', value: extractedData.income ? `₹${Number(extractedData.income).toLocaleString('en-IN')}` : '', filled: Boolean(extractedData.income) },
    { label: 'Category', value: extractedData.category || '', filled: Boolean(extractedData.category) },
    { label: 'Academic Percentage', value: extractedData.percentage ? `${extractedData.percentage}%` : '', filled: Boolean(extractedData.percentage) },
    { label: 'Bank Account / IFSC', value: '', filled: false },
  ]

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 mt-6 animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary-600" />
          Auto-Fill Preview (SSP/NSP)
        </h2>
        <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-700 rounded">
          Live Extracted Data
        </span>
      </div>

      <p className="text-sm text-gray-500 mb-4">
        Fields with green checkmarks are auto-filled directly from your uploaded documents.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto">
        {formFields.map((field, i) => (
          <div
            key={i}
            className={`p-3 rounded-lg border ${
              field.filled ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-gray-600">{field.label}</label>
              {field.filled && <CheckCircle className="w-4 h-4 text-green-500" />}
            </div>
            <input
              type="text"
              value={field.value}
              readOnly
              placeholder="Not extracted yet"
              className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded text-sm outline-none"
              disabled={field.filled}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
