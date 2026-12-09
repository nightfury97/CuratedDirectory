import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { adminMe, getAdminToken } from '../api'
import AdminDashboard from './AdminDashboard'
import AdminDevlog from './AdminDevlog'
import AdminLogin from './AdminLogin'

export default function AdminApp() {
  const [username, setUsername] = useState<string | null>(null)
  const [checking, setChecking] = useState(true)
  const [params] = useSearchParams()
  const [tab, setTab] = useState<'products' | 'devlog'>(params.get('tab') === 'devlog' ? 'devlog' : 'products')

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
    return <div className="admin-login"><p className="empty-state">Đang kiểm tra phiên đăng nhập…</p></div>
  }

  if (!username) {
    return <AdminLogin onSuccess={() => {
      adminMe().then((res) => setUsername(res.username)).catch(() => setUsername(null))
    }} />
  }

  return (
    <>
      <nav className="admin__tabs" aria-label="Quản trị">
        <button className={`tab ${tab === 'products' ? 'is-active' : ''}`} onClick={() => setTab('products')}>Sản phẩm</button>
        <button className={`tab ${tab === 'devlog' ? 'is-active' : ''}`} onClick={() => setTab('devlog')}>Nhật ký phát triển</button>
      </nav>
      {tab === 'products'
        ? <AdminDashboard username={username} onLogout={() => setUsername(null)} editId={params.get('edit')} />
        : <AdminDevlog />}
    </>
  )
}
