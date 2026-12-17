import { createContext, useContext } from 'react'
import axios from 'axios'

export const Session = createContext()
export const useScholar = () => useContext(Session)
export const api = axios.create({
  baseURL:
    (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1') +
    '/ease',
})
export const label = (key) =>
  key.replaceAll('_', ' ').replace(/^./, (s) => s.toUpperCase())
export const money = (amount) => '₹' + amount.toLocaleString('en-IN')
export const tabs = [
  'Overview',
  'Documents',
  'Profile',
  'Discover',
  'Saved',
  'Tracker',
  'Alerts',
]
export const blank = (value) =>
  value === null || value === undefined || value === ''

export const documentName = (kind) =>
  kind === 'Income'
    ? 'Income and caste'
    : kind === 'Category'
      ? 'Caste only'
      : kind
export function permanentCaste(category) {
  return [
    'SC',
    'ST',
    'SCST',
    'SCHEDULEDCASTE',
    'SCHEDULEDTRIBE',
    'SCHEDULEDCASTES',
    'SCHEDULEDTRIBES',
  ].includes((category || '').toUpperCase().replace(/[\s./_-]/g, ''))
}
export function certificateDates({ issued, category }) {
  if (!issued || !category?.trim() || permanentCaste(category)) return {}
  const date = new Date(issued + 'T00:00:00Z')
  if (!Number.isFinite(date.getTime()) || date.getUTCFullYear() > 9994)
    return {}
  date.setUTCFullYear(date.getUTCFullYear() + 5)
  const renewal = date.toISOString().slice(0, 10)
  date.setUTCDate(date.getUTCDate() - 1)
  return { renewal, expires: date.toISOString().slice(0, 10) }
}
