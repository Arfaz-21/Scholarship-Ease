import { useCallback, useState } from 'react'
import { Upload, FileText, X } from 'lucide-react'

export default function DocumentUpload({ onFilesChange }) {
  const [isDragging, setIsDragging] = useState(false)

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setIsDragging(false)
    const files = Array.from(e.dataTransfer.files)
    processFiles(files)
  }, [])

  const handleFileSelect = useCallback((e) => {
    const files = Array.from(e.target.files)
    processFiles(files)
    e.target.value = ''
  }, [])

  const processFiles = (files) => {
    const newFiles = files.map(file => ({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      file: file,
      status: 'pending',
      extractedData: null
    }))
    if (onFilesChange) onFilesChange(prev => [...prev, ...newFiles])
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Upload Documents</h2>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
          isDragging
            ? 'border-primary-500 bg-primary-50'
            : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
        }`}
      >
        <Upload className="w-12 h-12 mx-auto text-gray-400 mb-3" />
        <p className="text-gray-600 mb-2">Drag & drop documents here</p>
        <p className="text-sm text-gray-400 mb-4">or click to browse</p>
        <input
          type="file"
          onChange={handleFileSelect}
          multiple
          accept="image/*,.pdf"
          className="hidden"
          id="file-upload"
        />
        <label
          htmlFor="file-upload"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg cursor-pointer hover:bg-primary-700 transition-colors"
        >
          <Upload className="w-4 h-4" />
          Select Files
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {['Aadhaar Card', 'Income Certificate', 'Marks Card', 'Bank Passbook'].map((doc, i) => (
          <span key={i} className="px-2 py-1 bg-gray-100 text-gray-500 text-xs rounded">
            {doc}
          </span>
        ))}
      </div>
    </div>
  )
}