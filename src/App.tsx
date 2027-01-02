import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ServiceWorkerRegistration } from './components/ServiceWorkerRegistration'
import { Layout } from './components/Layout'
import { RequireAuth } from './components/RequireAuth'
import { PreferencesProvider } from './components/PreferencesProvider'
import { AuthProvider } from './lib/auth/AuthProvider'
import { AccountPage } from './pages/AccountPage'
import { AddSongPage } from './pages/AddSongPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { PerformPage } from './pages/PerformPage'
import { CreateSetlistPage } from './pages/CreateSetlistPage'
import { SetlistDetailPage } from './pages/SetlistDetailPage'
import { SetlistsPage } from './pages/SetlistsPage'
import { SongLibraryPage } from './pages/SongLibraryPage'
import { EditSongPage } from './pages/EditSongPage'
import { AdminChurchesPage } from './pages/AdminChurchesPage'
import { AdminUsersPage } from './pages/AdminUsersPage'
import { AdminUsageReportPage } from './pages/AdminUsageReportPage'
import { SongPage } from './pages/SongPage'
import { PadsPage } from './pages/PadsPage'
import { MetronomePage } from './pages/MetronomePage'
export default function App() {
  return (
    <AuthProvider>
      <PreferencesProvider>
        <BrowserRouter>
          <ServiceWorkerRegistration />
          <Routes>
            <Route element={<Layout />}>
              <Route path="login" element={<LoginPage />} />
              <Route element={<RequireAuth />}>
                <Route index element={<HomePage />} />
                <Route path="songs" element={<SongLibraryPage />} />
                <Route path="songs/new" element={<AddSongPage />} />
                <Route path="songs/:songId/edit" element={<EditSongPage />} />
                <Route path="songs/:songId" element={<SongPage />} />
                <Route path="add" element={<Navigate to="/songs/new" replace />} />
                <Route path="pads" element={<PadsPage />} />
                <Route path="metronome" element={<MetronomePage />} />
                <Route path="setlists" element={<SetlistsPage />} />
                <Route path="setlists/new" element={<CreateSetlistPage />} />
                <Route path="setlists/:setlistId" element={<SetlistDetailPage />} />
                <Route path="account" element={<AccountPage />} />
                <Route path="admin/users" element={<AdminUsersPage />} />
                <Route path="admin/usage" element={<AdminUsageReportPage />} />
                <Route path="admin/churches" element={<AdminChurchesPage />} />
              </Route>
            </Route>
            <Route path="perform/:songId" element={<PerformPage />} />
          </Routes>
        </BrowserRouter>
      </PreferencesProvider>
    </AuthProvider>
  )
}