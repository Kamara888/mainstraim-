import { Router } from 'express'
import { z } from 'zod'
import { getOne, runQuery } from '../db.js'
import { authenticate } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'

const router = Router()

const updateProfileSchema = z.object({
  display_name: z.string().min(1).max(100).optional(),
  bio: z.string().max(500).optional(),
  avatar_url: z.string().max(500).optional(),
  theme: z.enum(['light', 'dark']).optional(),
})

router.get('/me', authenticate, (req, res) => {
  const user = getOne(
    'SELECT id, email, username, display_name, bio, avatar_url, theme FROM users WHERE id = ?',
    [req.user.id]
  )

  if (!user) {
    return res.status(404).json({ error: 'User not found' })
  }

  res.json(user)
})

router.put('/me', authenticate, validate(updateProfileSchema), (req, res) => {
  const updates = req.validated
  const fields = []
  const values = []

  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      fields.push(`${key} = ?`)
      values.push(value)
    }
  }

  if (fields.length === 0) {
    return res.json({ message: 'No changes' })
  }

  fields.push('updated_at = datetime("now")')
  values.push(req.user.id)

  runQuery(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values)

  const user = getOne(
    'SELECT id, email, username, display_name, bio, avatar_url, theme FROM users WHERE id = ?',
    [req.user.id]
  )

  res.json(user)
})

export default router
