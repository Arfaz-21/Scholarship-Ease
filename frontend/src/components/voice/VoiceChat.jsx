import { Mic, Send, User, Sparkles } from 'lucide-react'
import { useState } from 'react'

export default function VoiceChat() {
  const [isListening, setIsListening] = useState(false)
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      content: 'Hello! I am your NagarikaSeva assistant. How can I help you today?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ])
  const [input, setInput] = useState('')

  const handleSend = () => {
    if (!input.trim()) return
    const userMsg = {
      id: Date.now(),
      type: 'user',
      content: input,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')

    // Simulate bot response
    setTimeout(() => {
      const botMsg = {
        id: Date.now() + 1,
        type: 'bot',
        content: `I received: "${input}". How else can I help you with scholarships, certificates, or government schemes?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
      setMessages(prev => [...prev, botMsg])
    }, 1000)
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-lg h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-gray-50 p-4 border-b border-gray-200 flex items-center gap-3">
        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-primary-600" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-gray-800">AI Voice Assistant</h3>
          <p className="text-xs text-gray-500">Ask about scholarships & schemes</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.type === 'user' ? 'flex-row-reverse' : 'flex-row'} gap-3 max-w-[80%]`}
          >
            <div
              className={`rounded-lg p-3 text-sm ${
                msg.type === 'user'
                  ? 'bg-primary-600 text-white ml-auto'
                  : 'bg-gray-100 text-gray-700'
              }`}
            >
              <div className="flex items-end gap-1 mb-1">
                <span className={msg.type === 'user' ? 'text-primary-100' : 'text-gray-500'}>{msg.type === 'user' ? 'You' : 'AI'}</span>
                <span className="text-xs text-gray-300">{msg.timestamp}</span>
              </div>
              {msg.content}
            </div>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
              msg.type === 'user' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              {msg.type === 'user' ? <User className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type your question..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm"
          />
          <button
            onClick={handleSend}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  )
}