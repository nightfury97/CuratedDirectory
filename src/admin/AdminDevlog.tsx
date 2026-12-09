import { useCallback, useEffect, useState } from 'react'
import { adminCreateDevlog, adminDeleteDevlog, adminFetchDevlog, adminFetchEntries, adminUpdateDevlog } from '../api'
import type { Entry, DevLogRow } from '../types'
import { KIND_LABEL } from '../DevlogPage'

const blank = { entryId: '', title: '', body: '', kind: 'update', version: '', author: '', isPrivate: false }

export default function AdminDevlog() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [logs, setLogs] = useState<DevLogRow[]>([])
  const [form, setForm] = useState(blank)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const [e, l] = await Promise.all([adminFetchEntries('', undefined), adminFetchDevlog()])
      setEntries(e); setLogs(l)
    } catch (err) { setError(err instanceof Error ? err.message : 'Không tải được dữ liệu') }
  }, [])
  useEffect(() => { load() }, [load])

  const titleOf = (id: string) => entries.find((e) => e.id === id)?.title ?? '(sản phẩm đã xóa)'
  const set = (k: keyof typeof blank, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault(); setBusy(true); setError('')
    try {
      if (editingId) await adminUpdateDevlog(editingId, form)
      else await adminCreateDevlog(form)
      setForm(blank); setEditingId(null); setNotice(editingId ? 'Đã lưu nhật ký.' : 'Đã thêm nhật ký.')
      setTimeout(() => setNotice(''), 2500); await load()
    } catch (err) { setError(err instanceof Error ? err.message : 'Lưu không thành công') }
    finally { setBusy(false) }
  }

  const edit = (l: DevLogRow) => {
    setEditingId(l.id)
    setForm({ entryId: l.entryId, title: l.title, body: l.body, kind: l.kind, version: l.version, author: l.author, isPrivate: l.isPrivate })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const remove = async (l: DevLogRow) => {
    if (!window.confirm(`Xóa nhật ký "${l.title}"? Không khôi phục được.`)) return
    await adminDeleteDevlog(l.id); await load()
  }

  return (
    <main className="admin__main">
      <div className="admin__head">
        <h1 className="admin__title">Nhật ký phát triển</h1>
        <p className="admin__lede">Viết tay tại đây, hoặc để AI tự ghi khi phát triển phần mềm (mục có nhãn “tự động”).</p>
      </div>
      {notice && <p className="admin__notice">{notice}</p>}
      {error && <p className="admin__notice">{error}</p>}

      <section className="admin__form">
        <h2 className="admin__form-title">{editingId ? 'Sửa nhật ký' : 'Thêm nhật ký'}</h2>
        <form className="submit__form" onSubmit={submit}>
          <div className="submit__row">
            <div className="submit__field">
              <label htmlFor="dl-entry">Sản phẩm</label>
              <select id="dl-entry" required value={form.entryId} onChange={(e) => set('entryId', e.target.value)}>
                <option value="" disabled>Chọn…</option>
                {entries.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
              </select>
            </div>
            <div className="submit__field">
              <label htmlFor="dl-kind">Loại</label>
              <select id="dl-kind" value={form.kind} onChange={(e) => set('kind', e.target.value)}>
                {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
          <div className="submit__field">
            <label htmlFor="dl-title">Tiêu đề</label>
            <input id="dl-title" required maxLength={200} value={form.title} onChange={(e) => set('title', e.target.value)} />
          </div>
          <div className="submit__field">
            <label htmlFor="dl-body">Nội dung</label>
            <textarea id="dl-body" required maxLength={5000} value={form.body} onChange={(e) => set('body', e.target.value)} />
          </div>
          <div className="submit__row">
            <div className="submit__field">
              <label htmlFor="dl-ver">Phiên bản (không bắt buộc)</label>
              <input id="dl-ver" maxLength={40} value={form.version} onChange={(e) => set('version', e.target.value)} placeholder="v1.2.0" />
            </div>
            <div className="submit__field">
              <label htmlFor="dl-author">Người viết</label>
              <input id="dl-author" maxLength={80} value={form.author} onChange={(e) => set('author', e.target.value)} />
            </div>
          </div>
          <label className="admin-check">
            <input type="checkbox" checked={form.isPrivate} onChange={(e) => set('isPrivate', e.target.checked)} />
            Riêng tư: chỉ người đã đăng nhập mới thấy (tài khoản demo, ghi chú nội bộ)
          </label>
          <div className="submit__actions">
            <button className="submit__btn" type="submit" disabled={busy}>{busy ? 'Đang lưu…' : editingId ? 'Lưu thay đổi' : 'Thêm nhật ký'}</button>
            {editingId && <button type="button" className="admin-btn" onClick={() => { setEditingId(null); setForm(blank) }}>Hủy</button>}
          </div>
        </form>
      </section>

      <div className="admin__table-wrap">
        <table className="admin__table">
          <thead><tr><th>Ngày</th><th>Sản phẩm</th><th>Nội dung</th><th>Nguồn</th><th></th></tr></thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="admin__submitted">{new Date(l.createdAt).toLocaleDateString('vi-VN')}</td>
                <td><span className="entry-row__cat">{titleOf(l.entryId)}</span></td>
                <td>
                  <span className="admin__title">{l.title}</span>
                  <span className="admin__desc">{KIND_LABEL[l.kind] ?? l.kind}{l.version ? ` · ${l.version}` : ''} — {l.body.slice(0, 140)}</span>
                </td>
                <td className="admin__submitted">{l.source === 'ai' ? 'Tự động' : 'Thủ công'}{l.isPrivate ? ' · Riêng tư' : ''}</td>
                <td><div className="admin__actions">
                  <button className="admin-btn" onClick={() => edit(l)}>Sửa</button>
                  <button className="admin-btn admin-btn--danger" onClick={() => remove(l)}>Xóa</button>
                </div></td>
              </tr>
            ))}
            {logs.length === 0 && <tr><td colSpan={5} className="admin__submitted">Chưa có nhật ký nào.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  )
}
