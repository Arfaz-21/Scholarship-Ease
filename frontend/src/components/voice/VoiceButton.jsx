import { Mic, MicOff, RefreshCw } from 'lucide-react'
import { useState } from 'react'

export default function VoiceButton({ isActive = false, isListening = false, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${
        isActive
          ? isListening
            ? 'bg-red-500 text-white animate-pulse'
            : 'bg-primary-600 text-white'
          : 'bg-white text-gray-600 border border-gray-300 hover:border-primary-400'
      }`}
    >
      {isListening ? (
        <div className="relative">
          <MicOff className="w-7 h-7" />
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
        </div>
      ) : (
        <Mic className="w-7 h-7" />
      )}
    </button>
  )
}