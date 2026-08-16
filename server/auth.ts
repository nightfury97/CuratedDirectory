import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'curated-directory-admin-secret-change-me'

export interface AdminToken {
  id: string
  username: string
}

export function signToken(admin: AdminToken): string {
  return jwt.sign({ id: admin.id, username: admin.username }, JWT_SECRET, {
    expiresIn: '12h',
  })
}

export function verifyToken(token: string): AdminToken | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload
    if (!decoded.id || !decoded.username) return null
    return { id: decoded.id, username: decoded.username }
  } catch {
    return null
  }
}

// Express middleware that guards admin-only routes.
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required.' })
  }
  const token = header.slice('Bearer '.length)
  const admin = verifyToken(token)
  if (!admin) {
    return res.status(401).json({ error: 'Invalid or expired session.' })
  }
  ;(req as Request & { admin?: AdminToken }).admin = admin
  next()
}
