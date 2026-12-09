import { useState } from 'react'
import type { AdminEntryInput, Entry } from '../types'

const CATEGORY_ORDER = ['Anuranus', 'NightFury', 'Khanh29bk']

interface Props {
  initial?: Entry | null
  onSubmit: (input: AdminEntryInput) => Promise<void>
  onCancel: () => void
  submitLabel: string
}

export default function EntryForm({ initial, onSubmit, onCancel, submitLabel }: Props) {
  const [form, setForm] = useState<AdminEntryInput>({
    title: initial?.title ?? '',
    url: initial?.url ?? '',
    description: initial?.description ?? '',
    category: initial?.category ?? '',
    tags: initial?.tags ?? '',
    submittedBy: initial?.submittedBy ?? '',
    approved: initial?.approved ?? true,
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const setField = (field: keyof AdminEntryInput, value: string | boolean) =>
    setForm((f) => ({ ...f, [field]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await onSubmit(form)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry')
      setSaving(false)
    }
  }

  return (
    <form className="submit__form" onSubmit={handleSubmit}>
      <div className="submit__field">
        <label htmlFor="f-title">Tên sản phẩm</label>
        <input
          id="f-title"
          type="text"
          required
          value={form.title}
          onChange={(e) => setField('title', e.target.value)}
        />
      </div>
      <div className="submit__field">
        <label htmlFor="f-url">Đường dẫn (URL)</label>
        <input
          id="f-url"
          type="url"
          required
          value={form.url}
          onChange={(e) => setField('url', e.target.value)}
        />
      </div>
      <div className="submit__field">
        <label htmlFor="f-description">Mô tả</label>
        <textarea
          id="f-description"
          required
          value={form.description}
          onChange={(e) => setField('description', e.target.value)}
        />
      </div>
      <div className="submit__row">
        <div className="submit__field">
          <label htmlFor="f-category">Nhóm</label>
          <select
            id="f-category"
            required
            value={form.category}
            onChange={(e) => setField('category', e.target.value)}
          >
            <option value="" disabled>
              Choose…
            </option>
            {CATEGORY_ORDER.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="submit__field">
          <label htmlFor="f-tags">Người phụ trách (cách nhau bằng dấu phẩy)</label>
          <input
            id="f-tags"
            type="text"
            value={form.tags}
            onChange={(e) => setField('tags', e.target.value)}
          />
        </div>
      </div>
      <div className="submit__field">
        <label htmlFor="f-submittedBy">Người gửi</label>
        <input
          id="f-submittedBy"
          type="text"
          value={form.submittedBy}
          onChange={(e) => setField('submittedBy', e.target.value)}
        />
      </div>
      <label className="admin-check">
        <input
          type="checkbox"
          checked={form.approved}
          onChange={(e) => setField('approved', e.target.checked)}
        />
        <span>Approved & visible on the public index</span>
      </label>
      {error && <p className="submit__status is-error">{error}</p>}
      <div className="submit__actions">
        <button className="submit__btn" type="submit" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        <button className="admin-btn admin-btn--ghost" type="button" onClick={onCancel}>
          Hủy
        </button>
      </div>
    </form>
  )
}
