import { useState, useEffect, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { api } from '../../api/client'

function Toast({ message, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3000)
    return () => clearTimeout(t)
  }, [onClose])

  return (
    <div className={`fixed bottom-6 right-6 z-50 rounded-xl px-5 py-3 text-sm font-medium shadow-lg animate-fade-in ${
      type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
    }`}>
      {message}
    </div>
  )
}

function LinkForm({ link, onSave, onClose }) {
  const [form, setForm] = useState({
    title: link?.title || '',
    url: link?.url || '',
    icon: link?.icon || 'link',
  })

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      if (link) {
        const updated = await api.put(`/links/${link.id}`, form)
        onSave(updated)
      } else {
        const created = await api.post('/links', form)
        onSave(created)
      }
      onClose()
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-md card animate-fade-in" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-4">{link ? 'Edit Link' : 'Add Link'}</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Title</label>
            <input className="input-field" placeholder="My GitHub" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">URL</label>
            <input className="input-field" placeholder="https://github.com/username" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Icon</label>
            <select className="input-field" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}>
              <option value="link">🔗 Link</option>
              <option value="github">🐙 GitHub</option>
              <option value="twitter">🐦 Twitter / X</option>
              <option value="linkedin">💼 LinkedIn</option>
              <option value="youtube">📺 YouTube</option>
              <option value="instagram">📸 Instagram</option>
              <option value="tiktok">🎵 TikTok</option>
              <option value="globe">🌐 Website</option>
              <option value="email">✉️ Email</option>
              <option value="shop">🛒 Shop</option>
              <option value="music">🎵 Music</option>
              <option value="podcast">🎙️ Podcast</option>
              <option value="blog">📝 Blog</option>
              <option value="sparkles">✨ Project</option>
            </select>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary">{link ? 'Save' : 'Add'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()
  const [links, setLinks] = useState([])
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [toast, setToast] = useState(null)
  const [draggedIndex, setDraggedIndex] = useState(null)

  const showToast = useCallback((msg, type = 'success') => setToast({ message: msg, type }), [])

  useEffect(() => {
    api.get('/links').then(setLinks).catch(() => navigate('/admin/login'))
  }, [navigate])

  async function handleDelete(id) {
    if (!confirm('Delete this link?')) return
    try {
      await api.delete(`/links/${id}`)
      setLinks((prev) => prev.filter((l) => l.id !== id))
      showToast('Link deleted')
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  function handleSave(link) {
    setLinks((prev) => {
      const exists = prev.find((l) => l.id === link.id)
      if (exists) return prev.map((l) => (l.id === link.id ? link : l))
      return [...prev, link]
    })
    showToast(link.title ? 'Link saved' : 'Link added')
  }

  async function handleReorder(links) {
    setLinks(links)
    try {
      await api.put('/links/reorder/update', { ids: links.map((l) => l.id) })
    } catch {}
  }

  function handleDragStart(index) {
    setDraggedIndex(index)
  }

  function handleDragOver(e, index) {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === index) return
    const reordered = [...links]
    const [removed] = reordered.splice(draggedIndex, 1)
    reordered.splice(index, 0, removed)
    setDraggedIndex(index)
    setLinks(reordered)
  }

  function handleDragEnd() {
    if (draggedIndex !== null) {
      handleReorder(links)
      setDraggedIndex(null)
    }
  }

  if (!user) return null

  return (
    <div className="min-h-dvh bg-gray-50 dark:bg-gray-950">
      {/* Topbar */}
      <header className="sticky top-0 z-30 border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 h-14">
          <Link to="/" className="text-lg font-extrabold text-indigo-600">Qoder</Link>
          <div className="flex items-center gap-3">
            <Link to={`/u/${user.username}`} className="text-sm text-gray-500 dark:text-gray-400 hover:text-indigo-500 transition-colors">
              View page
            </Link>
            <Link to="/admin/settings" className="text-sm text-gray-500 dark:text-gray-400 hover:text-indigo-500 transition-colors">
              Settings
            </Link>
            <button onClick={toggle} className="text-lg" title="Toggle theme">
              {dark ? '☀️' : '🌙'}
            </button>
            <button onClick={logout} className="btn-secondary text-xs py-1.5 px-3">Logout</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold">Your Links</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{links.length} link{links.length !== 1 ? 's' : ''}</p>
          </div>
          <button onClick={() => { setEditing(null); setShowForm(true) }} className="btn-primary">
            + Add Link
          </button>
        </div>

        {links.length === 0 ? (
          <div className="card text-center py-12">
            <span className="text-4xl block mb-3">🔗</span>
            <p className="text-gray-500 dark:text-gray-400 text-sm">No links yet. Add your first one!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {links.map((link, index) => (
              <div
                key={link.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
                className={`group flex items-center gap-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 shadow-sm transition-all hover:shadow-md cursor-grab active:cursor-grabbing animate-fade-in ${
                  draggedIndex === index ? 'opacity-50 scale-[1.02]' : ''
                }`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <span className="text-gray-300 dark:text-gray-600 cursor-grab">⠿</span>
                <span className="text-lg flex-shrink-0">{link.icon ? '🔗' : '🔗'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{link.title}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 truncate">{link.url}</p>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => { setEditing(link); setShowForm(true) }}
                    className="rounded-lg p-2 text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors"
                    title="Edit"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDelete(link.id)}
                    className="rounded-lg p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    title="Delete"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 card">
          <p className="text-xs text-gray-400 dark:text-gray-500">
            <strong>Tip:</strong> Drag links to reorder them. Your public page is at{' '}
            <Link to={`/u/${user.username}`} className="text-indigo-500 hover:underline">qoder.app/u/{user.username}</Link>
          </p>
        </div>
      </main>

      {showForm && (
        <LinkForm
          link={editing}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditing(null) }}
        />
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}
