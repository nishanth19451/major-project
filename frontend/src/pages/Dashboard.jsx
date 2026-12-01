import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const READING_API = 'http://localhost:5000/api/reading/sessions'
const PROGRESS_API = 'http://localhost:5000/api/progress/summary'
const WEEKLY_GOAL = 300

function getDateKey(date) {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getWeekStart() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  const day = date.getDay()
  date.setDate(date.getDate() - (day === 0 ? 6 : day - 1))
  return date
}

function formatDuration(seconds) {
  const totalMinutes = Math.floor((Number(seconds) || 0) / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes} min`
}

function getFirstName(user) {
  const name = user?.name || user?.username || user?.email || 'Reader'
  return name.trim().split(/\s+/)[0]
}

function getSessionDate(session) {
  return session.completedAt || session.createdAt
}

function calculateStreak(sessions) {
  if (!sessions.length) return 0

  const activeDates = new Set(
    sessions
      .filter((session) => getSessionDate(session))
      .map((session) => getDateKey(getSessionDate(session)))
  )

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const todayKey = getDateKey(today)

  // If the user has not read today, allow the streak
  // to continue from yesterday.
  const startDate = activeDates.has(todayKey)
    ? today
    : new Date(today.getTime() - 86400000)

  let streak = 0

  for (let i = 0; i < 366; i++) {
    const checkDate = new Date(startDate)
    checkDate.setDate(startDate.getDate() - i)

    if (activeDates.has(getDateKey(checkDate))) {
      streak++
    } else {
      break
    }
  }

  return streak
}

function getAssessmentResult() {
  try {
    const saved = localStorage.getItem('dyslexiaAssessmentResults')
    if (!saved) return null

    const data = JSON.parse(saved)

    if (Array.isArray(data)) {
      return data.length ? data[data.length - 1] : null
    }

    if (data?.results && Array.isArray(data.results)) {
      return data.results.length
        ? data.results[data.results.length - 1]
        : null
    }

    return data
  } catch {
    return null
  }
}

export default function Dashboard() {
  const { user } = useAuth()

  const [sessions, setSessions] = useState([])
  const [assessment, setAssessment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchDashboard = useCallback(async () => {
    try {
      const session = JSON.parse(
        localStorage.getItem('readease_session') || 'null'
      )

      if (!session?.token) {
        setError('Please sign in to view your dashboard.')
        setLoading(false)
        return
      }

      const headers = {
        Authorization: `Bearer ${session.token}`,
        'Content-Type': 'application/json',
      }

      const [readingResponse, progressResponse] = await Promise.allSettled([
        fetch(READING_API, { headers }),
        fetch(PROGRESS_API, { headers }),
      ])

      let readingData = null

      if (readingResponse.status === 'fulfilled') {
        const response = readingResponse.value
        if (response.ok) {
          readingData = await response.json()
        }
      }

      const fetchedSessions = Array.isArray(readingData)
        ? readingData
        : readingData?.sessions ||
          readingData?.readingSessions ||
          readingData?.data ||
          []

      setSessions(Array.isArray(fetchedSessions) ? fetchedSessions : [])

      // The progress API is also checked so that its connection
      // can be tested independently from the reading endpoint.
      if (progressResponse.status === 'fulfilled') {
        if (!progressResponse.value.ok) {
          console.warn('Progress summary API unavailable.')
        }
      }

      setAssessment(getAssessmentResult())
      setLastUpdated(new Date())
      setError('')
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboard()

    const interval = setInterval(fetchDashboard, 30000)

    const handleStorage = () => fetchDashboard()

    window.addEventListener('storage', handleStorage)

    return () => {
      clearInterval(interval)
      window.removeEventListener('storage', handleStorage)
    }
  }, [fetchDashboard])

  const statistics = useMemo(() => {
    const weekStart = getWeekStart()

    const thisWeekSessions = sessions.filter((session) => {
      const date = getSessionDate(session)
      return date && new Date(date) >= weekStart
    })

    const totalSeconds = thisWeekSessions.reduce(
      (sum, session) => sum + (Number(session.duration) || 0),
      0
    )

    const wordsRead = thisWeekSessions.reduce(
      (sum, session) => sum + (Number(session.wordsRead) || 0),
      0
    )

    const activeDays = new Set(
      thisWeekSessions
        .filter((session) => getSessionDate(session))
        .map((session) => getDateKey(getSessionDate(session)))
    ).size

    return {
      totalSeconds,
      sessions: thisWeekSessions.length,
      wordsRead,
      activeDays,
      streak: calculateStreak(sessions),
      weekSessions: thisWeekSessions,
    }
  }, [sessions])

  const recentSessions = useMemo(() => {
    return [...sessions]
      .filter((session) => getSessionDate(session))
      .sort(
        (a, b) =>
          new Date(getSessionDate(b)) -
          new Date(getSessionDate(a))
      )
      .slice(0, 4)
  }, [sessions])

  const weeklyData = useMemo(() => {
    const weekStart = getWeekStart()

    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
      (day, index) => {
        const date = new Date(weekStart)
        date.setDate(weekStart.getDate() + index)

        const dayKey = getDateKey(date)

        const seconds = statistics.weekSessions.reduce(
          (total, session) => {
            const sessionDate = getSessionDate(session)

            if (!sessionDate || getDateKey(sessionDate) !== dayKey) {
              return total
            }

            return total + (Number(session.duration) || 0)
          },
          0
        )

        return {
          day,
          seconds,
          date,
        }
      }
    )
  }, [statistics.weekSessions])

  const weeklyGoalSeconds = WEEKLY_GOAL * 60

  const goalPercentage = Math.min(
    Math.round(
      (statistics.totalSeconds / weeklyGoalSeconds) * 100
    ),
    100
  )

  const maxSeconds = Math.max(
    ...weeklyData.map((item) => item.seconds),
    1
  )

  const assessmentDate =
    assessment?.completedAt ||
    assessment?.date ||
    assessment?.createdAt

  const firstName = getFirstName(user)

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="text-sm text-ink-muted">
          Loading your ReadEase dashboard...
        </p>
      </div>
    )
  }

  return (
    <div className="w-full min-w-0">
      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">

        {/* HEADER */}

        <section className="rounded-2xl border border-cream-dark bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-medium text-teal-dark">
                ReadEase Dashboard
              </p>

              <h1 className="mt-2 text-2xl font-semibold text-ink sm:text-3xl">
                Welcome back, {firstName}
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-ink-muted">
                Your reading tools, assessment and activity are
                organized in one place. Continue at your own pace.
              </p>
            </div>

            <Link
              to="/realtime-reader"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-teal px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-dark"
            >
              Start Reading
            </Link>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* STATISTICS */}

        <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <StatCard
            label="Reading Time"
            value={formatDuration(statistics.totalSeconds)}
            subtitle="This week"
          />

          <StatCard
            label="Sessions"
            value={statistics.sessions}
            subtitle="This week"
          />

          <StatCard
            label="Active Days"
            value={`${statistics.activeDays}/7`}
            subtitle="This week"
          />

          <StatCard
            label="Reading Streak"
            value={`${statistics.streak} ${statistics.streak === 1 ? 'day' : 'days'}`}
            subtitle="Consecutive days"
          />
        </section>

        {/* FEATURE CARDS */}

        <section>
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-ink">
              Your Reading Tools
            </h2>

            <p className="mt-1 text-sm text-ink-muted">
              Choose the feature you need.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

            <FeatureCard
              title="Text Assistance"
              description="Adjust text formatting, use bionic reading and make reading more comfortable."
              link="/text-assistance"
              label="Open Text Assistance"
              number="01"
            />

            <FeatureCard
              title="Real-Time Reader"
              description="Listen to text, follow highlighting and work through reading material at your pace."
              link="/realtime-reader"
              label="Open Reader"
              number="02"
            />

            <FeatureCard
              title="Dyslexia Assessment"
              description="Access your assessment and view your assessment results."
              link="/assessment"
              label="Open Assessment"
              number="03"
            />
          </div>
        </section>

        {/* WEEKLY PROGRESS */}

        <section className="grid gap-5 xl:grid-cols-3">
          <div className="rounded-2xl border border-cream-dark bg-white p-6 shadow-sm xl:col-span-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-ink">
                  Weekly Reading Activity
                </h2>

                <p className="mt-1 text-sm text-ink-muted">
                  Reading time recorded this week.
                </p>
              </div>

              <Link
                to="/progress-dashboard"
                className="text-sm font-medium text-teal-dark hover:underline"
              >
                View details
              </Link>
            </div>

            <div className="mt-8 flex h-48 items-end gap-3 sm:gap-5">
              {weeklyData.map((item) => {
                const height =
                  item.seconds > 0
                    ? Math.max((item.seconds / maxSeconds) * 100, 8)
                    : 0

                const isToday =
                  getDateKey(item.date) === getDateKey(new Date())

                return (
                  <div
                    key={item.day}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="text-xs text-ink-muted">
                      {item.seconds > 0
                        ? Math.round(item.seconds / 60)
                        : ''}
                    </span>

                    <div className="flex h-full w-full items-end justify-center">
                      <div
                        className={`w-full max-w-10 rounded-t-lg transition-all ${
                          isToday ? 'bg-teal' : 'bg-teal/60'
                        }`}
                        style={{ height: `${height}%` }}
                        title={`${item.day}: ${formatDuration(item.seconds)}`}
                      />
                    </div>

                    <span
                      className={`text-xs ${
                        isToday
                          ? 'font-semibold text-teal-dark'
                          : 'text-ink-muted'
                      }`}
                    >
                      {item.day}
                    </span>
                  </div>
                )
              })}
            </div>

            <div className="mt-6">
              <div className="flex justify-between text-sm">
                <span className="text-ink-muted">
                  Weekly goal
                </span>

                <span className="font-medium text-ink">
                  {goalPercentage}%
                </span>
              </div>

              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-cream-dark">
                <div
                  className="h-full rounded-full bg-teal transition-all duration-500"
                  style={{ width: `${goalPercentage}%` }}
                />
              </div>

              <div className="mt-2 flex justify-between text-xs text-ink-muted">
                <span>
                  {formatDuration(statistics.totalSeconds)}
                </span>

                <span>5 hours</span>
              </div>
            </div>
          </div>

          {/* WEEKLY GOAL */}

          <div className="rounded-2xl border border-cream-dark bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-ink">
              Weekly Goal
            </h2>

            <p className="mt-1 text-sm text-ink-muted">
              Your weekly reading target
            </p>

            <div className="mt-6 flex flex-col items-center">
              <div className="relative flex h-36 w-36 items-center justify-center rounded-full border-[12px] border-cream-dark">
                <div
                  className="absolute inset-[-12px] rounded-full border-[12px] border-transparent"
                  style={{
                    borderTopColor:
                      goalPercentage > 0 ? '#398078' : 'transparent',
                    transform: `rotate(${goalPercentage * 3.6}deg)`,
                  }}
                />

                <div className="text-center">
                  <p className="text-3xl font-semibold text-ink">
                    {goalPercentage}%
                  </p>

                  <p className="text-xs text-ink-muted">
                    completed
                  </p>
                </div>
              </div>

              <p className="mt-5 text-center text-sm leading-6 text-ink-muted">
                {statistics.totalSeconds === 0
                  ? 'Start reading to begin your weekly goal.'
                  : goalPercentage >= 100
                    ? 'You have reached your weekly reading goal.'
                    : 'Keep building your reading routine with comfortable sessions.'}
              </p>
            </div>
          </div>
        </section>

        {/* RECENT ACTIVITY AND ASSESSMENT */}

        <section className="grid gap-5 xl:grid-cols-3">
          <div className="rounded-2xl border border-cream-dark bg-white p-6 shadow-sm xl:col-span-2">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-ink">
                  Recent Reading Sessions
                </h2>

                <p className="mt-1 text-sm text-ink-muted">
                  Your latest recorded activity.
                </p>
              </div>

              <Link
                to="/progress-dashboard"
                className="text-sm font-medium text-teal-dark hover:underline"
              >
                View all
              </Link>
            </div>

            {recentSessions.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-cream-dark p-8 text-center">
                <p className="text-sm font-medium text-ink">
                  No reading sessions yet
                </p>

                <p className="mt-2 text-sm text-ink-muted">
                  Your recorded reading sessions will appear here.
                </p>

                <Link
                  to="/realtime-reader"
                  className="mt-4 inline-flex rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white hover:bg-teal-dark"
                >
                  Start Reading
                </Link>
              </div>
            ) : (
              <div className="mt-5 divide-y divide-cream-dark">
                {recentSessions.map((session, index) => (
                  <div
                    key={session._id || index}
                    className="flex items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">
                        {session.textTitle || 'Reading Session'}
                      </p>

                      <p className="mt-1 text-xs text-ink-muted">
                        {new Date(
                          getSessionDate(session)
                        ).toLocaleDateString(undefined, {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-medium text-teal-dark">
                        {formatDuration(session.duration)}
                      </p>

                      {session.wordsRead > 0 && (
                        <p className="mt-1 text-xs text-ink-muted">
                          {session.wordsRead} words
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ASSESSMENT */}

          <div className="rounded-2xl border border-cream-dark bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-ink">
              Dyslexia Assessment
            </h2>

            <p className="mt-1 text-sm text-ink-muted">
              Assessment access and latest saved result.
            </p>

            {assessment ? (
              <div className="mt-5 rounded-xl bg-cream p-4">
                <p className="text-sm font-medium text-ink">
                  Latest assessment
                </p>

                {assessmentDate && (
                  <p className="mt-2 text-xs text-ink-muted">
                    {new Date(assessmentDate).toLocaleDateString()}
                  </p>
                )}

                {assessment.score !== undefined && (
                  <p className="mt-3 text-sm text-ink">
                    Score: {assessment.score}
                  </p>
                )}

                {assessment.result && (
                  <p className="mt-2 text-sm text-ink">
                    {assessment.result}
                  </p>
                )}

                {assessment.message && (
                  <p className="mt-2 text-sm text-ink-muted">
                    {assessment.message}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-5 rounded-xl bg-cream p-4">
                <p className="text-sm text-ink">
                  No saved assessment result found.
                </p>

                <p className="mt-2 text-xs leading-5 text-ink-muted">
                  Take the assessment to view your saved results here.
                </p>
              </div>
            )}

            <Link
              to="/assessment"
              className="mt-5 flex w-full items-center justify-center rounded-xl bg-teal px-4 py-3 text-sm font-semibold text-white hover:bg-teal-dark"
            >
              {assessment ? 'Open Assessment' : 'Start Assessment'}
            </Link>

            <p className="mt-3 text-xs leading-5 text-ink-muted">
              ReadEase assessment results are for assistive and
              research purposes and are not a clinical diagnosis.
            </p>
          </div>
        </section>

        {/* HELP & GUIDANCE */}

        <section className="grid gap-4">
          <InfoCard
            title="Help & Guidance"
            description="Learn about the features of ReadEase and how to use the reading tools."
            link="/help"
          />
        </section>

        {/* FOOTER */}

        <div className="flex flex-col gap-2 border-t border-cream-dark pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-muted">
            ReadEase — Your reading support platform
          </p>

          <p className="text-xs text-ink-muted">
            {lastUpdated
              ? `Last updated ${lastUpdated.toLocaleTimeString()}`
              : ''}
          </p>

          <button
            onClick={fetchDashboard}
            className="text-left text-sm font-medium text-teal-dark hover:underline"
          >
            Refresh dashboard
          </button>
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, subtitle }) {
  return (
    <div className="min-w-0 rounded-2xl border border-cream-dark bg-white p-5 shadow-sm">
      <p className="text-sm text-ink-muted">{label}</p>

      <p className="mt-3 truncate text-2xl font-semibold text-ink sm:text-3xl">
        {value}
      </p>

      <p className="mt-2 text-xs text-ink-muted">{subtitle}</p>
    </div>
  )
}

function FeatureCard({ title, description, link, label, number }) {
  return (
    <div className="flex flex-col rounded-2xl border border-cream-dark bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold tracking-wide text-teal-dark">
          FEATURE {number}
        </p>

        <span className="rounded-lg bg-cream px-3 py-1 text-xs text-ink-muted">
          ReadEase
        </span>
      </div>

      <h3 className="mt-4 text-lg font-semibold text-ink">
        {title}
      </h3>

      <p className="mt-2 flex-1 text-sm leading-6 text-ink-muted">
        {description}
      </p>

      <Link
        to={link}
        className="mt-5 inline-flex items-center justify-center rounded-xl border border-teal px-4 py-3 text-sm font-semibold text-teal-dark transition hover:bg-cream"
      >
        {label}
      </Link>
    </div>
  )
}

function InfoCard({ title, description, link }) {
  return (
    <div className="rounded-2xl border border-cream-dark bg-white p-5 shadow-sm">
      <h3 className="text-base font-semibold text-ink">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-ink-muted">
        {description}
      </p>

      <Link
        to={link}
        className="mt-4 inline-block text-sm font-semibold text-teal-dark hover:underline"
      >
        Open →
      </Link>
    </div>
  )
}
