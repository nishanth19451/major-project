const express = require("express");
const router = express.Router();

const {
  createReadingSession,
  getReadingSessions,
  getReadingSessionById,
} = require("../controllers/readingController");

const { protect } = require("../middleware/authMiddleware");

// Create a new reading session
router.post("/sessions", protect, createReadingSession);

// Get all reading sessions for the logged-in user
router.get("/sessions", protect, getReadingSessions);

// Get a particular reading session
router.get("/sessions/:id", protect, getReadingSessionById);

module.exports = router;