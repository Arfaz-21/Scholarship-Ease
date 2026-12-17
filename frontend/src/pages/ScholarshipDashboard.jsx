import { useState, useEffect } from 'react'
import { Upload, FileText, CheckCircle, XCircle, AlertCircle, Loader2, Trash2, Eye, GraduationCap, ArrowRight } from 'lucide-react'
import DocumentUpload from '../components/scholarship/DocumentUpload'
import FilePreview from '../components/scholarship/FilePreview'
import OCRResultDisplay from '../components/scholarship/OCRResultDisplay'
import ScholarshipCard from '../components/scholarship/ScholarshipCard'
import DocumentChecklist from '../components/scholarship/DocumentChecklist'
import AutoFillDemo from '../components/scholarship/AutoFillDemo'
import { CheckCircle as CC } from 'lucide-react'
import { scholarshipAPI, documentAPI } from '../services/api'

function ScholarshipDashboard() {
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [scholarships, setScholarships] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedScholarship, setSelectedScholarship] = useState(null)
  const [checklist, setChecklist] = useState(null)

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    const files = Array.from(e.dataTransfer.files)
    handleFiles(files)
  }

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files)
    handleFiles(files)
  }

  const handleFiles = (files) => {
    const newFiles = files.map(file => ({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      file: file,
      status: 'pending',
      extractedData: null
    }))
    setUploadedFiles(prev => [...prev, ...newFiles])
  }

  const removeFile = (id) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id))
  }

  const processOCR = async (file) => {
    setIsProcessing(true)
    try {
      const formData = new FormData()
      formData.append('file', file.file)
      formData.append('documentType', file.name.split('.').pop())

      const uploadRes = await documentAPI.uploadDocument(formData)
      const uploadData = uploadRes?.data?.document || uploadRes?.data || {}
      const docId = uploadData.id

      if (docId) {
        const processRes = await documentAPI.processDocument(docId)
        const extracted = processRes?.data?.extracted_data || {}
        const parsedExtractedData = {
          name: extracted.name || '',
          aadhaarNumber: extracted.aadhaar_last4 ? `XXXX-XXXX-${extracted.aadhaar_last4}` : '',
          income: extracted.income || '',
          percentage: extracted.percentage || '',
          category: extracted.category || '',
          confidence: extracted.confidence || 0,
          rawText: extracted.raw_text_excerpt || ''
        }

        const confirmRes = await documentAPI.confirmDocument(docId, parsedExtractedData)
        console.log('Document confirmed:', confirmRes?.data)

        setUploadedFiles(prev => prev.map(f =>
          f.id === file.id
            ? { ...f, status: 'done', extractedData: parsedExtractedData }
            : f
        ))
      }
    } catch (err) {
      console.error('OCR processing failed:', err)
      setUploadedFiles(prev => prev.map(f =>
        f.id === file.id ? { ...f, status: 'error' } : f
      ))
    } finally {
      setIsProcessing(false)
    }
  }

  const processAllOCR = async () => {
    const pendingFiles = uploadedFiles.filter(f => f.status === 'pending')
    if (pendingFiles.length === 0) return

    setIsProcessing(true)
    for (const file of pendingFiles) {
      await processOCR(file)
    }
    setIsProcessing(false)
    loadScholarships()
  }

  const mergedExtractedData = uploadedFiles
    .filter(f => f.status === 'done' && f.extractedData)
    .reduce((acc, f) => {
      const d = f.extractedData
      return {
        name: d.name || acc.name || '',
        aadhaarNumber: d.aadhaarNumber || acc.aadhaarNumber || '',
        income: d.income || acc.income || '',
        percentage: d.percentage || acc.percentage || '',
        category: d.category || acc.category || '',
        confidence: d.confidence || acc.confidence || 0,
        rawText: [acc.rawText, d.rawText ? `--- ${f.name} ---\n${d.rawText}` : ''].filter(Boolean).join('\n\n')
      }
    }, {})

  const hasExtractedData = uploadedFiles.some(f => f.status === 'done' && f.extractedData)

  const loadScholarships = async () => {
    try {
      const docsProvided = Object.values(uploadedFiles)
        .filter(f => f.status === 'done' && f.extractedData)
        .map(f => f.file.name.toLowerCase().replace(/\.[^/.]+$/, ""))
        .join(",")

      const income = parseFloat(Object.values(mergedExtractedData).find(v => v && typeof v === 'number') || 0) || 0
      const percentage = parseFloat(Object.values(mergedExtractedData).find(v => v && typeof v === 'number') || 0) || 0

      const res = await scholarshipAPI.getEligibleScholarships({
        income: income || 0,
        percentage: percentage || 0,
        documents_provided: docsProvided
      })
      setScholarships(res?.data?.results || [])
    } catch (err) {
      console.error('Failed to load scholarships:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadScholarships()
  }, [uploadedFiles])

  const openChecklist = async (scholarshipId) => {
    setSelectedScholarship(scholarshipId)
    try {
      const docsProvided = Object.values(uploadedFiles)
        .filter(f => f.status === 'done' && f.extractedData)
        .map(f => f.file.name.toLowerCase().replace(/\.[^/.]+$/, ""))
        .join(",")

      const res = await scholarshipAPI.getScholarshipChecklist(scholarshipId, { documents_provided: docsProvided })
      setChecklist(res?.data || { checklist: [], required_count: 0, provided_count: 0, missing_count: 0 })
    } catch (err) {
      console.error('Failed to load checklist:', err)
    }
  }

  const closeChecklist = () => {
    setSelectedScholarship(null)
    setChecklist(null)
  }

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <GraduationCap className="w-7 h-7 text-primary-600" />
          Scholarship Dashboard
        </h1>
        <p className="text-gray-500 mt-1">
          Upload documents and find scholarships you're eligible for
        </p>
      </div>

      {/* Document Upload & File Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <DocumentUpload onFilesChange={setUploadedFiles} />
        <FilePreview
          files={uploadedFiles}
          onRemove={removeFile}
          onProcessOCR={processAllOCR}
          isProcessing={isProcessing}
        />
      </div>

      {/* OCR Results */}
      {hasExtractedData && (
        <OCRResultDisplay extractedData={mergedExtractedData} />
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center py-10">
          <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      )}

      {/* Eligible Scholarships */}
      {!loading && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            Eligible Scholarships
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({scholarships.filter(s => s.status === 'eligible').length} matches found)
            </span>
          </h2>

          <div className="space-y-4">
            {scholarships.map((scholarship) => (
              <ScholarshipCard
                key={scholarship.id}
                scholarship={{
                  ...scholarship,
                  requiredDocs: scholarship.required_documents || [],
                  provider: scholarship.provider || 'Government',
                  amount: scholarship.amount || '₹0',
                  deadline: scholarship.deadline || 'N/A'
                }}
                onApply={(id) => openChecklist(id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Checklist Modal */}
      {selectedScholarship && checklist && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 animate-scale-in">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-800">{checklist.scholarship_name}</h2>
              <button
                onClick={closeChecklist}
                className="text-gray-500 hover:text-red-500"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg mb-4">
                <h3 className="text-sm font-semibold text-blue-900 mb-2">Document Checklist</h3>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Required Documents:</span>
                  <span className="font-semibold">{checklist.required_count}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Provided:</span>
                  <span className="text-green-600 font-semibold">{checklist.provided_count}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Missing:</span>
                  <span className="text-red-600 font-semibold">{checklist.missing_count}</span>
                </div>
              </div>

              <div className="space-y-2">
                {checklist.checklist.map((doc, idx) => (
                  <div key={idx} className={`flex items-center justify-between p-3 rounded border ${
                    doc.status === 'valid' ? 'bg-green-50 border-green-200' :
                    doc.status === 'missing' ? 'bg-red-50 border-red-200' :
                    'bg-yellow-50 border-yellow-200'
                  }`}>
                    <div className="flex items-center gap-3">
                      <span className={`text-sm ${doc.status === 'valid' ? 'text-green-600' : doc.status === 'missing' ? 'text-red-600' : 'text-yellow-600'}`}>
                        {doc.status === 'valid' ? '✓' : doc.status === 'missing' ? '✗' : '~'}
                      </span>
                      <span className="font-medium text-gray-800">{doc.name}</span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded ${doc.status === 'valid' ? 'bg-green-100 text-green-600' : doc.status === 'missing' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-600'}`}>
                        {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-4 border-t border-gray-200">
                <button
                  onClick={closeChecklist}
                  className="w-full py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auto-Fill Demo */}
      <AutoFillDemo isVisible={hasExtractedData} extractedData={mergedExtractedData} />
    </div>
  )
}

export default ScholarshipDashboard