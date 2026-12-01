const mongoose = require('mongoose')

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },

    profile: {
      age: {
        type: Number,
        min: 5,
        max: 100,
      },

      occupation: {
        type: String,
        trim: true,
        maxlength: 100,
      },

      bio: {
        type: String,
        trim: true,
        maxlength: 500,
      },
    },

    accessibility: {
      fontFamily: {
        type: String,
        default: 'system',
      },

      fontSize: {
        type: String,
        default: 'large',
      },

      lineSpacing: {
        type: String,
        default: 'relaxed',
      },

      letterSpacing: {
        type: String,
        default: 'normal',
      },

      readingWidth: {
        type: String,
        default: 'comfortable',
      },

      bionicReading: {
        type: Boolean,
        default: false,
      },

      lineFocus: {
        type: Boolean,
        default: false,
      },

      highContrast: {
        type: Boolean,
        default: false,
      },
    },
  },
  {
    timestamps: true,
  },
)

module.exports = mongoose.model('User', userSchema)