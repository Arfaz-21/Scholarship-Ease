import { useState } from 'react'

export default function Button({ children, variant = 'primary', className = '', onClick, disabled = false }) {
  const [isPressed, setIsPressed] = useState(false)

  const handleClick = (e) => {
    if (disabled) return
    setIsPressed(true)
    if (onClick) onClick(e)
    setTimeout(() => setIsPressed(false), 100)
  }

  return (
    <button
      type="button"
      className={`rounded-md font-medium transition-all duration-200 ${
        variant === 'primary'
          ? 'bg-primary-600 text-white hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed'
          : variant === 'secondary'
            ? 'bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:bg-gray-100 disabled:cursor-not-allowed'
            : variant === 'danger'
              ? 'bg-red-500 text-white hover:bg-red-600 disabled:bg-red-600 disabled:cursor-not-allowed'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed'
      } ${className} ${isPressed ? 'opacity-70' : ''}`}
      onClick={handleClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}