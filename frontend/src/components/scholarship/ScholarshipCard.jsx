import { CheckCircle, XCircle, ExternalLink, Clock, IndianRupee, Calendar, Star, TrendingUp, AlertCircle } from 'lucide-react'

export default function ScholarshipCard({ scholarship, onApply }) {
  const isEligible = scholarship.status === 'eligible';
  const isMoreInfo = scholarship.status === 'more_info_needed';
  const isNotEligible = scholarship.status === 'not_eligible';

  // Calculate urgency for the deadline
  const getDeadlineColor = (deadlineStr) => {
    try {
      const deadline = new Date(deadlineStr);
      const now = new Date();
      const diffDays = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
      if (diffDays <= 7) return 'text-red-600 font-bold';
      if (diffDays <= 30) return 'text-orange-600 font-medium';
      return 'text-gray-500';
    } catch (e) {
      return 'text-gray-500';
    }
  };

  const getStatusColor = () => {
    if (isEligible) return 'border-green-200 bg-green-50/50 hover:border-green-300';
    if (isMoreInfo) return 'border-blue-200 bg-blue-50/50 hover:border-blue-300';
    return 'border-gray-200 bg-gray-50/50 grayscale-[0.5]';
  };

  return (
    <div
      className={`relative p-5 rounded-xl border-2 transition-all duration-200 group ${getStatusColor()}`}
    >
      {/* Rank Badge */}
      {scholarship.rank && (
        <div className="absolute -top-3 -left-3 px-3 py-1 bg-black text-white text-xs font-bold rounded-full shadow-lg z-10">
          #{scholarship.rank} Recommended
        </div>
      )}

      <div className="flex items-start justify-between mb-4">
        <div className="flex-1 pr-4">
          <h3 className="text-lg font-bold text-gray-800 leading-tight group-hover:text-primary-600 transition-colors">
            {scholarship.name}
          </h3>
          <p className="text-sm text-gray-500 mt-0.5">{scholarship.provider}</p>
        </div>

        <div className="flex flex-col items-end gap-2">
          {isEligible ? (
            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" />
              ELIGIBLE
            </span>
          ) : isMoreInfo ? (
            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              ACTION REQ.
            </span>
          ) : (
            <span className="px-3 py-1 bg-gray-200 text-gray-600 rounded-full text-xs font-bold flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5" />
              NOT ELIGIBLE
            </span>
          )}

          {/* Match Probability */}
          <div className="flex items-center gap-1 text-primary-600 text-xs font-bold">
            <TrendingUp className="w-3.5 h-3.5" />
            {scholarship.match_score || 0}% Match
          </div>
        </div>
      </div>

      {/* Reward & Stats Row */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-white/60 rounded-lg p-2 border border-white/50">
          <p className="text-[100px] text-xs text-gray-400 uppercase font-semibold">Award</p>
          <div className="flex items-center gap-1 text-gray-800 font-bold">
            <IndianRupee className="w-4 h-4 text-green-600" />
            <span className="text-sm">{scholarship.amount || '₹0'}</span>
          </div>
        </div>
        <div className="bg-white/60 rounded-lg p-2 border border-white/50">
          <p className="text-[100px] text-xs text-gray-400 uppercase font-semibold">Deadline</p>
          <div className="flex items-center gap-1 text-gray-800 font-medium">
            <Clock className="w-4 h-4 text-primary-500" />
            <span className={`text-sm ${getDeadlineColor(scholarship.deadline)}`}>
              {scholarship.deadline || 'N/A'}
            </span>
          </div>
        </div>
      </div>

      {/* Reason / Alert Text */}
      {scholarship.reason && (
        <div className="mb-4 text-xs px-3 py-2 rounded-lg bg-white/80 border border-gray-100 text-gray-600 italic">
          "{scholarship.reason}"
        </div>
      )}

      {/* Quick Docs Preview */}
      {scholarship.required_documents && (
        <div className="mb-4">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Required Documents</p>
          <div className="flex flex-wrap gap-1.5">
            {scholarship.required_documents.map((doc, i) => (
              <span
                key={i}
                className="px-2 py-0.5 bg-white/80 border border-gray-200 text-gray-600 text-[10px] rounded font-medium"
              >
                {doc}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Action Button */}
      <button
        onClick={() => onApply?.(scholarship.id)}
        className={`w-full py-2.5 rounded-lg text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 shadow-sm ${
          isEligible
            ? 'bg-primary-600 text-white hover:bg-primary-700 hover:shadow-md active:scale-95'
            : isMoreInfo
            ? 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95'
            : 'bg-gray-200 text-gray-500 cursor-not-allowed'
        }`}
        disabled={!isEligible && !isMoreInfo}
      >
        {isEligible ? (
          <>
            <ExternalLink className="w-4 h-4" />
            Apply Now
          </>
        ) : isMoreInfo ? (
          <>
            <AlertCircle className="w-4 h-4" />
            Check Required Docs
          </>
        ) : (
          'Not Eligible'
        )}
      </button>
    </div>
  )
}