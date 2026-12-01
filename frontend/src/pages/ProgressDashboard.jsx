
import { useCallback, useEffect, useState } from 'react'

const API_URL = 'http://localhost:5000/api/reading/sessions'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function getWeekDates() {
  const today = new Date()
  const monday = new Date(today)
  const day = today.getDay()
  monday.setDate(today.getDate() - (day === 0 ? 6 : day - 1))
  monday.setHours(0, 0, 0, 0)

  return DAYS.map((name, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)

    return {
      day: name,
      date,
      key: date.toLocaleDateString('en-CA'),
    }
  })
}

function formatDuration(seconds) {
  const minutes = Math.floor((seconds || 0) / 60)
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours > 0) return `${hours}h ${remainingMinutes}m`
  return `${minutes}m`
}

function formatDate(date) {
  return new Date(date).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  })
}

export default function ProgressDashboard() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchActivity = useCallback(async () => {
    try {
      const savedSession = JSON.parse(
        localStorage.getItem('readease_session') || 'null'
      )

      if (!savedSession?.token) {
        setError('Please log in to view your reading activity.')
        setLoading(false)
        return
      }

      const response = await fetch(API_URL, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${savedSession.token}`,
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to fetch reading activity.')
      }

      const fetchedSessions = Array.isArray(data)
        ? data
        : data.sessions || data.readingSessions || []

      setSessions(fetchedSessions)
      setLastUpdated(new Date())
      setError('')
    } catch (err) {
      setError(err.message || 'Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchActivity()

    const interval = setInterval(fetchActivity, 15000)

    return () => clearInterval(interval)
  }, [fetchActivity])

  const weekDates = getWeekDates()

  const weeklyData = weekDates.map((weekDay) => {
    const minutes = sessions.reduce((total, session) => {
      const sessionDate = new Date(session.completedAt || session.createdAt)

      if (isNaN(sessionDate.getTime())) return total

      const sessionKey = sessionDate.toLocaleDateString('en-CA')

      if (sessionKey !== weekDay.key) return total

      return total + (Number(session.duration) || 0)
    }, 0)

    return {
      day: weekDay.day,
      date: weekDay.date,
      seconds: minutes,
      minutes: Math.floor(minutes / 60),
    }
  })

  const totalSeconds = weeklyData.reduce(
    (sum, day) => sum + day.seconds,
    0
  )

  const activeDays = weeklyData.filter((day) => day.seconds > 0).length

  const bestDay = weeklyData.reduce(
    (best, current) =>
      current.seconds > best.seconds ? current : best,
    { day: '--', seconds: 0 }
  )

  const maxMinutes = Math.max(
    ...weeklyData.map((day) => day.seconds / 60),
    1
  )

  const recentSessions = [...sessions]
    .sort(
      (a, b) =>
        new Date(b.completedAt || b.createdAt) -
        new Date(a.completedAt || a.createdAt)
    )
    .slice(0, 5)

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl py-12 text-center text-ink-muted">
        Loading your reading activity...
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl text-left">
      <h1 className="text-2xl font-semibold text-ink">Progress</h1>

      <p className="mt-1 text-ink-muted">
        Your actual reading activity this week
      </p>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-white p-5 ring-1 ring-cream-dark">
          <p className="text-sm text-ink-muted">Total reading time</p>

          <p className="mt-2 text-3xl font-semibold text-ink">
            {formatDuration(totalSeconds)}
          </p>

          <p className="mt-2 text-sm text-ink-muted">
            This week
          </p>
        </div>

        <div className="rounded-xl bg-white p-5 ring-1 ring-cream-dark">
          <p className="text-sm text-ink-muted">Best reading day</p>

          <p className="mt-2 text-3xl font-semibold text-ink">
            {bestDay.seconds > 0 ? bestDay.day : '--'}
          </p>

          <p className="mt-2 text-sm text-ink-muted">
            {formatDuration(bestDay.seconds)}
          </p>
        </div>

        <div className="rounded-xl bg-white p-5 ring-1 ring-cream-dark">
          <p className="text-sm text-ink-muted">Active days</p>

          <p className="mt-2 text-3xl font-semibold text-ink">
            {activeDays} / 7
          </p>

          <p className="mt-2 text-sm text-ink-muted">
            Days with reading activity
          </p>
        </div>

        <div className="rounded-xl bg-white p-5 ring-1 ring-cream-dark">
          <p className="text-sm text-ink-muted">Reading sessions</p>

          <p className="mt-2 text-3xl font-semibold text-ink">
            {sessions.length}
          </p>

          <p className="mt-2 text-sm text-ink-muted">
            Total recorded sessions
          </p>
        </div>
      </div>

      <section className="mt-8 rounded-xl bg-white p-6 ring-1 ring-cream-dark">
        <h2 className="text-lg font-semibold text-ink">
          Daily breakdown
        </h2>

        <p className="mt-1 text-sm text-ink-muted">
          Reading time recorded for each day this week
        </p>

        <div className="mt-8 flex h-48 items-end justify-between gap-2">
          {weeklyData.map((item) => {
            const barHeight =
              item.seconds > 0
                ? Math.max((item.seconds / 60 / maxMinutes) * 100, 8)
                : 0

            return (
              <div
                key={item.day}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <span className="text-xs text-ink-muted">
                  {item.seconds > 0
                    ? `${Math.round(item.seconds / 60)}m`
                    : ''}
                </span>

                <div className="flex h-full w-full items-end justify-center">
                  <div
                    className="w-full max-w-[2.5rem] rounded-t-md bg-teal/80 transition-all duration-500"
                    style={{
                      height: `${barHeight}%`,
                    }}
                    title={`${item.day}: ${formatDuration(item.seconds)}`}
                  />
                </div>

                <span className="text-xs text-ink-muted">
                  {item.day}
                </span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="mt-6 rounded-xl bg-white p-6 ring-1 ring-cream-dark">
        <h2 className="text-lg font-semibold text-ink">
          Recent reading sessions
        </h2>

        {recentSessions.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">
            No reading sessions recorded yet. Start reading to track your activity.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-cream-dark">
            {recentSessions.map((session) => (
              <div
                key={session._id}
                className="flex items-center justify-between gap-4 py-4"
              >
                <div>
                  <p className="font-medium text-ink">
                    {session.textTitle || 'Reading session'}
                  </p>

                  <p className="mt-1 text-sm text-ink-muted">
                    {formatDate(
                      session.completedAt || session.createdAt
                    )}
                  </p>
                </div>

                <p className="whitespace-nowrap text-sm font-medium text-teal-dark">
                  {formatDuration(session.duration)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6 rounded-xl bg-sage/5 p-5 ring-1 ring-sage/20">
        <h2 className="text-lg font-semibold text-ink">
          Your weekly achievement
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {activeDays === 0
            ? 'Your reading journey starts with one session. Start reading today and your progress will appear here.'
            : activeDays === 7
              ? 'Amazing! You have read on all seven days this week. Keep building your reading habit.'
              : `You read on ${activeDays} of 7 days this week. Every reading session contributes to your progress.`}
        </p>
      </section>

      <p className="mt-4 text-xs text-ink-muted">
        {lastUpdated
          ? `Last updated: ${lastUpdated.toLocaleTimeString()}`
          : ''}
      </p>

      <button
        onClick={fetchActivity}
        className="mt-3 rounded-lg border border-cream-dark bg-white px-4 py-2 text-sm font-medium text-ink transition hover:bg-cream"
      >
        Refresh activity
      </button>
    </div>
  )
}
