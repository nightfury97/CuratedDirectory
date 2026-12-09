import express from 'express'
import cors from 'cors'
import { PrismaClient } from '@prisma/client'
import adminRouter from './admin.js'
import devlogRouter from './devlog.js'
import { hiddenFor, isLoggedIn } from './visibility.js'

const prisma = new PrismaClient()
const app = express()
const PORT = process.env.PORT || 4000

app.use(cors())
app.use(express.json())

// Admin routes (auth-protected)
app.use('/api/admin', adminRouter)
app.use('/api/devlog', devlogRouter)

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

// List approved entries with optional category filter and search
app.get('/api/entries', async (req, res) => {
  try {
    const { category, q } = req.query as { category?: string; q?: string }

    // Khách chỉ thấy sản phẩm đã duyệt; người đã đăng nhập thấy cả sản phẩm đang ẩn.
    const where: Record<string, unknown> = isLoggedIn(req) ? {} : { approved: true }

    const hidden = hiddenFor(req)
    where.category = category && category !== 'All'
      ? { equals: category, notIn: hidden }
      : { notIn: hidden }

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
app.get('/api/categories', async (req, res) => {
  try {
    const entries = await prisma.entry.findMany({
      where: { ...(isLoggedIn(req) ? {} : { approved: true }), category: { notIn: hiddenFor(req) } },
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

// Đề xuất sản phẩm công khai đã bỏ; thêm/sửa sản phẩm qua /api/admin.
app.post('/api/entries', (_req, res) => {
  res.status(410).json({ error: 'Tính năng đề xuất sản phẩm đã đóng.' })
})

app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`)
})
