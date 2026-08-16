import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchCategories, fetchEntries, submitEntry } from './api'
import type { Entry, SubmitPayload } from './types'

const CATEGORY_ORDER = ['Reference', 'Tools', 'Inspiration', 'Reading', 'News']

function App() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [activeCategory, setActiveCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Submit form state
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<SubmitPayload>({
    title: '',
    url: '',
    description: '',
    category: '',
    tags: '',
    submittedBy: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<{ type: 'error' | 'success'; msg: string } | null>(null)
  const formRef = useRef<HTMLDivElement>(null)

  const loadCategories = useCallback(async () => {
    try {
      const cats = await fetchCategories()
      setCategories(cats)
    } catch {
      // non-fatal
    }
  }, [])

  const loadEntries = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchEntries(activeCategory, query)
      setEntries(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load entries')
    } finally {
      setLoading(false)
    }
  }, [activeCategory, query])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  useEffect(() => {
    loadEntries()
  }, [loadEntries])

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => loadEntries(), 250)
    return () => clearTimeout(t)
  }, [query, loadEntries])

  const sortedCategories = useMemo(() => {
    const known = CATEGORY_ORDER.filter((c) => categories.includes(c))
    const rest = categories.filter((c) => !CATEGORY_ORDER.includes(c))
    return [...known, ...rest]
  }, [categories])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setSubmitStatus(null)
    try {
      await submitEntry(form)
      setSubmitStatus({ type: 'success', msg: 'Entry submitted — thank you.' })
      setForm({ title: '', url: '', description: '', category: '', tags: '', submittedBy: '' })
      await loadEntries()
      await loadCategories()
    } catch (err) {
      setSubmitStatus({
        type: 'error',
        msg: err instanceof Error ? err.message : 'Failed to submit entry',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const scrollToForm = () => {
    setShowForm(true)
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  const setField = (field: keyof SubmitPayload, value: string) =>
    setForm((f) => ({ ...f, [field]: value }))

  return (
    <div className="min-h-screen">
      {/* Masthead nav (N6) */}
      <header className="masthead">
        <div className="masthead__issue">The Curated Index · Vol. I · Est. 2026</div>
        <h1 className="masthead__wordmark">
          The Curated <em>Index</em>
        </h1>
        <nav className="masthead__links" aria-label="Primary">
          <a href="#directory">Directory</a>
          <a href="#submit" onClick={(e) => { e.preventDefault(); scrollToForm() }}>
            Submit
          </a>
        </nav>
      </header>

      {/* Index intro */}
      <section className="index-intro">
        <p className="index-intro__kicker">A hand-picked index</p>
        <h2 className="index-intro__title">Tools, sites, and reading, chosen with care.</h2>
        <p className="index-intro__lede">
          No feeds, no algorithms, no noise. A short list of things we keep coming back to —
          reference, tools, inspiration, and long-form reading worth your time.
        </p>
      </section>

      {/* Filter bar */}
      <div className="filter-bar">
        <div className="filter-bar__inner">
          <div className="filter-bar__cats" role="tablist" aria-label="Filter by category">
            <button
              className={`filter-bar__cat ${activeCategory === 'All' ? 'is-active' : ''}`}
              onClick={() => setActiveCategory('All')}
            >
              All
            </button>
            {sortedCategories.map((cat) => (
              <button
                key={cat}
                className={`filter-bar__cat ${activeCategory === cat ? 'is-active' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="filter-bar__search">
            <input
              type="search"
              placeholder="Search the index…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search entries"
            />
            <span className="filter-bar__count">
              {loading ? '…' : `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}`}
            </span>
          </div>
        </div>
      </div>

      {/* Directory list (Index-First) */}
      <main id="directory" className="directory">
        {error && <p className="empty-state">{error}</p>}
        {!error && loading && <p className="empty-state">Loading the index…</p>}
        {!error && !loading && entries.length === 0 && (
          <p className="empty-state">Nothing here yet — try a different filter or search.</p>
        )}
        {!error && !loading && entries.length > 0 && (
          <div className="directory__list">
            {entries.map((entry, i) => (
              <article className="entry-row" key={entry.id}>
                <span className="entry-row__index">{String(i + 1).padStart(2, '0')}</span>
                <div className="entry-row__body">
                  <h3 className="entry-row__title">
                    <a href={entry.url} target="_blank" rel="noopener noreferrer">
                      {entry.title}
                    </a>
                  </h3>
                  <p className="entry-row__desc">{entry.description}</p>
                  <div className="entry-row__meta">
                    <span className="entry-row__cat">{entry.category}</span>
                    {entry.tags && (
                      <span className="entry-row__tags">
                        {entry.tags.split(',').map((t) => t.trim()).filter(Boolean).join(' · ')}
                      </span>
                    )}
                  </div>
                </div>
                <a
                  className="entry-row__arrow"
                  href={entry.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${entry.title}`}
                >
                  ↗
                </a>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* Submit form */}
      <section id="submit" className="submit" ref={formRef}>
        <div className="submit__head">
          <h2 className="submit__title">Suggest an entry</h2>
          <p className="submit__lede">
            Know something that belongs in the index? Send it our way — we review every
            suggestion by hand.
          </p>
        </div>
        {showForm ? (
          <form className="submit__form" onSubmit={handleSubmit}>
            <div className="submit__field">
              <label htmlFor="title">Title</label>
              <input
                id="title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setField('title', e.target.value)}
                placeholder="The name of the resource"
              />
            </div>
            <div className="submit__field">
              <label htmlFor="url">URL</label>
              <input
                id="url"
                type="url"
                required
                value={form.url}
                onChange={(e) => setField('url', e.target.value)}
                placeholder="https://example.com"
              />
            </div>
            <div className="submit__field">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                required
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="One or two sentences on why it belongs here."
              />
            </div>
            <div className="submit__row">
              <div className="submit__field">
                <label htmlFor="category">Category</label>
                <select
                  id="category"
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
                <label htmlFor="tags">Tags (comma-separated)</label>
                <input
                  id="tags"
                  type="text"
                  value={form.tags}
                  onChange={(e) => setField('tags', e.target.value)}
                  placeholder="design, tools, reference"
                />
              </div>
            </div>
            <div className="submit__field">
              <label htmlFor="submittedBy">Your name (optional)</label>
              <input
                id="submittedBy"
                type="text"
                value={form.submittedBy}
                onChange={(e) => setField('submittedBy', e.target.value)}
                placeholder="How should we credit you?"
              />
            </div>
            <div className="submit__actions">
              <button className="submit__btn" type="submit" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit entry'}
              </button>
              {submitStatus && (
                <span className={`submit__status is-${submitStatus.type}`}>
                  {submitStatus.msg}
                </span>
              )}
            </div>
          </form>
        ) : (
          <div className="submit__actions" style={{ justifyContent: 'center' }}>
            <button className="submit__btn" type="button" onClick={scrollToForm}>
              Open the form
            </button>
          </div>
        )}
      </section>

      {/* Footer (Ft1) */}
      <footer className="footer">
        <div className="footer__inner">
          <span className="footer__wordmark">The Curated Index</span>
          <span className="footer__tagline">Chosen by hand, kept by habit.</span>
          <nav className="footer__links" aria-label="Footer">
            <a href="#directory">Directory</a>
            <a href="#submit" onClick={(e) => { e.preventDefault(); scrollToForm() }}>
              Submit
            </a>
            <a href="/admin">Admin</a>
          </nav>
        </div>
        <div className="footer__legal">
          © {new Date().getFullYear()} The Curated Index · Set in Newsreader & Source Serif 4
        </div>
      </footer>
    </div>
  )
}

export default App
