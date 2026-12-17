import { CheckCircle, XCircle, FileText } from 'lucide-react'

export default function DocumentChecklist({ userDocuments = [], requiredDocuments = [] }) {
  const checklist = requiredDocuments.map(req => {
    const hasDoc = userDocuments.some(d =>
      d.name.toLowerCase().includes(req.toLowerCase()) ||
      req.toLowerCase().includes(d.name.toLowerCase())
    )
    return { document: req, hasDoc }
  })

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <FileText className="w-5 h-5 text-primary-600" />
        Document Checklist
      </h2>
      <div className="space-y-2">
        {checklist.map((item, i) => (
          <div
            key={i}
            className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
          >
            {item.hasDoc ? (
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            )}
            <p className="text-sm text-gray-700">{item.document}</p>
            <span className={`ml-auto text-xs font-medium ${
              item.hasDoc ? 'text-green-600' : 'text-red-600'
            }`}>
              {item.hasDoc ? 'Uploaded' : 'Missing'}
            </span>
          </div>
        ))}
      </div>
      {checklist.some(c => !c.hasDoc) && (
        <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
          <p className="text-sm text-orange-800">
            Please upload missing documents to check eligibility for more scholarships.
          </p>
        </div>
      )}
    </div>
  )
}