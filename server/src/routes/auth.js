import { Router } from 'express'
import bcrypt from 'bcrypt'
import { z } from 'zod'
import { getOne, runQuery } from '../db.js'
import { signAccessToken, generateRefreshToken, hashToken, getRefreshExpiry } from '../utils/tokens.js'
import { validate } from '../middleware/validate.js'
import { authLimiter } from '../middleware/rateLimit.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()

const registerSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  username: z.string().min(2, 'Username must be at least 2 characters').regex(/^[a-z0-9_]+$/, 'Username: only lowercase letters, numbers, underscores'),
  display_name: z.string().min(1, 'Display name is required'),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, 'Password is required'),
})

router.post('/register', authLimiter, validate(registerSchema), async (req, res) => {
  const { email, password, username, display_name } = req.validated

  const existing = getOne('SELECT id FROM users WHERE email = ? OR username = ?', [email, username])
  if (existing) {
    return res.status(409).json({ error: 'Email or username already taken' })
  }

  const password_hash = await bcrypt.hash(password, 12)

  const info = runQuery(
    'INSERT INTO users (email, password_hash, username, display_name) VALUES (?, ?, ?, ?)',
    [email, password_hash, username, display_name]
  )

  const userId = info.lastInsertRowid
  const accessToken = signAccessToken({ id: userId, username })
  const refreshToken = generateRefreshToken()

  runQuery(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
    [userId, hashToken(refreshToken), getRefreshExpiry()]
  )

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  })

  res.status(201).json({
    accessToken,
    user: { id: userId, username, email, display_name },
  })
})

router.post('/login', authLimiter, validate(loginSchema), async (req, res) => {
  const { email, password } = req.validated

  const user = getOne('SELECT * FROM users WHERE email = ?', [email])
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }

  const valid = await bcrypt.compare(password, user.password_hash)
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }

  const accessToken = signAccessToken({ id: user.id, username: user.username })
  const refreshToken = generateRefreshToken()

  runQuery(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
    [user.id, hashToken(refreshToken), getRefreshExpiry()]
  )

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  })

  res.json({
    accessToken,
    user: { id: user.id, username: user.username, email: user.email, display_name: user.display_name },
  })
})

router.post('/refresh', (req, res) => {
  const token = req.cookies?.refreshToken
  if (!token) {
    return res.status(401).json({ error: 'No refresh token' })
  }

  const hashed = hashToken(token)
  const stored = getOne(
    'SELECT * FROM refresh_tokens WHERE token_hash = ? AND expires_at > datetime("now")',
    [hashed]
  )

  if (!stored) {
    return res.status(401).json({ error: 'Invalid or expired refresh token' })
  }

  runQuery('DELETE FROM refresh_tokens WHERE id = ?', [stored.id])

  const user = getOne('SELECT id, username, email, display_name FROM users WHERE id = ?', [stored.user_id])
  if (!user) {
    return res.status(401).json({ error: 'User not found' })
  }

  const accessToken = signAccessToken({ id: user.id, username: user.username })
  const newRefreshToken = generateRefreshToken()

  runQuery(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
    [user.id, hashToken(newRefreshToken), getRefreshExpiry()]
  )

  res.cookie('refreshToken', newRefreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  })

  res.json({
    accessToken,
    user: { id: user.id, username: user.username, email: user.email, display_name: user.display_name },
  })
})

router.post('/logout', authenticate, (req, res) => {
  const token = req.cookies?.refreshToken
  if (token) {
    const hashed = hashToken(token)
    runQuery('DELETE FROM refresh_tokens WHERE token_hash = ?', [hashed])
  }

  res.clearCookie('refreshToken', { path: '/api/auth' })
  res.json({ message: 'Logged out' })
})

export default router
