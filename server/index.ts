import express from 'express'
import cors from 'cors'
import { PrismaClient } from '@prisma/client'
import adminRouter from './admin.js'

const prisma = new PrismaClient()
const app = express()
const PORT = process.env.PORT || 4000

app.use(cors())
app.use(express.json())

// Admin routes (auth-protected)
app.use('/api/admin', adminRouter)

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

// Nhóm không hiện trên trang công khai (vẫn quản lý được trong /admin).
// Đặt PUBLIC_HIDDEN_CATEGORIES="" để hiện lại tất cả.
const HIDDEN_CATEGORIES = (process.env.PUBLIC_HIDDEN_CATEGORIES ?? 'NightFury')
  .split(',').map((c) => c.trim()).filter(Boolean)

// List approved entries with optional category filter and search
app.get('/api/entries', async (req, res) => {
  try {
    const { category, q } = req.query as { category?: string; q?: string }

    const where: Record<string, unknown> = { approved: true }

    where.category = category && category !== 'All'
      ? { equals: category, notIn: HIDDEN_CATEGORIES }
      : { notIn: HIDDEN_CATEGORIES }

    if (q && q.trim()) {
      const term = q.trim()
      where.OR = [
        { title: { contains: term } },
        { description: { contains: term } },
        { tags: { contains: term } },
      ]
    }

    const entries = await prisma.entry.findMany({
      where,
      orderBy: { title: 'asc' },
    })

    res.json(entries)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to load entries' })
  }
})

// Get distinct categories
app.get('/api/categories', async (_req, res) => {
  try {
    const entries = await prisma.entry.findMany({
      where: { approved: true, category: { notIn: HIDDEN_CATEGORIES } },
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    })
    res.json(entries.map((e: { category: string }) => e.category))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to load categories' })
  }
})

// Submit a new entry
app.post('/api/entries', async (req, res) => {
  try {
    const { title, url, description, category, tags, submittedBy } = req.body

    if (!title || !url || !description || !category) {
      return res.status(400).json({ error: 'Title, URL, description, and category are required.' })
    }

    // Basic URL validation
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
      },
    })

    res.status(201).json(entry)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to submit entry' })
  }
})

app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`)
})
