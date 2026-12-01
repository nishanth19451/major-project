
const express = require("express");
const router = express.Router();

// Import progress controller
const {
  getProgressSummary,
} = require("../controllers/progressController");

// Import authentication middleware
const { protect } = require("../middleware/authMiddleware");

// Get progress summary of logged-in user
router.get("/summary", protect, getProgressSummary);

module.exports = router;
