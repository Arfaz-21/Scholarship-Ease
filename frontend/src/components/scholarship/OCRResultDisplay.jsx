import { Eye, ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'

export default function OCRResultDisplay({ extractedData }) {
  const [showRaw, setShowRaw] = useState(false)
  if (!extractedData) return null

  const fields = [
    { label: 'Name', value: extractedData.name || 'Not detected' },
    { label: 'Aadhaar (Masked)', value: extractedData.aadhaarNumber || 'Not detected' },
    { label: 'Annual Income', value: extractedData.income ? `₹${Number(extractedData.income).toLocaleString('en-IN')}` : 'Not detected' },
    { label: 'Percentage', value: extractedData.percentage ? `${extractedData.percentage}%` : 'Not detected' },
    { label: 'Category', value: extractedData.category || 'Not detected' },
    { label: 'OCR Confidence', value: extractedData.confidence ? `${Math.round(extractedData.confidence * 100)}%` : 'N/A' },
  ]

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6 animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <Eye className="w-5 h-5 text-primary-600" />
          Extracted Information (Real OCR)
        </h2>
        {extractedData.rawText && (
          <button
            type="button"
            onClick={() => setShowRaw((prev) => !prev)}
            className="text-xs text-primary-600 hover:underline flex items-center gap-1"
          >
            {showRaw ? 'Hide Raw OCR Text' : 'View Raw OCR Text'}
            {showRaw ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {fields.map((field, i) => (
          <div key={i} className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs text-gray-500 mb-1">{field.label}</p>
            <p className="font-medium text-gray-800 break-words">{field.value}</p>
          </div>
        ))}
      </div>
      {showRaw && extractedData.rawText && (
        <pre className="mt-4 p-3 bg-gray-900 text-gray-100 rounded-lg text-xs max-h-48 overflow-y-auto whitespace-pre-wrap">
          {extractedData.rawText}
        </pre>
      )}
    </div>
  )
}
