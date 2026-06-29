import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-4 p-8 text-center bg-gray-50 dark:bg-gray-950">
      <span className="text-6xl">🔗</span>
      <h1 className="text-2xl font-bold">404</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400">This page doesn't exist</p>
      <Link to="/" className="btn-primary mt-2">Go Home</Link>
    </div>
  )
}
