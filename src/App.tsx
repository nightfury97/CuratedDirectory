import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchCategories, fetchEntries, submitEntry } from './api'
import type { Entry, SubmitPayload } from './types'

const CATEGORY_ORDER = ['Anuranus', 'NightFury', 'Khanh29bk']
const ALL = 'All'

/** Mô tả ngắn cho từng nhóm; nhóm mới chưa khai báo sẽ không có dòng phụ. */
const GROUP_INFO: Record<string, string> = {
  Anuranus: 'Đề tài, phần mềm nghiệp vụ và nền tảng GIS',
  NightFury: 'Công cụ hạ tầng và tiện ích nội bộ',
  Khanh29bk: 'Dự án cá nhân',
}

/* ── Biểu tượng theo loại sản phẩm ─────────────────────────────────── */
const ICONS: Record<string, string> = {
  cube: 'M12 2 3 7v10l9 5 9-5V7l-9-5Z M3 7l9 5 9-5 M12 12v10',
  spark: 'M12 3v4 M12 17v4 M3 12h4 M17 12h4 M6 6l2.5 2.5 M15.5 15.5 18 18 M6 18l2.5-2.5 M15.5 8.5 18 6',
  leaf: 'M12 22V12 M12 12c0-5 3-9 8-10-1 5-4 8-8 10Z M12 15c0-4-3-7-7-8 0 4 3 7 7 8Z',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z M9 4v14 M15 6v14',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z M4 19a2 2 0 0 1 2-2h13',
  cloud: 'M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 18Z',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z M9 12l2 2 4-4',
  building: 'M3 21h18 M5 21V9l7-5 7 5v12 M9 21v-6h6v6',
  pulse: 'M3 12h4l3-8 4 16 3-8h4',
  code: 'M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16',
  db: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Z M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  box: 'M3 9h18v11H3z M5 9l2-5h10l2 5 M8 13v3 M12 13v3 M16 13v3',
  folder: 'M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z',
  chat: 'M4 5h16v11H8l-4 4V5Z M8 9h8 M8 12h5',
  play: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z M10 9l5 3-5 3V9Z',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M3 12h18 M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9Z',
}

const ICON_RULES: [RegExp, string][] = [
  [/\b3d\b|360/, 'cube'],
  [/\bai\b|tri tue|model/, 'spark'],
  [/cay xanh|sinh hoc|itree|son tra/, 'leaf'],
  [/gis|ban do/, 'map'],
  [/han nom|hoc vien|dao tao/, 'book'],
  [/thoi tiet|nong vu/, 'cloud'],
  [/quan khu|nguon luc/, 'shield'],
  [/hanh chinh|di tich|dia phuong/, 'building'],
  [/sensor|champer/, 'pulse'],
  [/database|\bdb\b/, 'db'],
  [/docker/, 'box'],
  [/nas|\bfile\b|seafile/, 'folder'],
  [/\bcode\b/, 'code'],
  [/tro ly/, 'chat'],
  [/phim|nhac|media/, 'play'],
]

const fold = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()

function iconFor(e: Entry): string {
  const hay = fold(`${e.title} ${e.description} ${e.url}`)
  return ICON_RULES.find(([re]) => re.test(hay))?.[1] ?? 'globe'
}

function hueFor(s: string): number {
  let h = 0
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const hues = [250, 200, 165, 140, 25, 330, 290, 55]
  return hues[h % hues.length]
}

function hostOf(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

function Icon({ name, size = 24 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name] ?? ICONS.globe} />
    </svg>
  )
}

