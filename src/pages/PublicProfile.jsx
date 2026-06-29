import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../api/client'

const ICON_MAP = {
  github: '🐙',
  twitter: '🐦',
  linkedin: '💼',
  globe: '🌐',
  sparkles: '✨',
  link: '🔗',
  youtube: '📺',
  instagram: '📸',
  tiktok: '🎵',
  email: '✉️',
  shop: '🛒',
  music: '🎵',
  podcast: '🎙️',
  blog: '📝',
}

export default function PublicProfile() {
  const { username } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loaded, setLoaded] = useState(false)

  const target = username || 'demo'

  useEffect(() => {
    api.get(`/links/public/${target}`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoaded(true))
  }, [target])

  if (!loaded) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-indigo-600 border-t-transparent" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-4 p-8 text-center">
        <span className="text-5xl">🔗</span>
        <h1 className="text-xl font-bold">Profile not found</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">{error || 'No user with that username'}</p>
        <Link to="/admin/login" className="btn-primary mt-2">Create yours</Link>
      </div>
    )
  }

  const { user, links } = data
  const isDark = user.theme === 'dark'

  return (
    <div className={`min-h-dvh ${isDark ? 'bg-gray-950 text-gray-100' : 'bg-gradient-to-b from-indigo-50 via-white to-white text-gray-900'}`}>
      <div className="mx-auto max-w-lg px-4 py-16 sm:py-24">
        {/* Profile Header */}
        <div className="text-center mb-8 animate-fade-in">
          {user.avatar_url ? (
            <img src={user.avatar_url} alt={user.display_name} className="mx-auto h-20 w-20 rounded-full object-cover ring-4 ring-indigo-500/20" />
          ) : (
            <div className="mx-auto h-20 w-20 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center ring-4 ring-indigo-500/20">
              <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                {user.display_name?.charAt(0)?.toUpperCase() || '?'}
              </span>
            </div>
          )}
          <h1 className="mt-4 text-2xl font-bold">{user.display_name}</h1>
          {user.bio && <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">{user.bio}</p>}
        </div>

        {/* Links */}
        <div className="space-y-3">
          {links.map((link, i) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-4 rounded-2xl px-5 py-4 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] animate-fade-in ${
                isDark
                  ? 'bg-gray-800/80 hover:bg-gray-800 border border-gray-700/50'
                  : 'bg-white hover:bg-gray-50 border border-gray-100 shadow-sm hover:shadow-md'
              }`}
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <span className="text-xl flex-shrink-0">{ICON_MAP[link.icon] || ICON_MAP.link}</span>
              <span className="flex-1 text-sm font-medium truncate">{link.title}</span>
              <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-12 text-center">
          <Link to="/admin/login" className="text-xs text-gray-400 hover:text-indigo-500 dark:text-gray-600 dark:hover:text-indigo-400 transition-colors">
            Powered by <span className="font-semibold">Qoder</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
