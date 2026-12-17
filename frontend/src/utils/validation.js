// Validation rules
export const validators = {
  email: (value) => {
    if (!value) return 'Email is required'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format'
    return null
  },

  password: (value) => {
    if (!value) return 'Password is required'
    if (value.length < 6) return 'Password must be at least 6 characters'
    return null
  },

  phone: (value) => {
    if (!value) return 'Phone number is required'
    if (!/^[0-9]{10}$/.test(value.replace(/\D/g, ''))) return 'Invalid phone number'
    return null
  },

  name: (value) => {
    if (!value) return 'Name is required'
    if (value.length < 2) return 'Name must be at least 2 characters'
    return null
  },

  aadhaar: (value) => {
    if (!value) return 'Aadhaar is required'
    if (!/^[0-9]{12}$/.test(value.replace(/\D/g, ''))) return 'Invalid Aadhaar number'
    return null
  },

  date: (value) => {
    if (!value) return 'Date is required'
    if (new Date(value) > new Date()) return 'Date cannot be in future'
    return null
  },

  required: (value) => {
    if (!value || (typeof value === 'string' && value.trim() === '')) return 'This field is required'
    return null
  },
}

// Validate multiple fields
export const validateForm = (formData, rules) => {
  const errors = {}
  Object.keys(rules).forEach((field) => {
    const rule = rules[field]
    const error = rule(formData[field])
    if (error) errors[field] = error
  })
  return errors
}

// Format phone number
export const formatPhone = (value) => {
  const digits = value.replace(/\D/g, '')
  if (digits.length <= 10) {
    return digits.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3').slice(0, 12)
  }
  return value
}

// Format Aadhaar
export const formatAadhaar = (value) => {
  const digits = value.replace(/\D/g, '')
  return digits.replace(/(\d{4})(\d{4})(\d{4})/, '$1-$2-$3').slice(0, 14)
}
