// Format file size
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// Format date
export const formatDate = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

// Calculate days remaining until expiry
export const daysUntilExpiry = (expiryDate) => {
  const expiry = new Date(expiryDate)
  const today = new Date()
  const diffTime = expiry - today
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return diffDays
}

// Get expiry status
export const getExpiryStatus = (expiryDate) => {
  const daysLeft = daysUntilExpiry(expiryDate)
  if (daysLeft < 0) return { status: 'expired', color: 'red', label: 'Expired' }
  if (daysLeft <= 7) return { status: 'critical', color: 'orange', label: 'Expiring soon' }
  if (daysLeft <= 30) return { status: 'warning', color: 'yellow', label: 'Expiring in ' + daysLeft + ' days' }
  return { status: 'valid', color: 'green', label: 'Valid' }
}

// Format currency (INR)
export const formatCurrency = (amount) => {
  if (!amount) return '₹0'
  const num = parseInt(amount.replace(/[^0-9]/g, ''))
  return '₹' + num.toLocaleString('en-IN')
}

// Debounce function for search
export const debounce = (func, wait) => {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

// Truncate text with ellipsis
export const truncateText = (text, maxLength = 50) => {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

// Validate file type
export const isValidFileType = (file, allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf']) => {
  return allowedTypes.includes(file.type)
}

// Validate file size (max 5MB)
export const isValidFileSize = (file, maxSizeMB = 5) => {
  return file.size <= maxSizeMB * 1024 * 1024
}

// Generate unique ID
export const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

// Copy to clipboard
export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (err) {
    // Fallback for older browsers
    const textArea = document.createElement('textarea')
    textArea.value = text
    document.body.appendChild(textArea)
    textArea.select()
    document.execCommand('copy')
    document.body.removeChild(textArea)
    return true
  }
}

// Share content
export const shareContent = async (title, text, url) => {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url })
      return true
    } catch (err) {
      console.log('Share cancelled:', err)
      return false
    }
  } else {
    // Fallback to clipboard
    const shareText = `${title}\n\n${text}\n\n${url}`
    return await copyToClipboard(shareText)
  }
}
