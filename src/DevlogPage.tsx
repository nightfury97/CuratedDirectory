import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchDevlog } from './api'
import { Page, useAuth } from './components/Layout'
import type { DevLogItem } from './types'

export const KIND_LABEL: Record<string, string> = {
  feature: 'Tính năng mới', improve: 'Cải tiến', fix: 'Sửa lỗi', infra: 'Hạ tầng', docs: 'Tài liệu', update: 'Cập nhật',
}

const fmt = (iso: string) => new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
const monthKey = (iso: string) => { const d = new Date(iso); return `Tháng ${d.getMonth() + 1}/${d.getFullYear()}` }

export default function DevlogPage() {
  const { username, checked, logout } = useAuth()
  const [params, setParams] = useSearchParams()
  const product = params.get('product') ?? ''
  const [logs, setLogs] = useState<DevLogItem[] | null>(null)
  const [all, setAll] = useState<DevLogItem[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!username) return
    setLogs(null)
    fetchDevlog(product || undefined)
      .then((d) => { setLogs(d); if (!product) setAll(d) })
      .catch((e) => setError(e instanceof Error ? e.message : 'Không tải được nhật ký'))
  }, [product, username])

  const products = useMemo(() => {
    const m = new Map<string, string>()
    for (const l of all) m.set(l.product.host, l.product.title)
    return [...m]
  }, [all])

  const groups = useMemo(() => {
    const g = new Map<string, DevLogItem[]>()
    for (const l of logs ?? []) { const k = monthKey(l.createdAt); g.set(k, [...(g.get(k) ?? []), l]) }
    return [...g]
  }, [logs])

  if (!checked) return <Page username={null} onLogout={logout}><main className="devlog" /></Page>

  if (!username) {
    return (
      <Page username={null} onLogout={logout}>
        <main className="devlog">
          <h1 className="catalog__title">Nhật ký phát triển</h1>
          <p className="empty-state" style={{ marginTop: 'var(--space-lg)' }}>
            Trang này chỉ dành cho người đã đăng nhập.<br />
            <a className="btn btn--primary" href="/admin" style={{ marginTop: 'var(--space-md)' }}>Đăng nhập</a>
          </p>
        </main>
      </Page>
    )
  }

  return (
    <Page username={username} onLogout={logout}>
      <main className="devlog">
        <header className="devlog__head">
          <h1 className="catalog__title">Nhật ký phát triển</h1>
          <p className="catalog__sub">Các thay đổi gần đây của từng sản phẩm, mới nhất ở trên.</p>
        </header>

        {products.length > 1 && (
          <div className="tabs" role="tablist" aria-label="Lọc theo sản phẩm">
            <button className={`tab ${!product ? 'is-active' : ''}`} onClick={() => setParams({})}>Tất cả</button>
            {products.map(([host, title]) => (
              <button key={host} className={`tab ${product === host ? 'is-active' : ''}`} onClick={() => setParams({ product: host })}>{title}</button>
            ))}
          </div>
        )}

        {error && <p className="empty-state">{error}</p>}
        {!error && logs === null && <p className="empty-state">Đang tải…</p>}
        {!error && logs?.length === 0 && <p className="empty-state">Chưa có nhật ký nào.</p>}

        {groups.map(([month, items]) => (
          <section key={month} className="devlog__month">
            <h2 className="devlog__monthname">{month}</h2>
            <ol className="devlog__list">
              {items.map((l) => (
                <li key={l.id} className="log">
                  <div className="log__meta">
                    <time dateTime={l.createdAt}>{fmt(l.createdAt)}</time>
                    <span className={`log__kind is-${l.kind}`}>{KIND_LABEL[l.kind] ?? l.kind}</span>
                    {l.isPrivate && <span className="log__kind is-private">Riêng tư</span>}
                  </div>
                  <div className="log__main">
                    <p className="log__product">
                      <Link to={`/nhat-ky?product=${l.product.host}`}>{l.product.title}</Link>
                      {l.version && <span className="log__version">{l.version}</span>}
                    </p>
                    <h3 className="log__title">{l.title}</h3>
                    <p className="log__body">{l.body}</p>
                    {l.author && <p className="log__author">{l.author}{l.source === 'ai' ? ' · tự động' : ''}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </main>
    </Page>
  )
}
