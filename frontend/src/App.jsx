import { BrowserRouter, Routes, Route } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Home from './pages/Home.jsx'
import About from './pages/About.jsx'
import Activity from './pages/Activity.jsx'
import Dashboard from './pages/Dashboard.jsx'
import DyslexiaAssistance from './pages/DyslexiaAssistance.jsx'
import Help from './pages/Help.jsx'
import Login from './pages/Login.jsx'
import ProfileAndAccessibility from './pages/ProfileAndAccesibility.jsx'
import ProgressDashboard from './pages/ProgressDashboard.jsx'
import RealtimeReader from './pages/RealtimeReader.jsx'
import Register from './pages/Register.jsx'
import TextAssistance from './pages/TextAssistance.jsx'
import EarlyDetection from './pages/EarlyDetection.jsx'
import Assessment from './pages/Assesment.jsx'
import AssessmentResults from './pages/AssesmentResult.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* marketing-style pages — sidebar hidden on home/about */}
        <Route element={<AppLayout showSidebar={false} />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* app pages with sidebar */}
        <Route
          element={
            <ProtectedRoute>
              <AppLayout showSidebar />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/activity" element={<Activity />} />
          <Route path="/dyslexia-assistance" element={<DyslexiaAssistance />} />
          <Route path="/help" element={<Help />} />
          <Route path="/profile-and-accessibility" element={<ProfileAndAccessibility />} />
          <Route path="/progress-dashboard" element={<ProgressDashboard />} />
          <Route path="/realtime-reader" element={<RealtimeReader />} />
          <Route path="/text-assistance" element={<TextAssistance />} />
          <Route path="/early-detection" element={<EarlyDetection />}/>
          <Route path="/assessment" element={<Assessment />}/>
          <Route path="/assessment-results" element={<AssessmentResults />}/>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
