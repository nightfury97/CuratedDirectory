import { useCallback, useEffect, useMemo, useState } from 'react'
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

export default function AdminDashboard({ username, onLogout }: { username: string; onLogout: () => void }) {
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
    flash('Entry created.')
  }

  const handleUpdate = async (input: AdminEntryInput) => {
    if (!editing) return
    await adminUpdateEntry(editing.id, input)
    setEditing(null)
    await load()
    flash('Entry updated.')
  }

  const handleToggleApproved = async (entry: Entry) => {
    await adminSetApproved(entry.id, !entry.approved)
    await load()
    flash(entry.approved ? 'Entry moved to pending.' : 'Entry approved & published.')
  }

  const handleDelete = async (entry: Entry) => {
    if (!window.confirm(`Delete "${entry.title}"? This cannot be undone.`)) return
    await adminDeleteEntry(entry.id)
    await load()
    flash('Entry deleted.')
  }

  const handleLogout = () => {
    setAdminToken(null)
    onLogout()
  }

  return (
    <div className="admin">
      <header className="admin__bar">
        <div className="admin__bar-inner">
          <span className="admin__brand">The Curated Index · Desk</span>
          <div className="admin__bar-actions">
            <span className="admin__user">{username}</span>
            <a className="admin__view" href="/">
              View index
            </a>
            <button className="admin-btn admin-btn--ghost" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="admin__main">
        <div className="admin__head">
          <h1 className="admin__title">Manage the index</h1>
          <p className="admin__lede">
            Approve submissions, edit entries, and keep the list curated.
          </p>
        </div>

        {notice && <p className="admin__notice">{notice}</p>}

        <div className="admin__toolbar">
          <div className="admin__filters" role="tablist" aria-label="Filter entries">
            <button
              className={`filter-bar__cat ${filter === 'all' ? 'is-active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All ({counts.total})
            </button>
            <button
              className={`filter-bar__cat ${filter === 'approved' ? 'is-active' : ''}`}
              onClick={() => setFilter('approved')}
            >
              Approved ({counts.approved})
            </button>
            <button
              className={`filter-bar__cat ${filter === 'pending' ? 'is-active' : ''}`}
              onClick={() => setFilter('pending')}
            >
              Pending ({counts.pending})
            </button>
          </div>
          <div className="admin__search">
            <input
              type="search"
              placeholder="Search entries…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search entries"
            />
          </div>
          <button className="submit__btn" onClick={() => { setCreating(true); setEditing(null) }}>
            + New entry
          </button>
        </div>

        {(creating || editing) && (
          <section className="admin__form">
            <h2 className="admin__form-title">{editing ? 'Edit entry' : 'New entry'}</h2>
            <EntryForm
              initial={editing}
              onSubmit={editing ? handleUpdate : handleCreate}
              onCancel={() => { setCreating(false); setEditing(null) }}
              submitLabel={editing ? 'Save changes' : 'Create entry'}
            />
          </section>
        )}

        {error && <p className="empty-state">{error}</p>}
        {!error && loading && <p className="empty-state">Loading…</p>}
        {!error && !loading && entries.length === 0 && (
          <p className="empty-state">No entries match this view.</p>
        )}

        {!error && !loading && entries.length > 0 && (
          <div className="admin__table-wrap">
            <table className="admin__table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Submitted by</th>
                  <th>Actions</th>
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
                        {entry.approved ? 'Approved' : 'Pending'}
                      </span>
                    </td>
                    <td className="admin__submitted">{entry.submittedBy || '—'}</td>
                    <td>
                      <div className="admin__actions">
                        <button
                          className="admin-btn"
                          onClick={() => { setEditing(entry); setCreating(false) }}
                        >
                          Edit
                        </button>
                        <button className="admin-btn" onClick={() => handleToggleApproved(entry)}>
                          {entry.approved ? 'Unapprove' : 'Approve'}
                        </button>
                        <button className="admin-btn admin-btn--danger" onClick={() => handleDelete(entry)}>
                          Delete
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
