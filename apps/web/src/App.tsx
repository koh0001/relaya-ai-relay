import { useState, useEffect, createContext, useContext } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { ChatScreen } from './pages/ChatScreen'
import { BotSettings } from './pages/BotSettings'
import { JoinPage } from './pages/JoinPage'
import { AdminRegisterPage } from './pages/AdminRegisterPage'
import { SetupPage } from './pages/SetupPage'
import { AdminDashboard } from './pages/AdminDashboard'
import { MasterLogin } from './components/MasterLogin'
import { BotProvider } from './context/BotContext'
import { ToastProvider } from './context/ToastContext'
import { ErrorBoundary } from './components/ErrorBoundary'
import { useAuth } from './hooks/useAuth'
import { relayApi } from './api'
import './styles/app.css'

// Setup status context - now checks for master user instead of admin
interface SetupContextType {
  needsSetup: boolean
  hasMaster: boolean
  canSetup: boolean
  isChecking: boolean
  recheckSetup: () => Promise<void>
}

const SetupContext = createContext<SetupContextType>({
  needsSetup: false,
  hasMaster: false,
  canSetup: false,
  isChecking: true,
  recheckSetup: async () => {},
})

export const useSetupStatus = () => useContext(SetupContext)

function SetupRedirect() {
  const navigate = useNavigate()
  const location = useLocation()
  const { needsSetup, isChecking } = useSetupStatus()

  useEffect(() => {
    // Only redirect if setup is needed and we're not already on the setup or master-login page
    if (!isChecking && needsSetup && location.pathname !== '/setup' && location.pathname !== '/master-login') {
      navigate('/master-login', { replace: true })
    }
  }, [needsSetup, isChecking, navigate, location.pathname])

  return null
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  const { needsSetup, isChecking } = useSetupStatus()

  if (isLoading || isChecking) {
    return (
      <div className="app-loading">
        <span>Loading...</span>
      </div>
    )
  }

  // Redirect to master login if no master exists
  if (needsSetup) {
    return <Navigate to="/master-login" replace />
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin" replace />
  }

  return <>{children}</>
}

function MasterLoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const { recheckSetup } = useSetupStatus()

  const handleLogin = async (token: string) => {
    login(token)
    await recheckSetup()
    navigate('/', { replace: true })
  }

  return <MasterLogin onLogin={handleLogin} />
}

function MainApp() {
  const [showSettings, setShowSettings] = useState(false)

  if (showSettings) {
    return <BotSettings onClose={() => setShowSettings(false)} />
  }

  return (
    <ChatScreen
      onOpenSettings={() => setShowSettings(true)}
    />
  )
}

function SetupProvider({ children }: { children: React.ReactNode }) {
  const [needsSetup, setNeedsSetup] = useState(false)
  const [hasMaster, setHasMaster] = useState(false)
  const [canSetup, setCanSetup] = useState(false)
  const [isChecking, setIsChecking] = useState(true)

  const checkSetupStatus = async () => {
    try {
      // Check master status instead of old setup status
      const masterStatus = await relayApi.getMasterStatus()
      setHasMaster(masterStatus.hasMaster)
      setCanSetup(masterStatus.canSetup)
      setNeedsSetup(!masterStatus.hasMaster)
    } catch {
      // If we can't check, assume setup is complete
      setNeedsSetup(false)
      setHasMaster(true)
      setCanSetup(false)
    } finally {
      setIsChecking(false)
    }
  }

  useEffect(() => {
    checkSetupStatus()
  }, [])

  const recheckSetup = async () => {
    setIsChecking(true)
    await checkSetupStatus()
  }

  return (
    <SetupContext.Provider value={{ needsSetup, hasMaster, canSetup, isChecking, recheckSetup }}>
      {children}
    </SetupContext.Provider>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <SetupProvider>
            <BotProvider>
              <div className="app">
              <SetupRedirect />
              <Routes>
              <Route path="/setup" element={<SetupPage />} />
              <Route path="/master-login" element={<MasterLoginPage />} />
              <Route path="/join/:code" element={<JoinPage />} />
              <Route path="/admin" element={<AdminRegisterPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <MainApp />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>
            </BotProvider>
          </SetupProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
