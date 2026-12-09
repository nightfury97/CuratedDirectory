import type { Request } from 'express'
import { verifyToken } from './auth.js'

/** Nhóm chỉ hiện cho người đã đăng nhập. Đặt PUBLIC_HIDDEN_CATEGORIES="" để hiện cho mọi người. */
export const HIDDEN_CATEGORIES = (process.env.PUBLIC_HIDDEN_CATEGORIES ?? 'NightFury')
  .split(',').map((c) => c.trim()).filter(Boolean)

export function isLoggedIn(req: Request): boolean {
  const h = req.headers.authorization
  return !!h && h.startsWith('Bearer ') && verifyToken(h.slice(7)) !== null
}

/** Danh sách nhóm bị ẩn với request này (rỗng nếu đã đăng nhập). */
export function hiddenFor(req: Request): string[] {
  return isLoggedIn(req) ? [] : HIDDEN_CATEGORIES
}
