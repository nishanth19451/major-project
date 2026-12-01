const mongoose = require("mongoose");

const userSettingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // Font accessibility settings
    fontFamily: {
      type: String,
      enum: [
        "Arial",
        "OpenDyslexic",
        "Verdana",
        "Comic Sans MS",
        "Segoe UI",
      ],
      default: "Arial",
    },

    fontSize: {
      type: Number,
      default: 18,
      min: 12,
      max: 32,
    },

    // Text appearance
    lineSpacing: {
      type: Number,
      default: 1.5,
      min: 1,
      max: 3,
    },

    letterSpacing: {
      type: Number,
      default: 0.5,
      min: 0,
      max: 5,
    },

    wordSpacing: {
      type: Number,
      default: 2,
      min: 0,
      max: 10,
    },

    // Reading preferences
    readingMode: {
      type: String,
      enum: ["normal", "bionic", "highlight"],
      default: "normal",
    },

    focusLine: {
      type: Boolean,
      default: false,
    },

    textToSpeech: {
      type: Boolean,
      default: false,
    },

    speechSpeed: {
      type: Number,
      default: 1,
      min: 0.5,
      max: 2,
    },

    // Display preferences
    theme: {
      type: String,
      enum: ["light", "dark", "cream"],
      default: "light",
    },

    backgroundColor: {
      type: String,
      default: "#FFFFFF",
    },

    textColor: {
      type: String,
      default: "#222222",
    },
  },
  {
    timestamps: true,
  }
);

const UserSettings = mongoose.model("UserSettings", userSettingSchema);

module.exports = UserSettings;