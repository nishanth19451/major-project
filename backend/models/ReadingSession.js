const mongoose = require("mongoose");

const readingSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    textTitle: {
      type: String,
      trim: true,
      default: "Reading session",
    },

    duration: {
      type: Number,
      required: true,
      min: 0, // Duration in seconds
    },

    wordsRead: {
      type: Number,
      default: 0,
      min: 0,
    },

    accuracy: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },

    sessionType: {
      type: String,
      enum: ["reading", "text-assistance", "realtime-reader"],
      default: "reading",
    },

    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Improve queries that retrieve a user's reading history.
readingSessionSchema.index({ user: 1, completedAt: -1 });

const ReadingSession = mongoose.model(
  "ReadingSession",
  readingSessionSchema
);

module.exports = ReadingSession;