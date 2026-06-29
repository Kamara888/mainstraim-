import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { api } from '../../api/client'

export default function Settings() {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()
  const [form, setForm] = useState({ display_name: '', bio: '', avatar_url: '', theme: 'light' })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    api.get('/profile/me')
      .then((u) => setForm({ display_name: u.display_name || '', bio: u.bio || '', avatar_url: u.avatar_url || '', theme: u.theme || 'light' }))
      .catch(() => navigate('/admin/login'))
  }, [navigate])

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      const updated = await api.put('/profile/me', form)
      setForm({ display_name: updated.display_name || '', bio: updated.bio || '', avatar_url: updated.avatar_url || '', theme: updated.theme || 'light' })
      setMessage('Saved!')
    } catch (err) {
      setMessage(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (!user) return null

  return (
    <div className="min-h-dvh bg-gray-50 dark:bg-gray-950">
      <header className="sticky top-0 z-30 border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 h-14">
          <Link to="/" className="text-lg font-extrabold text-indigo-600">Qoder</Link>
          <div className="flex items-center gap-3">
            <Link to="/admin" className="text-sm text-gray-500 dark:text-gray-400 hover:text-indigo-500 transition-colors">
              Dashboard
            </Link>
            <button onClick={toggle} className="text-lg" title="Toggle theme">{dark ? '☀️' : '🌙'}</button>
            <button onClick={logout} className="btn-secondary text-xs py-1.5 px-3">Logout</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-8">
        <h1 className="text-xl font-bold mb-6">Profile Settings</h1>

        <form onSubmit={handleSubmit} className="card space-y-4">
          {message && (
            <div className={`rounded-xl px-4 py-3 text-sm ${message === 'Saved!' ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800'}`}>
              {message}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Display Name</label>
            <input className="input-field" value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Bio</label>
            <textarea className="input-field resize-none" rows={3} maxLength={500} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Tell visitors about yourself..." />
            <p className="mt-1 text-xs text-gray-400">{form.bio.length}/500</p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Avatar URL</label>
            <input className="input-field" placeholder="https://example.com/avatar.jpg" value={form.avatar_url} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Default Theme</label>
            <select className="input-field" value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>

          <div className="pt-2">
            <button type="submit" className="btn-primary w-full" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}
