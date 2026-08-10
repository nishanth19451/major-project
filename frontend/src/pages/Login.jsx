import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'

function Spinner() {
  return (
    <svg
      className="h-5 w-5 animate-spin text-white"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, isLoggedIn, ready } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const redirectTo = location.state?.from || '/dashboard'

  useEffect(() => {
    const saved = localStorage.getItem('readease_remember_email')
    if (saved) setEmail(saved)
  }, [])

  if (ready && isLoggedIn) {
    return <Navigate to={redirectTo} replace />
  }

  function validate() {
    const next = {}
    if (!email.trim()) next.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address'
    }
    if (!password) next.password = 'Password is required'
    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!validate()) return

    setLoading(true)
    try {
      await new Promise((r) => setTimeout(r, 400))
      await login(email, password)

      if (remember) {
        localStorage.setItem('readease_remember_email', email.trim().toLowerCase())
      } else {
        localStorage.removeItem('readease_remember_email')
      }

      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err.message || 'Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  function fillDemo() {
    setEmail('demo@readease.app')
    setPassword('demo1234')
    setFieldErrors({})
    setError('')
  }

  return (
    <div className="relative -mx-4 -my-6 min-h-[calc(100vh-130px)] overflow-hidden sm:-mx-6 lg:-mx-8">
      <div className="absolute inset-0 bg-gradient-to-br from-teal/10 via-cream to-warm/10" />
      <div className="absolute -left-20 top-10 h-64 w-64 rounded-full bg-teal/10 blur-3xl" />
      <div className="absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-warm/15 blur-3xl" />

      <div className="relative mx-auto flex max-w-5xl flex-col items-stretch gap-8 px-4 py-10 lg:flex-row lg:items-center lg:gap-12 lg:px-8 lg:py-16">
        {/* left panel */}
        <section className="flex-1 text-left lg:pr-4">
          <p className="inline-flex items-center rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-teal-dark ring-1 ring-teal/20">
            Secure sign in
          </p>
          <h1 className="mt-4 text-3xl font-semibold leading-tight text-ink sm:text-4xl">
            Pick up reading
            <br />
            <span className="text-teal-dark">where you left off</span>
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-ink-muted">
            Log in to sync your accessibility settings, saved sessions, and weekly
            progress across devices.
          </p>

          <ul className="mt-8 space-y-3 text-sm text-ink-muted">
            {[
              'Dyslexia-friendly fonts & spacing saved to your profile',
              'Resume text sessions from the dashboard',
              'Track reading time on the progress page',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal/15 text-xs text-teal-dark">
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>
        </section>

        {/* form card */}
        <section className="w-full max-w-md shrink-0">
          <div className="rounded-2xl bg-white p-6 shadow-lg shadow-teal/5 ring-1 ring-cream-dark sm:p-8">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-ink">Welcome back</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Enter your details below to continue.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink">
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  disabled={loading}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }))
                  }}
                  className={`w-full rounded-xl border bg-white px-4 py-3 text-base transition-colors placeholder:text-ink-muted/50 focus:border-teal focus:ring-2 focus:ring-teal/20 disabled:opacity-60 ${
                    fieldErrors.email ? 'border-red-300' : 'border-cream-dark'
                  }`}
                  placeholder="you@school.edu"
                />
                {fieldErrors.email && (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="password" className="text-sm font-medium text-ink">
                    Password
                  </label>
                  <button
                    type="button"
                    className="text-xs font-medium text-teal-dark hover:underline"
                    onClick={() => setError('Password reset is not wired yet — use the demo account below.')}
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    disabled={loading}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }))
                    }}
                    className={`w-full rounded-xl border bg-white py-3 pl-4 pr-12 text-base transition-colors focus:border-teal focus:ring-2 focus:ring-teal/20 disabled:opacity-60 ${
                      fieldErrors.password ? 'border-red-300' : 'border-cream-dark'
                    }`}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-medium text-ink-muted hover:bg-cream hover:text-ink"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.password}</p>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-muted">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-cream-dark text-teal focus:ring-teal/30"
                />
                Remember my email on this device
              </label>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal py-3 text-sm font-semibold text-white shadow-md shadow-teal/25 transition hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <Spinner />
                    Signing in…
                  </>
                ) : (
                  'Sign in'
                )}
              </button>
            </form>

            <div className="mt-6 rounded-xl bg-cream/80 p-4 text-sm ring-1 ring-cream-dark">
              <p className="font-medium text-ink">Try the demo account</p>
              <p className="mt-1 text-ink-muted">
                <span className="font-mono text-xs">demo@readease.app</span>
                {' · '}
                <span className="font-mono text-xs">demo1234</span>
              </p>
              <button
                type="button"
                onClick={fillDemo}
                className="mt-3 text-sm font-medium text-teal-dark hover:underline"
              >
                Fill demo credentials
              </button>
            </div>

            <p className="mt-6 text-center text-sm text-ink-muted">
              New here?{' '}
              <Link
                to="/register"
                className="font-semibold text-teal-dark no-underline hover:underline"
              >
                Create a free account
              </Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
