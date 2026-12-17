import { Link } from 'react-router-dom'
import {
  GraduationCap,
  FileText,
  Building2,
  ArrowRight,
  Sparkles,
  Shield,
  Mic
} from 'lucide-react'

const dashboardCards = [
  {
    title: 'Scholarship Dashboard',
    titleKn: 'ವಿದ್ಯಾರ್ಥಿವೇತನ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    description: 'Upload documents, check eligibility, find matching scholarships',
    icon: GraduationCap,
    path: '/scholarship',
    color: 'from-blue-500 to-indigo-600',
    features: ['Document OCR', 'Eligibility Check', 'Auto-fill Forms']
  },
  {
    title: 'Certificate Dashboard',
    titleKn: 'ಪ್ರಮಾಣಪತ್ರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    description: 'Search certificates, track renewals, get official links',
    icon: FileText,
    path: '/certificates',
    color: 'from-emerald-500 to-teal-600',
    features: ['Search Services', 'Renewal Alerts', 'Official Websites']
  },
  {
    title: 'Government Schemes',
    titleKn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
    description: 'Take assessment, get personalized scheme recommendations',
    icon: Building2,
    path: '/schemes',
    color: 'from-orange-500 to-red-600',
    features: ['Personalized Matches', 'Kannada Support', 'Application Tracking']
  }
]

const features = [
  {
    icon: Sparkles,
    title: 'AI-Powered',
    description: 'Smart OCR & personalized recommendations'
  },
  {
    icon: Shield,
    title: 'Secure',
    description: 'Your documents are safe and private'
  },
  {
    icon: Mic,
    title: 'Voice Assistant',
    description: 'Get help in Kannada & English'
  }
]

function Home() {
  return (
    <div className="animate-fade-in">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-8 mb-8 text-white">
        <div className="max-w-3xl">
          <h1 className="text-3xl lg:text-4xl font-bold mb-3">
            ನಾಗರಿಕ ಸೇವೆ
          </h1>
          <h2 className="text-xl lg:text-2xl font-medium mb-4 text-primary-100">
            AI-Powered Citizen Services Platform
          </h2>
          <p className="text-primary-100 text-lg mb-6">
            Access scholarships, certificates, and government schemes all in one place.
            Let AI help you navigate through government services easily.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link
              to="/scholarship"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary-700 rounded-lg font-medium hover:bg-primary-50 transition-colors"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button className="inline-flex items-center gap-2 px-6 py-3 border border-primary-400 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors">
              <Mic className="w-4 h-4" />
              Voice Assistant
            </button>
          </div>
        </div>
      </div>

      {/* Feature Pills */}
      <div className="flex flex-wrap gap-4 mb-8">
        {features.map((feature, index) => (
          <div
            key={index}
            className="flex items-center gap-3 px-4 py-2 bg-white rounded-full border border-gray-200 shadow-sm"
          >
            <feature.icon className="w-5 h-5 text-primary-600" />
            <div>
              <p className="text-sm font-medium text-gray-800">{feature.title}</p>
              <p className="text-xs text-gray-500">{feature.description}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {dashboardCards.map((card, index) => (
          <Link
            key={index}
            to={card.path}
            className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg hover:border-primary-300 transition-all duration-300"
          >
            {/* Card Header */}
            <div className={`h-2 bg-gradient-to-r ${card.color}`} />

            <div className="p-6">
              {/* Icon */}
              <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                <card.icon className="w-7 h-7 text-white" />
              </div>

              {/* Title */}
              <h3 className="text-xl font-semibold text-gray-800 mb-1">
                {card.title}
              </h3>
              <p className="text-sm text-gray-500 mb-3">{card.titleKn}</p>

              {/* Description */}
              <p className="text-gray-600 mb-4">{card.description}</p>

              {/* Features */}
              <div className="flex flex-wrap gap-2 mb-4">
                {card.features.map((feature, i) => (
                  <span
                    key={i}
                    className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full"
                  >
                    {feature}
                  </span>
                ))}
              </div>

              {/* CTA */}
              <div className="flex items-center text-primary-600 font-medium text-sm group-hover:text-primary-700">
                Open Dashboard
                <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Info Section */}
      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-xl p-6">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h4 className="font-semibold text-gray-800 mb-1">How it works</h4>
            <p className="text-gray-600 text-sm">
              Upload your documents once and let our AI extract information automatically.
              Get matched with eligible scholarships and government schemes instantly.
              Available in Kannada and English.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Home