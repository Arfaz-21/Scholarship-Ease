import { CheckCircle } from 'lucide-react'

export default function ProgressStepper({ currentStep, steps }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 animate-fade-in">
      <div className="flex gap-2">
        {steps.map((step, i) => (
          <div
            key={i}
            className={`w-1/3 rounded-full h-8 flex items-center justify-center ${
              currentStep > i + 1
                ? 'bg-green-500 text-white'
                : currentStep === i + 1
                ? 'bg-primary-600 text-white'
                : 'bg-gray-200 text-gray-400'
            }`}
          >
            {currentStep > i + 1 ? (
              <CheckCircle className="w-4 h-4" />
            ) : currentStep === i + 1 ? (
              i + 1
            ) : (
              <span className="text-xs font-medium text-gray-500">{step}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}