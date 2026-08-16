import { Router, type Request } from 'express'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'
import { requireAdmin, signToken } from './auth.js'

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
    await prisma.entry.delete({ where: { id } })
    res.json({ ok: true })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to delete entry.' })
  }
})

export default router
