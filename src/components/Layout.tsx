import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { adminMe, getAdminToken, setAdminToken } from '../api'

/** Trạng thái đăng nhập dùng chung (token lưu ở localStorage, cùng trang /admin). */
export function useAuth() {
  const [username, setUsername] = useState<string | null>(null)
  const [checked, setChecked] = useState(() => !getAdminToken())
  useEffect(() => {
    if (!getAdminToken()) return
    adminMe()
      .then((r) => setUsername(r.username))
      .catch(() => { setAdminToken(null); setUsername(null) })
      .finally(() => setChecked(true))
  }, [])
  const logout = () => { setAdminToken(null); setUsername(null); window.location.reload() }
  return { username, checked, logout }
}

export function Brand() {
  return (
    <Link className="nav__brand" to="/">
      <span className="nav__logo" aria-hidden="true">b</span>
      <span>baga<span className="nav__dot">.vn</span></span>
    </Link>
  )
}

export function SiteNav({ username, onLogout }: { username: string | null; onLogout: () => void }) {
  return (
    <header className="nav">
      <div className="nav__inner">
        <Brand />
        <nav className="nav__links" aria-label="Chính">
          <Link to="/#san-pham">Sản phẩm</Link>
          {username ? (
            <>
              <Link to="/nhat-ky">Nhật ký</Link>
              <a href="/admin">Chỉnh sửa</a>
              <button className="nav__btn" onClick={onLogout} title={`Đăng xuất ${username}`}>Đăng xuất</button>
            </>
          ) : (
            <a className="nav__login" href="/admin">Đăng nhập</a>
          )}
        </nav>
      </div>
    </header>
  )
}

export function SiteFooter({ username }: { username: string | null }) {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <Brand />
        <nav className="footer__links" aria-label="Chân trang">
          <Link to="/#san-pham">Sản phẩm</Link>
          {username && <Link to="/nhat-ky">Nhật ký</Link>}
          <a href="/admin">{username ? 'Chỉnh sửa' : 'Đăng nhập'}</a>
        </nav>
        <span className="footer__legal">© {new Date().getFullYear()} baga.vn</span>
      </div>
    </footer>
  )
}

export function Page({ username, onLogout, children }: { username: string | null; onLogout: () => void; children: ReactNode }) {
  return (
    <div className="site">
      <SiteNav username={username} onLogout={onLogout} />
      {children}
      <SiteFooter username={username} />
    </div>
  )
}
