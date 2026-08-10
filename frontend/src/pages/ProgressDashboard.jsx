const weeklyData = [
  { day: 'Mon', minutes: 25 },
  { day: 'Tue', minutes: 40 },
  { day: 'Wed', minutes: 15 },
  { day: 'Thu', minutes: 32 },
  { day: 'Fri', minutes: 28 },
  { day: 'Sat', minutes: 10 },
  { day: 'Sun', minutes: 24 },
]

const maxMinutes = Math.max(...weeklyData.map((d) => d.minutes))

export default function ProgressDashboard() {
  const total = weeklyData.reduce((sum, d) => sum + d.minutes, 0)

  return (
    <div className="mx-auto max-w-4xl text-left">
      <h1 className="text-2xl">Progress</h1>
      <p className="mt-1 text-ink-muted">Your reading time this week</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-white p-5 ring-1 ring-cream-dark">
          <p className="text-sm text-ink-muted">Total time</p>
          <p className="mt-1 text-3xl font-semibold">{Math.floor(total / 60)}h {total % 60}m</p>
        </div>
        <div className="rounded-xl bg-white p-5 ring-1 ring-cream-dark">
          <p className="text-sm text-ink-muted">Best day</p>
          <p className="mt-1 text-3xl font-semibold">Tuesday</p>
          <p className="text-sm text-ink-muted">40 minutes</p>
        </div>
      </div>

      <section className="mt-8 rounded-xl bg-white p-6 ring-1 ring-cream-dark">
        <h2 className="text-lg">Daily breakdown</h2>
        <div className="mt-6 flex items-end justify-between gap-2 h-40">
          {weeklyData.map((item) => (
            <div key={item.day} className="flex flex-1 flex-col items-center gap-2">
              <div
                className="w-full max-w-[2.5rem] rounded-t-md bg-teal/80 transition-all"
                style={{ height: `${(item.minutes / maxMinutes) * 100}%`, minHeight: '8px' }}
                title={`${item.minutes} min`}
              />
              <span className="text-xs text-ink-muted">{item.day}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-sage/30 bg-sage/5 p-5">
        <h2 className="text-lg text-ink">Small win</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          You read on 6 of 7 days. Consistency matters more than long sessions.
        </p>
      </section>
    </div>
  )
}
