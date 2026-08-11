import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";

const ACTIVITY_KEY = "readease_activities";
const READING_KEY = "readease_continue_reading";

const quickLinks = [
  {
    title: "Text Assistance",
    description: "Format and simplify difficult text.",
    to: "/text-assistance",
  },
  {
    title: "Real-Time Reader",
    description: "Read text aloud with highlighting.",
    to: "/realtime-reader",
  },
  {
    title: "Progress",
    description: "View your reading progress.",
    to: "/progress-dashboard",
  },
];

export default function Dashboard() {
  const { user } = useAuth();

  const [activities, setActivities] = useState([]);
  const [continueReading, setContinueReading] =
    useState(null);

  /*
   * Get the actual logged-in user's name.
   * Nothing is hard-coded as "Alex".
   */
  const userName =
    user?.name ||
    user?.username ||
    user?.email?.split("@")[0] ||
    "User";

  const firstName = userName
    .trim()
    .split(" ")[0];

  /*
   * Load dashboard information from localStorage.
   * Other pages can update these values later when
   * the backend is connected.
   */
  useEffect(() => {
    loadDashboardData();

    const handleActivityUpdate = () => {
      loadDashboardData();
    };

    window.addEventListener(
      "readease-activity-updated",
      handleActivityUpdate
    );

    window.addEventListener(
      "storage",
      handleActivityUpdate
    );

    return () => {
      window.removeEventListener(
        "readease-activity-updated",
        handleActivityUpdate
      );

      window.removeEventListener(
        "storage",
        handleActivityUpdate
      );
    };
  }, []);

  const loadDashboardData = () => {
    try {
      const savedActivities =
        localStorage.getItem(ACTIVITY_KEY);

      const savedReading =
        localStorage.getItem(READING_KEY);

      if (savedActivities) {
        const parsedActivities =
          JSON.parse(savedActivities);

        setActivities(
          Array.isArray(parsedActivities)
            ? parsedActivities
            : []
        );
      } else {
        setActivities([]);
      }

      if (savedReading) {
        setContinueReading(
          JSON.parse(savedReading)
        );
      } else {
        setContinueReading(null);
      }
    } catch (error) {
      console.error(
        "Unable to load dashboard data:",
        error
      );

      setActivities([]);
      setContinueReading(null);
    }
  };

  /*
   * Calculate this week's statistics.
   */
  const statistics = useMemo(() => {
    const startOfWeek = new Date();

    startOfWeek.setDate(
      startOfWeek.getDate() -
        startOfWeek.getDay()
    );

    startOfWeek.setHours(
      0,
      0,
      0,
      0
    );

    const weeklyActivities =
      activities.filter((activity) => {
        if (!activity.createdAt) {
          return false;
        }

        return (
          new Date(activity.createdAt) >=
          startOfWeek
        );
      });

    const readingMinutes =
      weeklyActivities.reduce(
        (total, activity) => {
          return (
            total +
            getMinutes(
              activity.duration
            )
          );
        },
        0
      );

    const words =
      weeklyActivities.reduce(
        (total, activity) => {
          return (
            total +
            Number(activity.words || 0)
          );
        },
        0
      );

    return {
      minutes: readingMinutes,
      sessions: weeklyActivities.length,
      words,
      streak: calculateStreak(
        activities
      ),
    };
  }, [activities]);

  /*
   * Most recent activities.
   */
  const recentActivities = useMemo(() => {
    return [...activities]
      .filter(
        (activity) =>
          activity.createdAt
      )
      .sort(
        (a, b) =>
          new Date(b.createdAt) -
          new Date(a.createdAt)
      )
      .slice(0, 4);
  }, [activities]);

  const weeklyGoal = 300;

  const progressPercentage =
    Math.min(
      Math.round(
        (statistics.minutes /
          weeklyGoal) *
          100
      ),
      100
    );

  return (
    /*
     * IMPORTANT:
     * There is no max-w-5xl here.
     * The dashboard uses the entire width
     * provided by your layout/sidebar.
     */
    <div className="w-full min-w-0">

      <div className="w-full px-4 py-5 sm:px-6 lg:px-8">

        {/* =========================
            HEADER
        ========================= */}

        <div className="rounded-2xl border border-[#E3E7E4] bg-white p-5 shadow-sm sm:p-6">

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

            <div className="min-w-0">

              <p className="text-sm font-medium text-[#398078]">
                Reading dashboard
              </p>

              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#263238] sm:text-3xl">
                Good morning, {firstName}
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#68737D]">
                Keep track of your reading sessions,
                accessibility tools and progress.
              </p>

            </div>

            <div className="flex shrink-0 gap-3">

              <Link
                to="/text-assistance"
                className="rounded-lg border border-[#398078] px-4 py-2.5 text-sm font-medium text-[#398078] transition hover:bg-[#F1F7F5]"
              >
                Text Assistance
              </Link>

              <Link
                to="/realtime-reader"
                className="rounded-lg bg-[#398078] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#2F6D66]"
              >
                Start Reading
              </Link>

            </div>

          </div>

        </div>

        {/* =========================
            STAT CARDS
        ========================= */}

        <div className="mt-5 grid grid-cols-2 gap-4 xl:grid-cols-4">

          <StatCard
            label="Reading Time"
            value={formatMinutes(
              statistics.minutes
            )}
            description="This week"
          />

          <StatCard
            label="Sessions"
            value={statistics.sessions}
            description="This week"
          />

          <StatCard
            label="Words Assisted"
            value={statistics.words.toLocaleString()}
            description="This week"
          />

          <StatCard
            label="Reading Streak"
            value={`${statistics.streak} ${
              statistics.streak === 1
                ? "day"
                : "days"
            }`}
            description="Current streak"
          />

        </div>

        {/* =========================
            MAIN GRID
        ========================= */}

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">

          {/* RECENT ACTIVITY */}

          <section className="rounded-2xl border border-[#E3E7E4] bg-white p-5 shadow-sm lg:col-span-2">

            <div className="flex items-center justify-between">

              <div>
                <h2 className="text-lg font-semibold text-[#263238]">
                  Recent Activity
                </h2>

                <p className="mt-1 text-sm text-[#68737D]">
                  Your latest reading activity.
                </p>
              </div>

              <Link
                to="/activity"
                className="text-sm font-medium text-[#398078] hover:text-[#2F6D66]"
              >
                View all
              </Link>

            </div>

            <div className="mt-4">

              {recentActivities.length > 0 ? (
                <div className="divide-y divide-[#EEF0EF]">

                  {recentActivities.map(
                    (activity, index) => (
                      <ActivityItem
                        key={
                          activity.id ||
                          `${activity.createdAt}-${index}`
                        }
                        activity={activity}
                      />
                    )
                  )}

                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[#D8DEDA] bg-[#FAFBFA] px-5 py-8 text-center">

                  <h3 className="text-sm font-semibold text-[#263238]">
                    No recent activity
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-5 text-[#68737D]">
                    Your reading sessions and text
                    assistance activities will appear
                    here after you start using ReadEase.
                  </p>

                  <Link
                    to="/realtime-reader"
                    className="mt-4 inline-flex rounded-lg bg-[#398078] px-4 py-2 text-sm font-medium text-white hover:bg-[#2F6D66]"
                  >
                    Start a Session
                  </Link>

                </div>
              )}

            </div>

          </section>

          {/* QUICK ACTIONS */}

          <section className="rounded-2xl border border-[#E3E7E4] bg-white p-5 shadow-sm">

            <h2 className="text-lg font-semibold text-[#263238]">
              Quick Actions
            </h2>

            <p className="mt-1 text-sm text-[#68737D]">
              Frequently used reading tools.
            </p>

            <div className="mt-4 space-y-3">

              {quickLinks.map(
                (item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="block rounded-xl border border-[#E5E9E6] bg-[#FAFBFA] p-4 transition hover:border-[#BBD5D0] hover:bg-[#F3F8F6]"
                  >

                    <div className="flex items-center justify-between">

                      <span className="text-sm font-semibold text-[#263238]">
                        {item.title}
                      </span>

                      <span className="text-[#398078]">
                        →
                      </span>

                    </div>

                    <p className="mt-1 text-xs leading-5 text-[#68737D]">
                      {item.description}
                    </p>

                  </Link>
                )
              )}

            </div>

          </section>

        </div>

        {/* =========================
            CONTINUE + WEEKLY GOAL
        ========================= */}

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">

          {/* CONTINUE READING */}

          <section className="rounded-2xl border border-[#E3E7E4] bg-white p-5 shadow-sm lg:col-span-2">

            <div className="flex items-center justify-between">

              <div>

                <p className="text-xs font-semibold uppercase tracking-wide text-[#398078]">
                  Continue Reading
                </p>

                <h2 className="mt-2 text-lg font-semibold text-[#263238]">
                  {continueReading?.title ||
                    "No unfinished session"}
                </h2>

              </div>

            </div>

            <p className="mt-2 text-sm leading-6 text-[#68737D]">

              {continueReading?.description ||
                "You do not have an unfinished reading session. Start a new session when you are ready."}

            </p>

            {continueReading ? (
              <>
                <div className="mt-4">

                  <div className="mb-2 flex justify-between text-xs text-[#68737D]">

                    <span>
                      Reading progress
                    </span>

                    <span>
                      {Number(
                        continueReading.percentage ||
                          0
                      )}
                      %
                    </span>

                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[#E8ECE9]">

                    <div
                      className="h-full rounded-full bg-[#398078]"
                      style={{
                        width: `${Math.min(
                          Number(
                            continueReading.percentage ||
                              0
                          ),
                          100
                        )}%`,
                      }}
                    />

                  </div>

                </div>

                <Link
                  to="/realtime-reader"
                  className="mt-4 inline-flex rounded-lg bg-[#398078] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2F6D66]"
                >
                  Resume Reading
                </Link>
              </>
            ) : (
              <Link
                to="/realtime-reader"
                className="mt-4 inline-flex rounded-lg border border-[#398078] px-4 py-2.5 text-sm font-medium text-[#398078] hover:bg-[#F1F7F5]"
              >
                Start Reading
              </Link>
            )}

          </section>

          {/* WEEKLY PROGRESS */}

          <section className="rounded-2xl border border-[#E3E7E4] bg-white p-5 shadow-sm">

            <div className="flex items-start justify-between">

              <div>

                <p className="text-xs font-semibold uppercase tracking-wide text-[#398078]">
                  Weekly Goal
                </p>

                <p className="mt-2 text-3xl font-semibold text-[#263238]">
                  {progressPercentage}%
                </p>

              </div>

              <Link
                to="/progress-dashboard"
                className="text-sm font-medium text-[#398078]"
              >
                Details
              </Link>

            </div>

            <div className="mt-5">

              <div className="h-2.5 overflow-hidden rounded-full bg-[#E8ECE9]">

                <div
                  className="h-full rounded-full bg-[#398078] transition-all"
                  style={{
                    width: `${progressPercentage}%`,
                  }}
                />

              </div>

              <div className="mt-2 flex justify-between text-xs text-[#68737D]">

                <span>
                  {formatMinutes(
                    statistics.minutes
                  )}
                </span>

                <span>
                  5 hours
                </span>

              </div>

            </div>

            <p className="mt-4 text-sm leading-5 text-[#68737D]">
              {getGoalMessage(
                statistics.minutes
              )}
            </p>

          </section>

        </div>

        {/* =========================
            LOWER INFORMATION
        ========================= */}

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">

          <InfoCard
            title="Accessibility"
            description="Manage your reading preferences, spacing, fonts and highlighting."
            linkText="Manage settings"
            to="/accessibility"
          />

          <InfoCard
            title="Reading Tip"
            description="If a paragraph feels difficult to follow, try increasing spacing and reducing visual clutter."
            linkText="Adjust reading settings"
            to="/accessibility"
          />

          <InfoCard
            title="Need Help?"
            description="Learn how to use the real-time reader, text assistance and progress features."
            linkText="Open Help Center"
            to="/help"
          />

        </div>

      </div>

    </div>
  );
}

/* =========================================================
   STAT CARD
========================================================= */

function StatCard({
  label,
  value,
  description,
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-[#E3E7E4] bg-white p-5 shadow-sm">

      <p className="truncate text-sm font-medium text-[#68737D]">
        {label}
      </p>

      <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-[#263238]">
        {value}
      </p>

      <p className="mt-1 text-xs text-[#98A2B3]">
        {description}
      </p>

    </div>
  );
}

/* =========================================================
   ACTIVITY ITEM
========================================================= */

function ActivityItem({ activity }) {
  return (
    <div className="flex items-center gap-3 py-3">

      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8F3F0] text-xs font-semibold text-[#398078]">
        {getActivityLetter(
          activity.type
        )}
      </div>

      <div className="min-w-0 flex-1">

        <div className="flex items-center justify-between gap-3">

          <p className="truncate text-sm font-medium text-[#263238]">
            {activity.title ||
              activity.type ||
              "Reading Session"}
          </p>

          <span className="shrink-0 text-xs text-[#98A2B3]">
            {formatRelativeTime(
              activity.createdAt
            )}
          </span>

        </div>

        <p className="mt-0.5 truncate text-xs text-[#68737D]">
          {activity.description ||
            "Reading assistance session"}
        </p>

      </div>

    </div>
  );
}

/* =========================================================
   INFORMATION CARD
========================================================= */

function InfoCard({
  title,
  description,
  linkText,
  to,
}) {
  return (
    <div className="rounded-2xl border border-[#E3E7E4] bg-white p-5 shadow-sm">

      <h2 className="text-base font-semibold text-[#263238]">
        {title}
      </h2>

      <p className="mt-2 text-sm leading-5 text-[#68737D]">
        {description}
      </p>

      <Link
        to={to}
        className="mt-4 inline-block text-sm font-semibold text-[#398078] hover:text-[#2F6D66]"
      >
        {linkText}
      </Link>

    </div>
  );
}

/* =========================================================
   DURATION
========================================================= */

function getMinutes(duration) {
  if (!duration) {
    return 0;
  }

  if (typeof duration === "number") {
    return duration;
  }

  const value =
    String(duration).toLowerCase();

  const hours =
    value.match(/(\d+)\s*h/);

  const minutes =
    value.match(/(\d+)\s*m/);

  return (
    (hours
      ? Number(hours[1]) * 60
      : 0) +
    (minutes
      ? Number(minutes[1])
      : 0)
  );
}

/* =========================================================
   FORMAT READING TIME
========================================================= */

function formatMinutes(minutes) {
  if (!minutes) {
    return "0 min";
  }

  const hours = Math.floor(
    minutes / 60
  );

  const remaining =
    minutes % 60;

  if (hours === 0) {
    return `${remaining} min`;
  }

  if (remaining === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${remaining}m`;
}

/* =========================================================
   READING STREAK
========================================================= */

function calculateStreak(activities) {
  if (!activities.length) {
    return 0;
  }

  const dates = [
    ...new Set(
      activities
        .filter(
          (activity) =>
            activity.createdAt
        )
        .map((activity) =>
          new Date(
            activity.createdAt
          )
            .toISOString()
            .split("T")[0]
        )
    ),
  ].sort().reverse();

  if (!dates.length) {
    return 0;
  }

  const today = new Date();

  today.setHours(
    0,
    0,
    0,
    0
  );

  let streak = 0;

  for (
    let i = 0;
    i < dates.length;
    i++
  ) {
    const expected =
      new Date(today);

    expected.setDate(
      today.getDate() - i
    );

    const expectedDate =
      expected
        .toISOString()
        .split("T")[0];

    if (dates[i] === expectedDate) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

/* =========================================================
   ACTIVITY LETTER
========================================================= */

function getActivityLetter(type) {
  if (!type) {
    return "R";
  }

  const value =
    type.toLowerCase();

  if (value.includes("text")) {
    return "T";
  }

  if (value.includes("reader")) {
    return "R";
  }

  return "A";
}

/* =========================================================
   RELATIVE TIME
========================================================= */

function formatRelativeTime(date) {
  if (!date) {
    return "";
  }

  const difference = Math.floor(
    (Date.now() -
      new Date(date).getTime()) /
      60000
  );

  if (difference < 1) {
    return "Just now";
  }

  if (difference < 60) {
    return `${difference}m ago`;
  }

  if (difference < 1440) {
    return `${Math.floor(
      difference / 60
    )}h ago`;
  }

  if (difference < 2880) {
    return "Yesterday";
  }

  return new Date(
    date
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

/* =========================================================
   WEEKLY GOAL MESSAGE
========================================================= */

function getGoalMessage(minutes) {
  if (minutes === 0) {
    return "Start a reading session to begin building your weekly progress.";
  }

  if (minutes < 60) {
    return "You have started your weekly reading routine.";
  }

  if (minutes < 180) {
    return "Good progress. Continue with comfortable, consistent sessions.";
  }

  if (minutes < 300) {
    return "You are getting close to your weekly reading goal.";
  }

  return "You have reached your weekly reading goal.";
}
