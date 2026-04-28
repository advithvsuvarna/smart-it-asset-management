import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Assets from './pages/Assets'
import Software from './pages/Software'
import Licenses from './pages/Licenses'
import Vendors from './pages/Vendors'
import Tickets from './pages/Tickets'
import Reports from './pages/Reports'
import EmailNotifications from './pages/EmailNotifications'
import MyAssets from './pages/MyAssets'
import MyLicenses from './pages/MyLicenses'

function PrivateRoute({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" />
}

function App() {
  return (
    <Router>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<Dashboard />} />
          <Route path="assets" element={<Assets />} />
          <Route path="software" element={<Software />} />
          <Route path="licenses" element={<Licenses />} />
          <Route path="vendors" element={<Vendors />} />
          <Route path="tickets" element={<Tickets />} />
          <Route path="reports" element={<Reports />} />
          <Route path="email-notifications" element={<EmailNotifications />} />
          <Route path="my-assets" element={<MyAssets />} />
          <Route path="my-licenses" element={<MyLicenses />} />
        </Route>
      </Routes>
    </Router>
  )
}

export default App
