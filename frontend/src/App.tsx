import { MotionConfig } from 'motion/react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AudioProvider } from './audio/AudioProvider'
import { AuthProvider } from './auth/AuthContext'
import { AppShellLayout } from './layouts/AppShellLayout'
import { PublicLayout } from './layouts/PublicLayout'
import { AdminChannelPage } from './pages/AdminChannelPage'
import { DiscoverPage } from './pages/DiscoverPage'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { StudioPage } from './pages/StudioPage'
import { UserDashboardPage } from './pages/UserDashboardPage'
import { ThemeProvider } from './theme/ThemeContext'

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <AudioProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                </Route>
                <Route element={<AppShellLayout />}>
                  <Route path="/studio" element={<StudioPage />} />
                  <Route path="/discover" element={<DiscoverPage />} />
                  <Route path="/dashboard" element={<UserDashboardPage />} />
                  <Route path="/admin" element={<AdminChannelPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </AudioProvider>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  )
}

export default App
