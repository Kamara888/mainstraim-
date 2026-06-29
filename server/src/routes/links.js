import { Router } from 'express'
import { z } from 'zod'
import { getOne, runQuery } from '../db.js'
import { authenticate } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'

const router = Router()

const createLinkSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  url: z.string().url('Must be a valid URL'),
  icon: z.string().max(50).default('link'),
})

const updateLinkSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  url: z.string().url().optional(),
  icon: z.string().max(50).optional(),
  position: z.number().int().optional(),
})

const reorderSchema = z.object({
  ids: z.array(z.number()),
})

router.get('/', authenticate, (req, res) => {
  const links = runQuery(
    'SELECT * FROM links WHERE user_id = ? ORDER BY position ASC, created_at ASC',
    [req.user.id]
  )
  res.json(links)
})

router.get('/public/:username', (req, res) => {
  const user = getOne(
    'SELECT id, username, display_name, bio, avatar_url, theme FROM users WHERE username = ?',
    [req.params.username]
  )

  if (!user) {
    return res.status(404).json({ error: 'User not found' })
  }

  const links = runQuery(
    'SELECT id, title, url, icon, position FROM links WHERE user_id = ? ORDER BY position ASC, created_at ASC',
    [user.id]
  )

  res.json({ user, links })
})

router.post('/', authenticate, validate(createLinkSchema), (req, res) => {
  const { title, url, icon } = req.validated

  const posRow = getOne(
    'SELECT COALESCE(MAX(position), -1) + 1 as next_pos FROM links WHERE user_id = ?',
    [req.user.id]
  )
  const nextPos = posRow?.next_pos || 0

  const info = runQuery(
    'INSERT INTO links (user_id, title, url, icon, position) VALUES (?, ?, ?, ?, ?)',
    [req.user.id, title, url, icon, nextPos]
  )

  const link = getOne('SELECT * FROM links WHERE id = ?', [info.lastInsertRowid])
  res.status(201).json(link)
})

router.put('/:id', authenticate, validate(updateLinkSchema), (req, res) => {
  const existing = getOne('SELECT * FROM links WHERE id = ? AND user_id = ?', [req.params.id, req.user.id])
  if (!existing) {
    return res.status(404).json({ error: 'Link not found' })
  }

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
    return res.json(existing)
  }

  fields.push('updated_at = datetime("now")')
  values.push(req.params.id, req.user.id)

  runQuery(
    `UPDATE links SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`,
    values
  )

  const link = getOne('SELECT * FROM links WHERE id = ?', [req.params.id])
  res.json(link)
})

router.put('/reorder/update', authenticate, validate(reorderSchema), (req, res) => {
  const { ids } = req.validated

  for (let i = 0; i < ids.length; i++) {
    runQuery(
      'UPDATE links SET position = ?, updated_at = datetime("now") WHERE id = ? AND user_id = ?',
      [i, ids[i], req.user.id]
    )
  }

  res.json({ message: 'Reordered' })
})

router.delete('/:id', authenticate, (req, res) => {
  const info = runQuery('DELETE FROM links WHERE id = ? AND user_id = ?', [req.params.id, req.user.id])
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Link not found' })
  }
  res.json({ message: 'Deleted' })
})

export default router
