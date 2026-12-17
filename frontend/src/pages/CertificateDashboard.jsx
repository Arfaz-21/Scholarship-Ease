import { useState } from 'react'
import { Search, FileText, ExternalLink, Plus, Calendar, AlertTriangle, CheckCircle, Clock, Building2, ArrowRight, Shield } from 'lucide-react'
import Input from '../components/common/Input'

function CertificateDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)

  const certificates = [
    {
      id: 1,
      name: 'Income Certificate',
      category: 'Government',
      website: 'https://sevasindhu.karnataka.gov.in',
      processingTime: '7-15 days',
      requiredDocs: ['Aadhaar Card', 'Ration Card', 'Salary Slip']
    },
    {
      id: 2,
      name: 'Caste Certificate',
      category: 'Government',
      website: 'https://sevasindhu.karnataka.gov.in',
      processingTime: '5-10 days',
      requiredDocs: ['Aadhaar Card', 'Parents Caste Certificate']
    },
    {
      id: 3,
      name: 'Domicile Certificate',
      category: 'Government',
      website: 'https://sevasindhu.karnataka.gov.in',
      processingTime: '7-10 days',
      requiredDocs: ['Aadhaar Card', 'Address Proof', 'Ration Card']
    },
    {
      id: 4,
      name: 'Birth Certificate',
      category: 'Identity',
      website: 'https://bbmp.gov.in',
      processingTime: '3-7 days',
      requiredDocs: ['Hospital Record', 'Parents ID Proof']
    }
  ]

  const userCertificates = [
    {
      id: 1,
      name: 'Income Certificate',
      certificateNumber: 'INC-2026-12345',
      issueDate: '2026-01-15',
      expiryDate: '2026-07-15',
      status: 'expiring',
      daysLeft: 12
    },
    {
      id: 2,
      name: 'Caste Certificate',
      certificateNumber: 'CAST-2026-67890',
      issueDate: '2026-03-20',
      expiryDate: '2031-03-20',
      status: 'valid',
      daysLeft: 1832
    }
  ]

  const filteredCertificates = certificates.filter(cert =>
    cert.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cert.category.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <FileText className="w-7 h-7 text-emerald-600" />
          Certificate Dashboard
        </h1>
        <p className="text-gray-500 mt-1">
          Search certificates, find requirements, and track renewals
        </p>
      </div>

      {/* Search Section */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Search Certificates</h2>

        {/* Search Bar */}
        <Input
          label="Search for certificates (e.g., Income, Caste, Birth)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search..."
        />

        {/* Certificate Cards */}
        <div className="space-y-4">
          {filteredCertificates.map((cert) => (
            <div key={cert.id} className="p-4 border border-gray-200 rounded-lg hover:border-primary-300 hover:shadow-md transition-all">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileText className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-800">{cert.name}</h3>
                    <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
                      {cert.category}
                    </span>
                  </div>
                </div>
                <a
                  href={cert.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary-50 text-primary-700 rounded-lg text-sm font-medium hover:bg-primary-100 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  Visit
                </a>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="w-4 h-4" />
                  {cert.processingTime}
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <FileText className="w-4 h-4" />
                  {cert.requiredDocs.length} docs required
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* My Certificates Section */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">My Certificates</h2>
          <button
            onClick={() => setShowAddModal(true)}
            className="p-2 bg-primary-50 text-primary-600 rounded-lg hover:bg-primary-100 transition-colors"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {userCertificates.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <Building2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No certificates added yet</p>
            <button className="mt-3 text-primary-600 text-sm font-medium">+ Add your first certificate</button>
          </div>
        ) : (
          <div className="space-y-3">
            {userCertificates.map((cert) => (
              <div
                key={cert.id}
                className={`p-3 rounded-lg border ${
                  cert.status === 'expiring'
                    ? 'border-orange-200 bg-orange-50'
                    : 'border-gray-200 bg-gray-50'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-medium text-gray-800">{cert.name}</h4>
                    <p className="text-xs text-gray-500">{cert.certificateNumber}</p>
                  </div>
                  {cert.status === 'valid' ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-orange-500" />
                  )}
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                  <Calendar className="w-3 h-3" />
                  Expires: {cert.expiryDate}
                </div>
                {cert.status === 'expiring' && (
                  <p className="mt-2 text-xs text-orange-600 font-medium">
                    Expires in {cert.daysLeft} days
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Certificate Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md animate-fade-in">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Add Certificate</h2>
            <p className="text-gray-500 text-sm mb-4">
              Add a new certificate to track expiry and get renewal reminders.
            </p>
            <Input label="Certificate Number" placeholder="e.g., INC-2026-12345" />
            <Input label="Issue Date" type="date" placeholder="2026-01-15" />
            <Input label="Expiry Date" type="date" placeholder="2026-07-15" />
            <button
              onClick={() => setShowAddModal(false)}
              className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => setShowAddModal(false)}
              className="w-full px-4 py-2 bg-primary-600 text-white rounded-lg mt-2 hover:bg-primary-700 transition-colors font-medium"
            >
              Add Certificate
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default CertificateDashboard