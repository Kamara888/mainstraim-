const BASE = '/api'

async function request(url, options = {}) {
  const token = localStorage.getItem('accessToken')

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  let res = await fetch(`${BASE}${url}`, {
    ...options,
    headers,
    credentials: 'include',
  })

  if (res.status === 401 && url !== '/auth/login' && url !== '/auth/register') {
    const refreshed = await tryRefresh()
    if (refreshed) {
      headers.Authorization = `Bearer ${localStorage.getItem('accessToken')}`
      res = await fetch(`${BASE}${url}`, { ...options, headers, credentials: 'include' })
    } else {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('user')
      window.location.href = '/admin/login'
      throw new Error('Session expired')
    }
  }

  let data
  try {
    data = await res.json()
  } catch {
    if (!res.ok) throw new Error(`Request failed (${res.status})`)
    return null
  }
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`)
  return data
}

async function tryRefresh() {
  try {
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
    if (!res.ok) return false
    const data = await res.json()
    localStorage.setItem('accessToken', data.accessToken)
    localStorage.setItem('user', JSON.stringify(data.user))
    return true
  } catch {
    return false
  }
}

export const api = {
  get: (url) => request(url),
  post: (url, body) => request(url, { method: 'POST', body: JSON.stringify(body) }),
  put: (url, body) => request(url, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (url) => request(url, { method: 'DELETE' }),
}
