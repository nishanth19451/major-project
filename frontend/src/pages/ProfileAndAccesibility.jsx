import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    // placeholder — wire to your auth API
    navigate('/dashboard')
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center text-left">
      <h1 className="text-2xl">Welcome back</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Log in to save sessions and sync your settings.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-cream-dark bg-white px-3 py-2.5 text-base"
            placeholder="you@school.edu"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-cream-dark bg-white px-3 py-2.5 text-base"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-teal py-2.5 text-sm font-medium text-white hover:bg-teal-dark"
        >
          Log in
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        No account yet?{' '}
        <Link to="/register" className="font-medium text-teal-dark underline">
          Register
        </Link>
      </p>
    </div>
  )
}
