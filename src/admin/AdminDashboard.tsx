import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  adminCreateEntry,
  adminDeleteEntry,
  adminFetchEntries,
  adminSetApproved,
  adminUpdateEntry,
  setAdminToken,
} from '../api'
import type { AdminEntryInput, Entry } from '../types'
import EntryForm from './EntryForm'

type Filter = 'all' | 'approved' | 'pending'

export default function AdminDashboard({ username, onLogout, editId }: { username: string; onLogout: () => void; editId?: string | null }) {
  const openedFromLink = useRef(false)
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<Entry | null>(null)
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const approvedParam = filter === 'all' ? undefined : filter === 'approved' ? 'true' : 'false'
      const data = await adminFetchEntries(query, approvedParam)
      setEntries(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load entries')
    } finally {
      setLoading(false)
    }
  }, [query, filter])

  useEffect(() => {
    load()
  }, [load])

  // Mở sẵn form sửa khi vào từ nút "Sửa" trên thẻ sản phẩm (/admin?edit=<id>)
  useEffect(() => {
    if (!editId || openedFromLink.current) return
    const e = entries.find((x) => x.id === editId)
    if (e) { openedFromLink.current = true; setEditing(e); setCreating(false) }
  }, [entries, editId])

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => load(), 250)
    return () => clearTimeout(t)
  }, [query, load])

  const counts = useMemo(() => {
    const pending = entries.filter((e) => !e.approved).length
    const approved = entries.filter((e) => e.approved).length
    return { total: entries.length, approved, pending }
  }, [entries])

  const flash = (msg: string) => {
    setNotice(msg)
    setTimeout(() => setNotice(''), 2500)
  }

  const handleCreate = async (input: AdminEntryInput) => {
    await adminCreateEntry(input)
    setCreating(false)
    await load()
    flash('Đã tạo sản phẩm.')
  }

  const handleUpdate = async (input: AdminEntryInput) => {
    if (!editing) return
    await adminUpdateEntry(editing.id, input)
    setEditing(null)
    await load()
    flash('Đã lưu thay đổi.')
  }

  const handleToggleApproved = async (entry: Entry) => {
    await adminSetApproved(entry.id, !entry.approved)
    await load()
    flash(entry.approved ? 'Đã chuyển về chờ duyệt (ẩn khỏi trang chủ).' : 'Đã duyệt và hiển thị trên trang chủ.')
  }

  const handleDelete = async (entry: Entry) => {
    if (!window.confirm(`Xóa "${entry.title}" cùng toàn bộ nhật ký của nó? Không khôi phục được.`)) return
    await adminDeleteEntry(entry.id)
    await load()
    flash('Đã xóa sản phẩm.')
  }

  const handleLogout = () => {
    setAdminToken(null)
    onLogout()
  }

  return (
    <div className="admin">
      <header className="admin__bar">
        <div className="admin__bar-inner">
          <span className="admin__brand">baga.vn · Quản trị</span>
          <div className="admin__bar-actions">
            <span className="admin__user">{username}</span>
            <a className="admin__view" href="/">
              Xem trang chủ
            </a>
            <button className="admin-btn admin-btn--ghost" onClick={handleLogout}>
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <main className="admin__main">
        <div className="admin__head">
          <h1 className="admin__title">Quản lý sản phẩm</h1>
          <p className="admin__lede">
            Chỉnh sửa thông tin, ẩn/hiện và xóa sản phẩm hiển thị trên trang chủ.
          </p>
        </div>

        {notice && <p className="admin__notice">{notice}</p>}

        <div className="admin__toolbar">
          <div className="admin__filters" role="tablist" aria-label="Filter entries">
            <button
              className={`filter-bar__cat ${filter === 'all' ? 'is-active' : ''}`}
              onClick={() => setFilter('all')}
            >
              Tất cả ({counts.total})
            </button>
            <button
              className={`filter-bar__cat ${filter === 'approved' ? 'is-active' : ''}`}
              onClick={() => setFilter('approved')}
            >
              Đang hiện ({counts.approved})
            </button>
            <button
              className={`filter-bar__cat ${filter === 'pending' ? 'is-active' : ''}`}
              onClick={() => setFilter('pending')}
            >
              Đang ẩn ({counts.pending})
            </button>
          </div>
          <div className="admin__search">
            <input
              type="search"
              placeholder="Tìm sản phẩm…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search entries"
            />
          </div>
          <button className="submit__btn" onClick={() => { setCreating(true); setEditing(null) }}>
            + Thêm sản phẩm
          </button>
        </div>

        {(creating || editing) && (
          <section className="admin__form">
            <h2 className="admin__form-title">{editing ? 'Chỉnh sửa thông tin sản phẩm' : 'Thêm sản phẩm'}</h2>
            <EntryForm
              initial={editing}
              onSubmit={editing ? handleUpdate : handleCreate}
              onCancel={() => { setCreating(false); setEditing(null) }}
              submitLabel={editing ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
            />
          </section>
        )}

        {error && <p className="empty-state">{error}</p>}
        {!error && loading && <p className="empty-state">Đang tải…</p>}
        {!error && !loading && entries.length === 0 && (
          <p className="empty-state">Không có sản phẩm nào.</p>
        )}

        {!error && !loading && entries.length > 0 && (
          <div className="admin__table-wrap">
            <table className="admin__table">
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>Nhóm</th>
                  <th>Trạng thái</th>
                  <th>Người gửi</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <a className="admin__title" href={entry.url} target="_blank" rel="noopener noreferrer">
                        {entry.title}
                      </a>
                      <span className="admin__desc">{entry.description}</span>
                    </td>
                    <td>
                      <span className="entry-row__cat">{entry.category}</span>
                    </td>
                    <td>
                      <span className={`admin__badge ${entry.approved ? 'is-approved' : 'is-pending'}`}>
                        {entry.approved ? 'Đang hiện' : 'Đang ẩn'}
                      </span>
                    </td>
                    <td className="admin__submitted">{entry.submittedBy || '—'}</td>
                    <td>
                      <div className="admin__actions">
                        <button
                          className="admin-btn"
                          onClick={() => { setEditing(entry); setCreating(false) }}
                        >
                          Sửa
                        </button>
                        <button className="admin-btn" onClick={() => handleToggleApproved(entry)}>
                          {entry.approved ? 'Ẩn' : 'Hiện'}
                        </button>
                        <button className="admin-btn admin-btn--danger" onClick={() => handleDelete(entry)}>
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  )
}
