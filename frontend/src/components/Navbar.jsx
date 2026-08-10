import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/help', label: 'Help' },
]

export default function Navbar() {
  const navigate = useNavigate()
  const { isLoggedIn, user, logout } = useAuth()

  return (
    <header className="sticky top-0 z-40 border-b border-cream-dark bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2 no-underline">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal text-lg font-bold text-white">
            R
          </span>
          <span className="text-lg font-semibold text-ink">ReadEase</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {navLinks.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm font-medium no-underline transition-colors ${
                  isActive
                    ? 'bg-teal/10 text-teal-dark'
                    : 'text-ink-muted hover:bg-cream-dark hover:text-ink'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {isLoggedIn ? (
            <>
              <span className="hidden text-sm text-ink-muted sm:block">
                Hi, {user?.name?.split(' ')[0]}
              </span>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white hover:bg-teal-dark"
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  logout()
                  navigate('/login')
                }}
                className="rounded-md px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="hidden rounded-md px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink sm:block"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white hover:bg-teal-dark"
              >
                Get started
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
