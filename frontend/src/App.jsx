import { Routes, Route } from 'react-router-dom'
import Layout from './components/layout/Layout'
import Home from './pages/Home'
import ScholarshipDashboard from './pages/ScholarEase'
import CertificateDashboard from './pages/CertificateDashboard'
import SchemesDashboard from './pages/SchemesDashboard'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="onboarding" element={<ScholarshipDashboard />} />
        <Route path="scholarship" element={<ScholarshipDashboard />} />
        <Route path="certificates" element={<CertificateDashboard />} />
        <Route path="schemes" element={<SchemesDashboard />} />
      </Route>
    </Routes>
  )
}

export default App
