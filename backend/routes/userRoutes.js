const express = require("express");
const router = express.Router();

const {
  getCurrentUser,
  updateCurrentUser,
} = require("../controllers/userController");

const { protect } = require("../middleware/authMiddleware");

// Get the logged-in user's profile
router.get("/me", protect, getCurrentUser);

// Update the logged-in user's profile
router.patch("/me", protect, updateCurrentUser);

module.exports = router;