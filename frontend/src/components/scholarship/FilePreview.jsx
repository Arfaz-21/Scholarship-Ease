import { FileText, CheckCircle, Loader2, X, Trash2, Eye } from 'lucide-react'

export default function FilePreview({ files, onRemove, onProcessOCR, isProcessing }) {
  if (!files || files.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Uploaded Documents</h2>
        <div className="text-center py-8 text-gray-400">
          <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No documents uploaded yet</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Uploaded Documents</h2>

      <div className="space-y-3 max-h-64 overflow-y-auto">
        {files.map((file) => (
          <div
            key={file.id}
            className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200"
          >
            <FileText className="w-5 h-5 text-gray-400 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-700 truncate">
                {file.name}
              </p>
              <p className="text-xs text-gray-400">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>
            {file.status === 'done' && (
              <CheckCircle className="w-5 h-5 text-green-500" />
            )}
            {file.status === 'processing' && (
              <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
            )}
            <button
              onClick={() => onRemove?.(file.id)}
              className="p-1 text-gray-400 hover:text-red-500 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <button
        onClick={onProcessOCR}
        disabled={isProcessing}
        className="w-full mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
      >
        {isProcessing ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <Eye className="w-4 h-4" />
            Extract Data (OCR)
          </>
        )}
      </button>
    </div>
  )
}