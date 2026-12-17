import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Document Management APIs
export const documentAPI = {
  uploadDocument: (formData) => api.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  processDocument: (id) => api.post(`/documents/${id}/process`),
  confirmDocument: (id, data) => api.put(`/documents/${id}/confirm`, data),
  getExtraction: (id) => api.get(`/documents/${id}/extraction`),
  deleteDocument: (id) => api.delete(`/documents/${id}`),
}

// Scholarship APIs
export const scholarshipAPI = {
  getScholarships: () => api.get('/scholarships'),
  getEligibleScholarships: (params = {}) => api.get('/scholarships/eligible/check', { params }),
  getScholarshipDetails: (id) => api.get(`/scholarships/${id}`),
  getScholarshipChecklist: (id) => api.get(`/scholarships/${id}/checklist`),
  applyScholarship: (id) => api.post(`/scholarships/${id}/apply`),
}

// Certificate APIs
export const certificateAPI = {
  searchCertificates: (query) => api.get(`/certificates/search?q=${query}`),
  getCertificates: () => api.get('/certificates'),
  getCertificateDetails: (id) => api.get(`/certificates/${id}`),
  addUserCertificate: (data) => api.post('/user-certificates', data),
  getUserCertificates: () => api.get('/user-certificates'),
  getExpiringCertificates: () => api.get('/user-certificates/expiring')
}

// Schemes APIs
export const schemesAPI = {
  getSchemes: () => api.get('/schemes'),
  getSchemeDetails: (id) => api.get(`/schemes/${id}`),
  submitAssessment: (data) => api.post('/schemes/assessment', data),
  getRecommendations: () => api.get('/schemes/recommendations'),
  applyToScheme: (id) => api.post(`/schemes/apply`, { schemeId: id }),
  getApplications: () => api.get('/schemes/applications')
}

// Voice APIs
export const voiceAPI = {
  transcribe: (audioBlob) => {
    const formData = new FormData()
    formData.append('audio', audioBlob)
    return api.post('/voice/transcribe', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
  speak: (text, language) => api.post('/voice/speak', { text, language }),
  chat: (message, context) => api.post('/voice/chat', { message, context })
}

export default api