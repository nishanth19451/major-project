import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const quickLinks = [
  { label: 'Text assistance', to: '/text-assistance', note: 'Format pasted text' },
  { label: 'Live reader', to: '/realtime-reader', note: 'Read aloud with highlight' },
  { label: 'Progress', to: '/progress-dashboard', note: 'Weekly stats' },
]

export default function Dashboard() {
  const { user } = useAuth()
  const firstName = user?.name?.split(' ')[0] || 'there'

  return (
    <div className="mx-auto max-w-5xl text-left">
      <h1 className="text-2xl">Good morning, {firstName}</h1>
      <p className="mt-1 text-ink-muted">Here is where you left off.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-white p-5 ring-1 ring-cream-dark">
          <p className="text-sm text-ink-muted">This week</p>
          <p className="mt-1 text-3xl font-semibold text-ink">2h 14m</p>
          <p className="mt-1 text-xs text-sage">+22 min vs last week</p>
        </div>
        <div className="rounded-xl bg-white p-5 ring-1 ring-cream-dark">
          <p className="text-sm text-ink-muted">Sessions</p>
          <p className="mt-1 text-3xl font-semibold text-ink">7</p>
        </div>
        <div className="rounded-xl bg-white p-5 ring-1 ring-cream-dark">
          <p className="text-sm text-ink-muted">Streak</p>
          <p className="mt-1 text-3xl font-semibold text-ink">3 days</p>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-lg">Jump back in</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {quickLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-xl border border-cream-dark bg-cream/50 p-4 no-underline hover:border-teal/30"
            >
              <p className="font-medium text-ink">{item.label}</p>
              <p className="mt-1 text-sm text-ink-muted">{item.note}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10 rounded-xl bg-white p-5 ring-1 ring-cream-dark">
        <h2 className="text-lg">Continue reading</h2>
        <p className="mt-2 text-ink-muted">
          History essay draft — paused at paragraph 3
        </p>
        <button
          type="button"
          className="mt-4 rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white hover:bg-teal-dark"
        >
          Resume session
        </button>
      </section>
    </div>
  )
}