import { Router, type Request } from 'express'
import { timingSafeEqual } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import { hiddenFor, isLoggedIn } from './visibility.js'

const prisma = new PrismaClient()
const router = Router()

export const KINDS = ['feature', 'improve', 'fix', 'infra', 'docs', 'update'] as const

const fold = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim()

function hostOf(url: string): string {
  try { return new URL(url).host } catch { return url }
}

/** Tìm sản phẩm theo id, tên miền (vd. hannom.baga.vn) hoặc tên. */
export async function findEntry(ref: string) {
  const all = await prisma.entry.findMany()
  const k = fold(ref)
  return (
    all.find((e) => e.id === ref) ??
    all.find((e) => fold(hostOf(e.url)) === k) ??
    all.find((e) => fold(e.title) === k) ??
    null
  )
}

export function cleanLog(body: Record<string, unknown>) {
  const title = String(body.title ?? '').trim().slice(0, 200)
  const text = String(body.body ?? '').trim().slice(0, 5000)
  const kind = KINDS.includes(String(body.kind) as (typeof KINDS)[number]) ? String(body.kind) : 'update'
  const version = String(body.version ?? '').trim().slice(0, 40)
  const author = String(body.author ?? '').trim().slice(0, 80)
  return { title, body: text, kind, version, author }
}

// ── Đọc nhật ký: chỉ người đã đăng nhập ──────────────────────────────────────────────
router.get('/', async (req, res) => {
  if (!isLoggedIn(req)) return res.status(401).json({ error: 'Cần đăng nhập để xem nhật ký phát triển.' })
  try {
    const { product } = req.query as { product?: string }
    const hidden = hiddenFor(req)
    const entries = await prisma.entry.findMany({
      where: { category: { notIn: hidden } },  // đã đăng nhập nên thấy cả sản phẩm đang ẩn
    })
    const byId = new Map(entries.map((e) => [e.id, e]))
    let ids = [...byId.keys()]
    if (product) {
      const e = await findEntry(product)
      ids = e && byId.has(e.id) ? [e.id] : []
    }
    const logs = ids.length
      ? await prisma.devLog.findMany({
          where: { entryId: { in: ids }, ...(isLoggedIn(req) ? {} : { isPrivate: false }) },
          orderBy: { createdAt: 'desc' },
          take: 200,
        })
      : []
    res.json(
      logs.map((l) => {
        const e = byId.get(l.entryId)!
        return { ...l, product: { id: e.id, title: e.title, url: e.url, host: hostOf(e.url), category: e.category } }
      }),
    )
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Không tải được nhật ký.' })
  }
})

// ── AI / script: ghi nhật ký bằng token riêng (DEVLOG_API_TOKEN) ───────
function requireIngestToken(req: Request, res: import('express').Response, next: import('express').NextFunction) {
  const expected = process.env.DEVLOG_API_TOKEN
  if (!expected) return res.status(503).json({ error: 'DEVLOG_API_TOKEN chưa được cấu hình.' })
  const h = req.headers.authorization ?? ''
  const got = h.startsWith('Bearer ') ? h.slice(7) : ''
  const a = Buffer.from(got), b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return res.status(401).json({ error: 'Token không hợp lệ.' })
  next()
}

router.get('/ingest/products', requireIngestToken, async (_req, res) => {
  const all = await prisma.entry.findMany({ orderBy: { title: 'asc' } })
  res.json(all.map((e) => ({ id: e.id, title: e.title, host: hostOf(e.url), category: e.category })))
})

router.get('/ingest/recent', requireIngestToken, async (req, res) => {
  const ref = String(req.query.product ?? '').trim()
  const entry = ref ? await findEntry(ref) : null
  if (ref && !entry) return res.status(404).json({ error: `Không tìm thấy sản phẩm "${ref}".` })
  const logs = await prisma.devLog.findMany({
    where: entry ? { entryId: entry.id } : {},
    orderBy: { createdAt: 'desc' },
    take: 10,
  })
  res.json(logs.map((l) => ({ createdAt: l.createdAt, kind: l.kind, version: l.version, title: l.title, source: l.source })))
})

router.post('/ingest', requireIngestToken, async (req, res) => {
  try {
    const ref = String(req.body?.product ?? '').trim()
    if (!ref) return res.status(400).json({ error: 'Thiếu "product" (tên miền, tên hoặc id sản phẩm).' })
    const entry = await findEntry(ref)
    if (!entry) {
      const all = await prisma.entry.findMany({ orderBy: { title: 'asc' } })
      return res.status(404).json({
        error: `Không tìm thấy sản phẩm "${ref}".`,
        products: all.map((e) => hostOf(e.url)),
      })
    }
    const data = cleanLog(req.body ?? {})
    if (!data.title || !data.body) return res.status(400).json({ error: 'Cần có "title" và "body".' })
    const log = await prisma.devLog.create({
      data: { ...data, entryId: entry.id, author: data.author || 'AI', source: 'ai' },
    })
    res.status(201).json({ id: log.id, product: entry.title })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Không ghi được nhật ký.' })
  }
})

export default router
