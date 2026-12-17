import { useState } from 'react'

export default function Waveform({ isListening = false }) {
  const [bars] = useState([
    { height: 20, delay: 0 },
    { height: 40, delay: 100 },
    { height: 60, delay: 200 },
    { height: 30, delay: 0 },
    { height: 80, delay: 100 },
    { height: 50, delay: 200 },
    { height: 70, delay: 0 },
    { height: 40, delay: 100 },
    { height: 20, delay: 200 },
  ])

  return (
    <div className="flex items-center justify-center gap-2">
      {bars.map((bar, i) => (
        <div
          key={i}
          className={`w-3 bg-primary-500 rounded-full transition-all duration-300 ease-in-out ${
            isListening ? `animate-${i % 2 === 0 ? 'pulse-bar' : 'pulse-bar-delayed'}` : ''
          }`}
          style={{ height: isListening ? bar.height + 'px' : '10px', animationDelay: `${bar.delay}ms` }}
        />
      ))}
    </div>
  )
}