function ProductCard({ entry, index }: { entry: Entry; index: number }) {
  const [summary, ...rest] = entry.description.split('\n').map((l) => l.trim()).filter(Boolean)
  const owners = entry.tags.split(',').map((t) => t.trim()).filter(Boolean)
  const hue = hueFor(entry.title)
  const host = hostOf(entry.url)
  const [shot, setShot] = useState(true)
  return (
    <article className="card" style={{ ['--hue' as string]: hue, animationDelay: `${Math.min(index, 12) * 40}ms` }}>
      <a className={`card__cover ${shot ? 'has-shot' : ''}`} href={entry.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
        <span className="card__window">
          <span className="card__chrome">
            <i /><i /><i />
            <span className="card__host">{host}</span>
          </span>
          {shot && (
            <img className="card__shot" src={`/screens/${host}.jpg`} alt="" loading="lazy" decoding="async"
              onError={() => setShot(false)} />
          )}
        </span>
        {!shot && <span className="card__glyph"><Icon name={iconFor(entry)} size={34} /></span>}
      </a>
      <div className="card__body">
        <div className="card__meta">
          <span className="card__group">{entry.category}</span>
          {owners.length > 0 && <span className="card__owner">{owners.join(', ')}</span>}
        </div>
        <h3 className="card__title">
          <a href={entry.url} target="_blank" rel="noopener noreferrer">{entry.title}</a>
        </h3>
        {summary && <p className="card__desc">{summary}</p>}
        {rest.length > 0 && <p className="card__note">{rest.join(' · ')}</p>}
        <a className="card__cta" href={entry.url} target="_blank" rel="noopener noreferrer">
          Mở sản phẩm <span aria-hidden="true">→</span>
        </a>
      </div>
    </article>
  )
}

function App() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [activeCategory, setActiveCategory] = useState(ALL)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<SubmitPayload>({
    title: '', url: '', description: '', category: '', tags: '', submittedBy: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<{ type: 'error' | 'success'; msg: string } | null>(null)
  const formRef = useRef<HTMLElement>(null)

  // Tải toàn bộ một lần; lọc nhóm và tìm kiếm làm ở client (danh mục nhỏ).
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [data, cats] = await Promise.all([fetchEntries(ALL, ''), fetchCategories().catch(() => [])])
      setEntries(data)
      setCategories(cats)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được danh sách sản phẩm')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const counts = useMemo(() => {
    const m: Record<string, number> = {}
    for (const e of entries) m[e.category] = (m[e.category] ?? 0) + 1
    return m
  }, [entries])

  const groups = useMemo(() => {
    const present = Array.from(new Set([...categories, ...Object.keys(counts)])).filter((c) => counts[c])
    const known = CATEGORY_ORDER.filter((c) => present.includes(c))
    return [...known, ...present.filter((c) => !CATEGORY_ORDER.includes(c))]
  }, [categories, counts])

  const visible = useMemo(() => {
    const q = fold(query.trim())
    const rank = (c: string) => { const i = groups.indexOf(c); return i < 0 ? groups.length : i }
    return entries.filter((e) =>
      (activeCategory === ALL || e.category === activeCategory) &&
      (!q || fold(`${e.title} ${e.description} ${e.tags} ${e.url}`).includes(q)))
      .sort((a, b) => rank(a.category) - rank(b.category) || a.title.localeCompare(b.title, 'vi'))
  }, [entries, activeCategory, query, groups])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setSubmitStatus(null)
    try {
      await submitEntry(form)
      setSubmitStatus({ type: 'success', msg: 'Đã gửi, cảm ơn bạn. Sản phẩm sẽ hiện sau khi được duyệt.' })
      setForm({ title: '', url: '', description: '', category: '', tags: '', submittedBy: '' })
      await load()
    } catch (err) {
      setSubmitStatus({ type: 'error', msg: err instanceof Error ? err.message : 'Gửi không thành công' })
    } finally {
      setSubmitting(false)
    }
  }

  const scrollToForm = () => {
    setShowForm(true)
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const setField = (field: keyof SubmitPayload, value: string) => setForm((f) => ({ ...f, [field]: value }))

  return (
    <div className="site">
      <header className="nav">
        <div className="nav__inner">
          <a className="nav__brand" href="/">
            <span className="nav__logo" aria-hidden="true">b</span>
            <span>baga<span className="nav__dot">.vn</span></span>
          </a>
          <nav className="nav__links" aria-label="Chính">
            <a href="#san-pham">Sản phẩm</a>
            <a href="#de-xuat" onClick={(e) => { e.preventDefault(); scrollToForm() }}>Đề xuất</a>
          </nav>
        </div>
      </header>

      <section className="hero">
        <div className="hero__inner">
          <p className="hero__kicker"><span className="hero__pulse" aria-hidden="true" />Đang vận hành</p>
          <h1 className="hero__title">
            Sản phẩm số do <span className="hero__accent">Baga</span> xây dựng
          </h1>
          <p className="hero__lede">
            Phần mềm nghiệp vụ, nền tảng GIS, bản đồ 3D và hệ thống giám sát mà nhóm phát triển và đang chạy thật.
            Bấm vào từng sản phẩm để dùng thử. Dữ liệu trên các trang đều là dữ liệu demo.
          </p>
          <div className="hero__actions">
            <a className="btn btn--primary" href="#san-pham">Xem sản phẩm</a>
            <a className="btn btn--ghost" href="#de-xuat" onClick={(e) => { e.preventDefault(); scrollToForm() }}>
              Đề xuất sản phẩm
            </a>
          </div>
          <dl className="hero__stats">
            <div><dt>Sản phẩm</dt><dd>{loading ? '–' : entries.length}</dd></div>
            <div><dt>Lĩnh vực</dt><dd>{loading ? '–' : new Set(entries.map(iconFor)).size}</dd></div>
            <div><dt>Triển khai</dt><dd>Docker · Cloudflare</dd></div>
          </dl>
        </div>
      </section>

      <main id="san-pham" className="catalog">
        <div className="catalog__head">
          <div>
            <h2 className="catalog__title">Danh mục sản phẩm</h2>
            <p className="catalog__sub">
              {activeCategory === ALL ? (groups.length > 1 ? 'Tất cả sản phẩm của các nhóm' : 'Bấm vào sản phẩm để dùng thử') : GROUP_INFO[activeCategory] ?? activeCategory}
            </p>
          </div>
          <label className="search">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
            </svg>
            <input type="search" placeholder="Tìm sản phẩm…" value={query}
              onChange={(e) => setQuery(e.target.value)} aria-label="Tìm sản phẩm" />
          </label>
        </div>

        {groups.length > 1 && <div className="tabs" role="tablist" aria-label="Lọc theo nhóm">
          {[ALL, ...groups].map((g) => (
            <button key={g} role="tab" aria-selected={activeCategory === g}
              className={`tab ${activeCategory === g ? 'is-active' : ''}`} onClick={() => setActiveCategory(g)}>
              {g === ALL ? 'Tất cả' : g}
              <span className="tab__count">{g === ALL ? entries.length : counts[g] ?? 0}</span>
            </button>
          ))}
        </div>}
        {groups.length <= 1 && <div className="tabs-spacer" />}

        {error && <p className="empty-state">{error}</p>}
        {!error && loading && (
          <div className="grid">{Array.from({ length: 6 }, (_, i) => <div key={i} className="card card--skeleton" />)}</div>
        )}
        {!error && !loading && visible.length === 0 && (
          <p className="empty-state">Không có sản phẩm phù hợp. Thử từ khóa khác hoặc chọn “Tất cả”.</p>
        )}
        {!error && !loading && visible.length > 0 && (
          <div className="grid">
            {visible.map((entry, i) => <ProductCard key={entry.id} entry={entry} index={i} />)}
          </div>
        )}
      </main>

      <section id="de-xuat" className="submit" ref={formRef}>
        <div className="submit__card">
          <div className="submit__head">
            <h2 className="submit__title">Đề xuất thêm sản phẩm</h2>
            <p className="submit__lede">Gửi đường dẫn sản phẩm. Quản trị viên duyệt xong sẽ hiện trong danh mục.</p>
          </div>
          {showForm ? (
            <form className="submit__form" onSubmit={handleSubmit}>
              <div className="submit__row">
                <div className="submit__field">
                  <label htmlFor="title">Tên sản phẩm</label>
                  <input id="title" type="text" required value={form.title}
                    onChange={(e) => setField('title', e.target.value)} placeholder="Ví dụ: GIS Cây xanh" />
                </div>
                <div className="submit__field">
                  <label htmlFor="url">Đường dẫn</label>
                  <input id="url" type="url" required value={form.url}
                    onChange={(e) => setField('url', e.target.value)} placeholder="https://…baga.vn" />
                </div>
              </div>
              <div className="submit__field">
                <label htmlFor="description">Mô tả</label>
                <textarea id="description" required value={form.description}
                  onChange={(e) => setField('description', e.target.value)} placeholder="Một hai câu về sản phẩm làm gì." />
              </div>
              <div className="submit__row">
                <div className="submit__field">
                  <label htmlFor="category">Nhóm</label>
                  <select id="category" required value={form.category}
                    onChange={(e) => setField('category', e.target.value)}>
                    <option value="" disabled>Chọn…</option>
                    {(groups.length ? groups : CATEGORY_ORDER.slice(0, 1)).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="submit__field">
                  <label htmlFor="tags">Người phụ trách</label>
                  <input id="tags" type="text" value={form.tags}
                    onChange={(e) => setField('tags', e.target.value)} placeholder="Tên, cách nhau bằng dấu phẩy" />
                </div>
              </div>
              <div className="submit__field">
                <label htmlFor="submittedBy">Tên người gửi (không bắt buộc)</label>
                <input id="submittedBy" type="text" value={form.submittedBy}
                  onChange={(e) => setField('submittedBy', e.target.value)} />
              </div>
              <div className="submit__actions">
                <button className="btn btn--primary" type="submit" disabled={submitting}>
                  {submitting ? 'Đang gửi…' : 'Gửi đề xuất'}
                </button>
                {submitStatus && <span className={`submit__status is-${submitStatus.type}`}>{submitStatus.msg}</span>}
              </div>
            </form>
          ) : (
            <div className="submit__actions submit__actions--center">
              <button className="btn btn--primary" type="button" onClick={scrollToForm}>Mở biểu mẫu</button>
            </div>
          )}
        </div>
      </section>

      <footer className="footer">
        <div className="footer__inner">
          <a className="nav__brand" href="/">
            <span className="nav__logo" aria-hidden="true">b</span>
            <span>baga<span className="nav__dot">.vn</span></span>
          </a>
          <nav className="footer__links" aria-label="Chân trang">
            <a href="#san-pham">Sản phẩm</a>
            <a href="#de-xuat" onClick={(e) => { e.preventDefault(); scrollToForm() }}>Đề xuất</a>
            <a href="/admin">Quản trị</a>
          </nav>
          <span className="footer__legal">© {new Date().getFullYear()} baga.vn</span>
        </div>
      </footer>
    </div>
  )
}

export default App
