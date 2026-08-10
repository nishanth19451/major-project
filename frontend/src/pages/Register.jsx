import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useMemo, useState } from 'react'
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

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: '', color: 'bg-cream-dark' }

  let score = 0
  if (password.length >= 8) score += 1
  if (password.length >= 12) score += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1
  if (/\d/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password)) score += 1

  if (score <= 2) return { score: 1, label: 'Weak', color: 'bg-red-400' }
  if (score <= 3) return { score: 2, label: 'Fair', color: 'bg-warm' }
  return { score: 3, label: 'Strong', color: 'bg-teal' }
}

export default function Register() {
  const navigate = useNavigate()
  const { register, isLoggedIn, ready } = useAuth()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const strength = useMemo(() => getPasswordStrength(password), [password])

  if (ready && isLoggedIn) {
    return <Navigate to="/dashboard" replace />
  }

  function clearFieldError(key) {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }))
    }
  }

  function validate() {
    const next = {}

    if (!name.trim()) next.name = 'Name is required'
    else if (name.trim().length < 2) next.name = 'Name must be at least 2 characters'

    if (!email.trim()) next.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address'
    }

    if (!password) next.password = 'Password is required'
    else if (password.length < 8) next.password = 'Use at least 8 characters'

    if (!confirmPassword) next.confirmPassword = 'Please confirm your password'
    else if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match'
    }

    if (!agreed) next.agreed = 'You must accept the terms to continue'

    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!validate()) return

    setLoading(true)
    try {
      await new Promise((r) => setTimeout(r, 450))
      await register({ name, email, password })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message || 'Could not create account.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = (hasError) =>
    `w-full rounded-xl border bg-white px-4 py-3 text-base transition-colors placeholder:text-ink-muted/50 focus:border-teal focus:ring-2 focus:ring-teal/20 disabled:opacity-60 ${
      hasError ? 'border-red-300' : 'border-cream-dark'
    }`

  return (
    <div className="relative -mx-4 -my-6 min-h-[calc(100vh-130px)] overflow-hidden sm:-mx-6 lg:-mx-8">
      <div className="absolute inset-0 bg-gradient-to-bl from-warm/10 via-cream to-teal/10" />
      <div className="absolute -right-24 top-16 h-72 w-72 rounded-full bg-teal/10 blur-3xl" />
      <div className="absolute -left-20 bottom-8 h-64 w-64 rounded-full bg-warm/20 blur-3xl" />

      <div className="relative mx-auto flex max-w-5xl flex-col-reverse items-stretch gap-8 px-4 py-10 lg:flex-row lg:items-center lg:gap-12 lg:px-8 lg:py-16">
        {/* form card — first on mobile via flex-col-reverse */}
        <section className="w-full max-w-md shrink-0 lg:max-w-lg">
          <div className="rounded-2xl bg-white p-6 shadow-lg shadow-teal/5 ring-1 ring-cream-dark sm:p-8">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-ink">Create your account</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Free forever. Set up accessibility prefs after signup.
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

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-ink">
                  Full name
                </label>
                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  disabled={loading}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    clearFieldError('name')
                  }}
                  className={inputClass(fieldErrors.name)}
                  placeholder="Alex Morgan"
                />
                {fieldErrors.name && (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-email" className="mb-1.5 block text-sm font-medium text-ink">
                  Email address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  disabled={loading}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    clearFieldError('email')
                  }}
                  className={inputClass(fieldErrors.email)}
                  placeholder="you@school.edu"
                />
                {fieldErrors.email && (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-password" className="mb-1.5 block text-sm font-medium text-ink">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    disabled={loading}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      clearFieldError('password')
                    }}
                    className={`${inputClass(fieldErrors.password)} pr-12`}
                    placeholder="At least 8 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-medium text-ink-muted hover:bg-cream hover:text-ink"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {password && (
                  <div className="mt-2">
                    <div className="flex gap-1">
                      {[1, 2, 3].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${
                            strength.score >= level ? strength.color : 'bg-cream-dark'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      Strength: <span className="font-medium text-ink">{strength.label || '—'}</span>
                    </p>
                  </div>
                )}
                {fieldErrors.password && (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.password}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Confirm password
                </label>
                <input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  disabled={loading}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    clearFieldError('confirmPassword')
                  }}
                  className={inputClass(fieldErrors.confirmPassword)}
                  placeholder="Repeat your password"
                />
                {fieldErrors.confirmPassword && (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.confirmPassword}</p>
                )}
              </div>

              <div>
                <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink-muted">
                  <input
                    type="checkbox"
                    checked={agreed}
                    disabled={loading}
                    onChange={(e) => {
                      setAgreed(e.target.checked)
                      clearFieldError('agreed')
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-cream-dark text-teal focus:ring-teal/30"
                  />
                  <span>
                    I agree to the{' '}
                    <Link to="/about" className="font-medium text-teal-dark hover:underline">
                      terms of use
                    </Link>{' '}
                    and understand my data is stored locally in this demo.
                  </span>
                </label>
                {fieldErrors.agreed && (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.agreed}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal py-3 text-sm font-semibold text-white shadow-md shadow-teal/25 transition hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <Spinner />
                    Creating account…
                  </>
                ) : (
                  'Create account'
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-ink-muted">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-teal-dark no-underline hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </section>

        {/* right panel on desktop */}
        <section className="flex-1 text-left lg:pl-4">
          <p className="inline-flex items-center rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-teal-dark ring-1 ring-teal/20">
            Join ReadEase
          </p>
          <h1 className="mt-4 text-3xl font-semibold leading-tight text-ink sm:text-4xl">
            Start reading with
            <br />
            <span className="text-teal-dark">less friction</span>
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-ink-muted">
            Create an account to save your font choices, track sessions, and pick up
            exactly where you stopped.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {[
              { title: 'Personalised text', desc: 'Spacing & fonts saved to your profile' },
              { title: 'Session history', desc: 'See what you read and for how long' },
              { title: 'Live reader', desc: 'Listen with word-by-word highlighting' },
              { title: 'Progress charts', desc: 'Weekly reading time at a glance' },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl bg-white/70 p-4 ring-1 ring-cream-dark backdrop-blur-sm"
              >
                <p className="font-medium text-ink">{item.title}</p>
                <p className="mt-1 text-sm text-ink-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
