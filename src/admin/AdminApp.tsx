import { useEffect, useState } from 'react'
import { adminMe, getAdminToken } from '../api'
import AdminDashboard from './AdminDashboard'
import AdminLogin from './AdminLogin'

export default function AdminApp() {
  const [username, setUsername] = useState<string | null>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const token = getAdminToken()
    if (!token) {
      setChecking(false)
      return
    }
    adminMe()
      .then((res) => setUsername(res.username))
      .catch(() => setUsername(null))
      .finally(() => setChecking(false))
  }, [])

  if (checking) {
    return <div className="admin-login"><p className="empty-state">Checking session…</p></div>
  }

  if (!username) {
    return <AdminLogin onSuccess={() => {
      adminMe().then((res) => setUsername(res.username)).catch(() => setUsername(null))
    }} />
  }

  return <AdminDashboard username={username} onLogout={() => setUsername(null)} />
}
