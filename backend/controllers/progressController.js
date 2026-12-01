
const Assessment = require("../models/Assessment");
const ReadingSession = require("../models/ReadingSession");

// GET /api/progress/summary
const getProgressSummary = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "User is not authenticated",
      });
    }

    // Get the last 7 days
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setHours(0, 0, 0, 0);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    // Fetch reading sessions and assessment count
    const [sessions, totalAssessments] = await Promise.all([
      ReadingSession.find({
        user: userId,
        completedAt: {
          $gte: sevenDaysAgo,
          $lte: today,
        },
      }).select("duration completedAt"),

      Assessment.countDocuments({
        user: userId,
      }),
    ]);

    // Prepare daily activity
    const dailyActivity = Array.from(
      { length: 7 },
      (_, index) => {
        const date = new Date(sevenDaysAgo);
        date.setDate(date.getDate() + index);

        return {
          date: date.toISOString().slice(0, 10),
          sessions: 0,
          duration: 0,
        };
      }
    );

    // Calculate daily reading activity
    sessions.forEach((session) => {
      const sessionDate = new Date(session.completedAt)
        .toISOString()
        .slice(0, 10);

      const day = dailyActivity.find(
        (item) => item.date === sessionDate
      );

      if (day) {
        day.sessions += 1;
        day.duration += Number(session.duration) || 0;
      }
    });

    // Calculate weekly statistics
    const weeklySessions = sessions.length;

    const weeklyDuration = sessions.reduce(
      (total, session) =>
        total + (Number(session.duration) || 0),
      0
    );

    // Fetch all reading sessions for streak calculation
    const allSessions = await ReadingSession.find({
      user: userId,
      completedAt: { $lte: today },
    }).select("completedAt");

    const activeDates = new Set(
      allSessions.map((session) =>
        new Date(session.completedAt)
          .toISOString()
          .slice(0, 10)
      )
    );

    // Calculate current reading streak
    let currentStreak = 0;
    const streakDate = new Date();

    streakDate.setHours(0, 0, 0, 0);

    // Allow streak to continue from yesterday
    if (!activeDates.has(streakDate.toISOString().slice(0, 10))) {
      streakDate.setDate(streakDate.getDate() - 1);
    }

    while (
      activeDates.has(streakDate.toISOString().slice(0, 10))
    ) {
      currentStreak++;
      streakDate.setDate(streakDate.getDate() - 1);
    }

    // Send progress summary
    return res.status(200).json({
      success: true,
      summary: {
        weeklySessions,
        weeklyDuration,
        totalAssessments,
        currentStreak,
      },
      dailyActivity,
    });
  } catch (error) {
    console.error("Progress Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch progress summary",
    });
  }
};

module.exports = {
  getProgressSummary,
};
