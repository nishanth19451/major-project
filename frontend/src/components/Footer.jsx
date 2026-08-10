import { Link } from 'react-router-dom'

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="mt-auto border-t border-cream-dark bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="max-w-sm text-left">
          <p className="font-semibold text-ink">ReadEase</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            Reading support built with dyslexia-friendly spacing, fonts, and calm colours.
          </p>
        </div>

        <div className="flex flex-wrap gap-8 text-sm">
          <div className="text-left">
            <p className="mb-2 font-medium text-ink">Pages</p>
            <ul className="space-y-1.5 text-ink-muted">
              <li><Link to="/about" className="hover:text-teal-dark">About</Link></li>
              <li><Link to="/help" className="hover:text-teal-dark">Help centre</Link></li>
              <li><Link to="/dyslexia-assistance" className="hover:text-teal-dark">Tools</Link></li>
            </ul>
          </div>
          <div className="text-left">
            <p className="mb-2 font-medium text-ink">Account</p>
            <ul className="space-y-1.5 text-ink-muted">
              <li><Link to="/login" className="hover:text-teal-dark">Log in</Link></li>
              <li><Link to="/register" className="hover:text-teal-dark">Register</Link></li>
              <li><Link to="/profile-and-accessibility" className="hover:text-teal-dark">Accessibility</Link></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-cream-dark px-4 py-4 text-center text-xs text-ink-muted sm:px-6">
        © {year} ReadEase. Made for clearer reading.
      </div>
    </footer>
  )
}
