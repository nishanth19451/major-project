const ACTIVITY_KEY = "readease_activities";

export const addActivity = ({
  type,
  title,
  description,
  duration = "0 min",
  words = 0,
}) => {
  const existing = JSON.parse(
    localStorage.getItem(ACTIVITY_KEY) || "[]"
  );

  const activity = {
    id: Date.now(),
    type,
    title,
    description,
    duration,
    words,
    createdAt: new Date().toISOString(),
  };

  const updated = [
    activity,
    ...existing,
  ];

  localStorage.setItem(
    ACTIVITY_KEY,
    JSON.stringify(updated)
  );

  /*
   * Tell the Dashboard and Activity page
   * that something changed.
   */
  window.dispatchEvent(
    new Event("readease-activity-updated")
  );

  return activity;
};