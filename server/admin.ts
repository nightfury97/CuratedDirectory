import { Router, type Request } from 'express'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'
import { requireAdmin, signToken } from './auth.js'
import { cleanLog, findEntry } from './devlog.js'

const prisma = new PrismaClient()
const router = Router()

// Login — issues a JWT on valid credentials.
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' })
    }
    const admin = await prisma.admin.findUnique({ where: { username } })
    if (!admin) {
      return res.status(401).json({ error: 'Invalid credentials.' })
    }
    const ok = await bcrypt.compare(password, admin.passwordHash)
    if (!ok) {
      return res.status(401).json({ error: 'Invalid credentials.' })
    }
    const token = signToken({ id: admin.id, username: admin.username })
    res.json({ token, username: admin.username })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Login failed.' })
  }
})

// Verify the current session.
router.get('/me', requireAdmin, (req, res) => {
  const admin = (req as Request & { admin?: { id: string; username: string } }).admin
  res.json({ username: admin?.username })
})

// List all entries (including unapproved) with optional filters.
router.get('/entries', requireAdmin, async (req, res) => {
  try {
    const { q, approved } = req.query as { q?: string; approved?: string }
    const where: Record<string, unknown> = {}
    if (approved === 'true') where.approved = true
    if (approved === 'false') where.approved = false
    if (q && q.trim()) {
      const term = q.trim()
      where.OR = [
        { title: { contains: term } },
        { description: { contains: term } },
        { tags: { contains: term } },
        { submittedBy: { contains: term } },
      ]
    }
    const entries = await prisma.entry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })
    res.json(entries)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to load entries.' })
  }
})

// Create a new entry (admin-created entries are approved by default).
router.post('/entries', requireAdmin, async (req, res) => {
  try {
    const { title, url, description, category, tags, submittedBy, approved } = req.body
    if (!title || !url || !description || !category) {
      return res.status(400).json({ error: 'Title, URL, description, and category are required.' })
    }
    let parsed: URL
    try {
      parsed = new URL(url)
      if (!/^https?:$/.test(parsed.protocol)) throw new Error('bad protocol')
    } catch {
      return res.status(400).json({ error: 'Please provide a valid http(s) URL.' })
    }
    const entry = await prisma.entry.create({
      data: {
        title: title.trim(),
        url: parsed.toString(),
        description: description.trim(),
        category: category.trim(),
        tags: (tags || '').trim(),
        submittedBy: (submittedBy || '').trim(),
        approved: approved === undefined ? true : Boolean(approved),
      },
    })
    res.status(201).json(entry)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to create entry.' })
  }
})

// Update an entry.
router.patch('/entries/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params
    const { title, url, description, category, tags, submittedBy, approved } = req.body
    const data: Record<string, unknown> = {}
    if (title !== undefined) data.title = String(title).trim()
    if (url !== undefined) {
      let parsed: URL
      try {
        parsed = new URL(String(url))
        if (!/^https?:$/.test(parsed.protocol)) throw new Error('bad protocol')
      } catch {
        return res.status(400).json({ error: 'Please provide a valid http(s) URL.' })
      }
      data.url = parsed.toString()
    }
    if (description !== undefined) data.description = String(description).trim()
    if (category !== undefined) data.category = String(category).trim()
    if (tags !== undefined) data.tags = String(tags).trim()
    if (submittedBy !== undefined) data.submittedBy = String(submittedBy).trim()
    if (approved !== undefined) data.approved = Boolean(approved)

    const entry = await prisma.entry.update({ where: { id }, data })
    res.json(entry)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to update entry.' })
  }
})

// Toggle approval status.
router.post('/entries/:id/approve', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params
    const { approved } = req.body
    const entry = await prisma.entry.update({
      where: { id },
      data: { approved: Boolean(approved) },
    })
    res.json(entry)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to update approval status.' })
  }
})

// Delete an entry.
router.delete('/entries/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params
    await prisma.devLog.deleteMany({ where: { entryId: id } })
    await prisma.entry.delete({ where: { id } })
    res.json({ ok: true })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to delete entry.' })
  }
})

// ── Nhật ký phát triển ────────────────────────────────────────────────
router.get('/devlog', requireAdmin, async (_req, res) => {
  const logs = await prisma.devLog.findMany({ orderBy: { createdAt: 'desc' }, take: 500 })
  res.json(logs)
})

router.post('/devlog', requireAdmin, async (req, res) => {
  try {
    const entry = await findEntry(String(req.body?.entryId ?? req.body?.product ?? ''))
    if (!entry) return res.status(400).json({ error: 'Chọn sản phẩm hợp lệ.' })
    const data = cleanLog(req.body ?? {})
    if (!data.title || !data.body) return res.status(400).json({ error: 'Cần có tiêu đề và nội dung.' })
    const createdAt = req.body?.createdAt ? new Date(String(req.body.createdAt)) : undefined
    const log = await prisma.devLog.create({
      data: { ...data, entryId: entry.id, source: 'manual', isPrivate: Boolean(req.body?.isPrivate), ...(createdAt && !isNaN(+createdAt) ? { createdAt } : {}) },
    })
    res.status(201).json(log)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Không tạo được nhật ký.' })
  }
})

router.patch('/devlog/:id', requireAdmin, async (req, res) => {
  try {
    const data: Record<string, unknown> = {}
    const c = cleanLog(req.body ?? {})
    if (req.body?.title !== undefined) data.title = c.title
    if (req.body?.body !== undefined) data.body = c.body
    if (req.body?.kind !== undefined) data.kind = c.kind
    if (req.body?.version !== undefined) data.version = c.version
    if (req.body?.author !== undefined) data.author = c.author
    if (req.body?.isPrivate !== undefined) data.isPrivate = Boolean(req.body.isPrivate)
    if (req.body?.entryId !== undefined) {
      const entry = await findEntry(String(req.body.entryId))
      if (!entry) return res.status(400).json({ error: 'Sản phẩm không hợp lệ.' })
      data.entryId = entry.id
    }
    res.json(await prisma.devLog.update({ where: { id: req.params.id }, data }))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Không cập nhật được nhật ký.' })
  }
})

router.delete('/devlog/:id', requireAdmin, async (req, res) => {
  try {
    await prisma.devLog.delete({ where: { id: req.params.id } })
    res.json({ ok: true })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Không xóa được nhật ký.' })
  }
})

export default router
