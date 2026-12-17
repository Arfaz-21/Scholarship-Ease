import { useState } from 'react'
import {
  Building2,
  CheckCircle,
  ChevronRight,
  Clock,
  Leaf,
  Briefcase,
  Users,
  Globe,
  ExternalLink
} from 'lucide-react'

function SchemesDashboard() {
  const [currentStep, setCurrentStep] = useState(1)
  const [selectedOccupation, setSelectedOccupation] = useState([])
  const [showResults, setShowResults] = useState(false)

  const occupations = [
    { id: 'farmer', label: 'Farmer', icon: Leaf, description: 'Agricultural activities' },
    { id: 'student', label: 'Student', icon: CheckCircle, description: 'Currently studying' },
    { id: 'business', label: 'Business Owner', icon: Briefcase, description: 'Running a business' },
    { id: 'women', label: 'Women', icon: Users, description: 'Women-specific schemes' },
  ]

  const activities = [
    { id: 'dairy', label: 'Dairy Farming' },
    { id: 'poultry', label: 'Poultry' },
    { id: 'horticulture', label: 'Horticulture' },
    { id: 'sericulture', label: 'Sericulture' },
  ]

  const schemes = [
    {
      id: 1,
      name: 'PM-Kisan Samman Nidhi',
      nameKn: 'ಪ್ರಧಾನ ಮಂತ್ರಿ ಕಿಸಾನ್ ಸಮ್ಮಾನ್ ನಿಧಿ',
      level: 'central',
      category: 'farmer',
      benefits: '₹6,000/year in 3 installments',
      benefitsKn: '3 ಕಂತುಗಳಲ್ಲಿ ವರ್ಷಕ್ಕೆ ₹6,000',
      website: 'https://pmkisan.gov.in',
      matchScore: 95
    },
    {
      id: 2,
      name: 'Karnataka Milk Subsidy',
      nameKn: 'ಕರ್ನಾಟಕ ಹಾಲು ಸಬ್ಸಿಡಿ',
      level: 'state',
      category: 'farmer',
      benefits: '₹4/liter subsidy on milk',
      benefitsKn: 'ಹಾಲಿನ ಮೇಲೆ ₹4/ಲೀಟರ್ ಸಬ್ಸಿಡಿ',
      website: 'https://kmfnandini.coop',
      matchScore: 88
    },
    {
      id: 3,
      name: 'MUDRA Loan',
      nameKn: 'ಮುದ್ರಾ ಸಾಲ',
      level: 'central',
      category: 'business',
      benefits: 'Loans up to ₹10 lakhs',
      benefitsKn: '₹10 ಲಕ್ಷದವರೆಗೆ ಸಾಲ',
      website: 'https://mudra.org.in',
      matchScore: 82
    },
    {
      id: 4,
      name: 'Stand Up India',
      nameKn: 'ಸ್ಟಾಂಡ್ ಅಪ್ ಇಂಡಿಯಾ',
      level: 'central',
      category: 'women',
      benefits: 'Loans ₹10 lakhs - ₹1 crore',
      benefitsKn: '₹10 ಲಕ್ಷದಿಂದ ₹1 ಕೋಟಿ ಸಾಲ',
      website: 'https://standupmitra.in',
      matchScore: 75
    }
  ]

  const toggleOccupation = (id) => {
    setSelectedOccupation(prev =>
      prev.includes(id)
        ? prev.filter(o => o !== id)
        : [...prev, id]
    )
  }

  const handleContinue = () => {
    if (currentStep < 3) {
      setCurrentStep(prev => prev + 1)
    } else {
      setShowResults(true)
    }
  }

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Building2 className="w-7 h-7 text-orange-600" />
          Government Schemes Dashboard
        </h1>
        <p className="text-gray-500 mt-1">
          Find government schemes matching your profile
        </p>
      </div>

      {!showResults ? (
        <>
          {/* Progress Stepper */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
            <div className="flex items-center justify-between mb-6">
              {['Occupation', 'Activities', 'Review'].map((step, index) => (
                <div key={index} className="flex items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-medium ${
                      currentStep > index + 1
                        ? 'bg-green-500 text-white'
                        : currentStep === index + 1
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    {currentStep > index + 1 ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      index + 1
                    )}
                  </div>
                  <span
                    className={`ml-2 text-sm font-medium ${
                      currentStep >= index + 1 ? 'text-gray-800' : 'text-gray-400'
                    }`}
                  >
                    {step}
                  </span>
                  {index < 2 && (
                    <div
                      className={`w-20 h-1 mx-4 rounded ${
                        currentStep > index + 1 ? 'bg-green-500' : 'bg-gray-200'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Step 1: Occupation */}
            {currentStep === 1 && (
              <div>
                <h2 className="text-lg font-semibold text-gray-800 mb-4">
                  Select your occupation/category
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {occupations.map((occ) => (
                    <button
                      key={occ.id}
                      onClick={() => toggleOccupation(occ.id)}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${
                        selectedOccupation.includes(occ.id)
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <occ.icon
                        className={`w-8 h-8 mb-2 ${
                          selectedOccupation.includes(occ.id)
                            ? 'text-primary-600'
                            : 'text-gray-400'
                        }`}
                      />
                      <h3 className="font-medium text-gray-800">{occ.label}</h3>
                      <p className="text-xs text-gray-500 mt-1">{occ.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: Activities */}
            {currentStep === 2 && (
              <div>
                <h2 className="text-lg font-semibold text-gray-800 mb-4">
                  Select your activities
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {activities.map((act) => (
                    <button
                      key={act.id}
                      onClick={() => toggleOccupation(act.id)}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${
                        selectedOccupation.includes(act.id)
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <CheckCircle
                        className={`w-6 h-6 mb-2 ${
                          selectedOccupation.includes(act.id)
                            ? 'text-primary-600'
                            : 'text-gray-400'
                        }`}
                      />
                      <h3 className="font-medium text-gray-800">{act.label}</h3>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 3: Review */}
            {currentStep === 3 && (
              <div>
                <h2 className="text-lg font-semibold text-gray-800 mb-4">
                  Review your selections
                </h2>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-gray-600 mb-2">
                    <strong>Categories:</strong>{' '}
                    {selectedOccupation.filter(o => ['farmer', 'student', 'business', 'women'].includes(o)).join(', ') || 'None'}
                  </p>
                  <p className="text-gray-600">
                    <strong>Activities:</strong>{' '}
                    {selectedOccupation.filter(o => ['dairy', 'poultry', 'horticulture', 'sericulture'].includes(o)).join(', ') || 'None'}
                  </p>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between mt-6">
              <button
                onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
                disabled={currentStep === 1}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 disabled:text-gray-300 disabled:cursor-not-allowed"
              >
                Back
              </button>
              <button
                onClick={handleContinue}
                disabled={currentStep === 1 && selectedOccupation.length === 0}
                className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {currentStep === 3 ? 'Get Recommendations' : 'Continue'}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Results Section */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-800">
                Recommended Schemes
                <span className="ml-2 text-sm font-normal text-gray-500">
                  ({schemes.length} matches)
                </span>
              </h2>
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-gray-400" />
                <select className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm">
                  <option>English</option>
                  <option>ಕನ್ನಡ</option>
                </select>
              </div>
            </div>

            <div className="space-y-4">
              {schemes.map((scheme) => (
                <div
                  key={scheme.id}
                  className="p-5 border border-gray-200 rounded-xl hover:shadow-md hover:border-primary-300 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-gray-800">{scheme.name}</h3>
                        <span
                          className={`px-2 py-0.5 text-xs rounded ${
                            scheme.level === 'central'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {scheme.level === 'central' ? 'Central' : 'State'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500">{scheme.nameKn}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-primary-600">
                        {scheme.matchScore}%
                      </div>
                      <p className="text-xs text-gray-500">Match</p>
                    </div>
                  </div>

                  <div className="mt-4 bg-gray-50 rounded-lg p-3">
                    <p className="text-sm text-gray-600">
                      <strong>Benefits:</strong> {scheme.benefits}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      {scheme.benefitsKn}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <a
                      href={scheme.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Apply Now
                    </a>
                    <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                setShowResults(false)
                setCurrentStep(1)
                setSelectedOccupation([])
              }}
              className="mt-6 px-4 py-2 text-primary-600 hover:text-primary-700 font-medium"
            >
              ← Start Over
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default SchemesDashboard