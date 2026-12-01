const ReadingSession = require("../models/ReadingSession");

// POST /api/reading/sessions
const createReadingSession = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: "User is not authenticated" });
    }

    const {
      textTitle,
      duration,
      wordsRead,
      accuracy,
      sessionType,
    } = req.body;

    if (duration === undefined || Number(duration) < 0) {
      return res.status(400).json({
        message: "A valid reading duration is required",
      });
    }

    const session = await ReadingSession.create({
      user: userId,
      textTitle: textTitle || "Reading session",
      duration: Number(duration), // seconds
      wordsRead: Number(wordsRead) || 0,
      accuracy: accuracy === undefined ? null : Number(accuracy),
      sessionType: sessionType || "reading",
      completedAt: new Date(),
    });

    return res.status(201).json({
      message: "Reading session saved successfully",
      session,
    });
  } catch (error) {
    console.error("Error creating reading session:", error);

    return res.status(500).json({
      message: "Unable to save reading session",
    });
  }
};

// GET /api/reading/sessions
const getReadingSessions = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: "User is not authenticated" });
    }

    const sessions = await ReadingSession.find({ user: userId })
      .sort({ completedAt: -1 });

    return res.status(200).json({
      count: sessions.length,
      sessions,
    });
  } catch (error) {
    console.error("Error fetching reading sessions:", error);

    return res.status(500).json({
      message: "Unable to fetch reading sessions",
    });
  }
};

// GET /api/reading/sessions/:id
const getReadingSessionById = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: "User is not authenticated" });
    }

    const session = await ReadingSession.findOne({
      _id: req.params.id,
      user: userId,
    });

    if (!session) {
      return res.status(404).json({
        message: "Reading session not found",
      });
    }

    return res.status(200).json({ session });
  } catch (error) {
    console.error("Error fetching reading session:", error);

    return res.status(500).json({
      message: "Unable to fetch reading session",
    });
  }
};

module.exports = {
  createReadingSession,
  getReadingSessions,
  getReadingSessionById,
};