
const mongoose = require('mongoose')

const assessmentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    score: {
      type: Number,
      default: 0,
    },

    accuracy: {
      type: Number,
      default: 0,
    },

    result: {
      type: String,
      default: '',
    },

    duration: {
      type: Number,
      default: 0,
    },

    assessmentType: {
      type: String,
      default: 'Reading Assessment',
    },

    metrics: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Assessment', assessmentSchema)
