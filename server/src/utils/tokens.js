import jwt from 'jsonwebtoken'
import crypto from 'crypto'

const ACCESS_EXPIRY = '15m'
const REFRESH_EXPIRY_DAYS = 7

export function signAccessToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: ACCESS_EXPIRY,
  })
}

export function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET, {
    algorithms: ['HS256'],
  })
}

export function generateRefreshToken() {
  return crypto.randomBytes(64).toString('hex')
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export function getRefreshExpiry() {
  const date = new Date()
  date.setDate(date.getDate() + REFRESH_EXPIRY_DAYS)
  return date.toISOString()
}
