import { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar.jsx";
import Sidebar from "../components/Sidebar.jsx";

const STORAGE_KEY = "readease_activities";

const initialActivities = [
  {
    id: 1,
    type: "Real-Time Reader",
    title: "Reading session completed",
    description: "Processed a document using real-time OCR assistance.",
    duration: "12 min",
    words: 428,
    createdAt: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
  },
  {
    id: 2,
    type: "Text Assistance",
    title: "Text simplified",
    description: "Simplified a difficult academic paragraph.",
    duration: "8 min",
    words: 215,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
  },
  {
    id: 3,
    type: "Read Aloud",
    title: "Reading practice completed",
    description: "Completed a guided reading session.",
    duration: "16 min",
    words: 640,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];

const Activity = () => {
  const [activities, setActivities] = useState([]);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  /*
   * Load activities from localStorage
   */
  useEffect(() => {
    const savedActivities = localStorage.getItem(STORAGE_KEY);

    if (savedActivities) {
      setActivities(JSON.parse(savedActivities));
    } else {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(initialActivities)
      );

      setActivities(initialActivities);
    }
  }, []);

  /*
   * Listen for activity updates made by another page/tab
   */
  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        setActivities(JSON.parse(event.newValue));
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  /*
   * Save activities
   */
  const saveActivities = (newActivities) => {
    setActivities(newActivities);

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(newActivities)
    );
  };

  /*
   * Delete a single activity
   */
  const deleteActivity = (id) => {
    const updatedActivities = activities.filter(
      (activity) => activity.id !== id
    );

    saveActivities(updatedActivities);
  };

  /*
   * Clear all activity
   */
  const clearActivities = () => {
    const confirmed = window.confirm(
      "Are you sure you want to clear your activity history?"
    );

    if (!confirmed) return;

    saveActivities([]);
  };

  /*
   * Filter and search activities
   */
  const filteredActivities = useMemo(() => {
    return activities.filter((activity) => {
      const matchesFilter =
        filter === "All" || activity.type === filter;

      const searchText = search.toLowerCase();

      const matchesSearch =
        activity.title.toLowerCase().includes(searchText) ||
        activity.description.toLowerCase().includes(searchText);

      return matchesFilter && matchesSearch;
    });
  }, [activities, filter, search]);

  /*
   * Statistics
   */
  const totalSessions = activities.length;

  const totalWords = activities.reduce(
    (total, activity) => total + (activity.words || 0),
    0
  );

  const totalMinutes = activities.reduce(
    (total, activity) =>
      total + parseInt(activity.duration || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#F8F7F2] text-[#263238]">

      <Navbar />

      <div className="flex">

        <Sidebar />

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10">

          <div className="mx-auto max-w-7xl">

            {/* Header */}
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">

              <div>

                <span className="inline-flex rounded-full bg-[#E4F3EF] px-3 py-1 text-sm font-medium text-[#27756B]">
                  Your learning history
                </span>

                <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#263238] sm:text-4xl">
                  Activity
                </h1>

                <p className="mt-3 max-w-2xl text-base leading-7 text-[#667085]">
                  See how you have been using ReadEase and keep track
                  of your reading and assistance sessions.
                </p>

              </div>

              {activities.length > 0 && (
                <button
                  onClick={clearActivities}
                  className="w-fit rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
                >
                  Clear history
                </button>
              )}

            </div>

            {/* Statistics */}
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

              <StatCard
                label="Total sessions"
                value={totalSessions}
                description="Assistance sessions completed"
                icon="◷"
              />

              <StatCard
                label="Reading time"
                value={`${totalMinutes} min`}
                description="Time spent using assistance"
                icon="◉"
              />

              <StatCard
                label="Words assisted"
                value={totalWords.toLocaleString()}
                description="Words processed so far"
                icon="Aa"
              />

            </div>

            {/* Search and Filter */}
            <div className="mt-8 rounded-2xl border border-[#E8E3D8] bg-white p-4 shadow-sm sm:p-5">

              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

                {/* Search */}
                <div className="relative w-full lg:max-w-md">

                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#98A2B3]">
                    ⌕
                  </span>

                  <input
                    type="text"
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Search your activity..."
                    className="w-full rounded-xl border border-[#DDD8CD] bg-[#FCFBF8] py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-[#98A2B3] focus:border-[#3D8B82] focus:ring-4 focus:ring-[#3D8B82]/10"
                  />

                </div>

                {/* Filters */}
                <div className="flex flex-wrap gap-2">

                  {[
                    "All",
                    "Real-Time Reader",
                    "Text Assistance",
                    "Read Aloud",
                  ].map((item) => (
                    <button
                      key={item}
                      onClick={() => setFilter(item)}
                      className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                        filter === item
                          ? "bg-[#367F76] text-white shadow-sm"
                          : "bg-[#F5F3EE] text-[#667085] hover:bg-[#EBE8E0]"
                      }`}
                    >
                      {item}
                    </button>
                  ))}

                </div>

              </div>

            </div>

            {/* Activity list */}
            <div className="mt-6">

              {filteredActivities.length > 0 ? (
                <div className="space-y-4">

                  {filteredActivities.map((activity) => (
                    <ActivityCard
                      key={activity.id}
                      activity={activity}
                      onDelete={deleteActivity}
                    />
                  ))}

                </div>
              ) : (
                <EmptyState
                  search={search}
                  filter={filter}
                />
              )}

            </div>

          </div>

        </main>

      </div>

    </div>
  );
};

/*
 * Statistics card
 */
const StatCard = ({
  label,
  value,
  description,
  icon,
}) => {
  return (
    <div className="rounded-2xl border border-[#E8E3D8] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">

      <div className="flex items-start justify-between">

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E7F3EF] text-lg font-semibold text-[#347B72]">
          {icon}
        </div>

      </div>

      <p className="mt-5 text-sm font-medium text-[#667085]">
        {label}
      </p>

      <p className="mt-1 text-3xl font-semibold tracking-tight text-[#263238]">
        {value}
      </p>

      <p className="mt-1 text-sm text-[#98A2B3]">
        {description}
      </p>

    </div>
  );
};

/*
 * Individual activity card
 */
const ActivityCard = ({
  activity,
  onDelete,
}) => {
  return (
    <div className="group rounded-2xl border border-[#E8E3D8] bg-white p-5 shadow-sm transition hover:border-[#C9DDD8] hover:shadow-md sm:p-6">

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">

        {/* Icon */}
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-semibold ${
            activity.type === "Real-Time Reader"
              ? "bg-[#E7F3EF] text-[#347B72]"
              : activity.type === "Text Assistance"
              ? "bg-[#EEF0FA] text-[#5967A5]"
              : "bg-[#FFF2DF] text-[#A46A22]"
          }`}
        >
          {activity.type === "Real-Time Reader"
            ? "◉"
            : activity.type === "Text Assistance"
            ? "Aa"
            : "▶"}
        </div>

        {/* Main content */}
        <div className="min-w-0 flex-1">

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <span className="inline-block rounded-full bg-[#F4F2ED] px-2.5 py-1 text-xs font-medium text-[#667085]">
                {activity.type}
              </span>

              <h2 className="mt-2 text-lg font-semibold text-[#263238]">
                {activity.title}
              </h2>
            </div>

            <button
              onClick={() => onDelete(activity.id)}
              className="w-fit rounded-lg px-2 py-1 text-sm text-[#98A2B3] opacity-100 transition hover:bg-red-50 hover:text-red-500 sm:opacity-0 sm:group-hover:opacity-100"
              title="Delete activity"
            >
              Delete
            </button>

          </div>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#667085]">
            {activity.description}
          </p>

          {/* Metadata */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#8A929B]">

            <span className="flex items-center gap-1.5">
              ◷ {activity.duration}
            </span>

            <span className="flex items-center gap-1.5">
              Aa {activity.words || 0} words
            </span>

            <span>
              {formatDate(activity.createdAt)}
            </span>

          </div>

        </div>

      </div>

    </div>
  );
};

/*
 * Empty activity state
 */
const EmptyState = ({
  search,
  filter,
}) => {
  const isFiltered = search || filter !== "All";

  return (
    <div className="rounded-2xl border border-dashed border-[#D8D3C8] bg-white px-6 py-16 text-center">

      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF3F0] text-2xl text-[#347B72]">
        ◷
      </div>

      <h2 className="mt-5 text-xl font-semibold text-[#263238]">
        {isFiltered
          ? "No matching activity"
          : "No activity yet"}
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#667085]">
        {isFiltered
          ? "Try changing your search or activity filter."
          : "Your reading and assistance sessions will appear here once you start using ReadEase."}
      </p>

    </div>
  );
};

/*
 * Format activity timestamp
 */
const formatDate = (date) => {
  const activityDate = new Date(date);
  const now = new Date();

  const difference =
    Math.floor(
      (now.getTime() - activityDate.getTime()) /
        (1000 * 60)
    );

  if (difference < 1) {
    return "Just now";
  }

  if (difference < 60) {
    return `${difference} min ago`;
  }

  if (difference < 1440) {
    const hours = Math.floor(difference / 60);

    return `${hours} ${
      hours === 1 ? "hour" : "hours"
    } ago`;
  }

  return activityDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default Activity;