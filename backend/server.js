
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");

// Load environment variables
dotenv.config();

// Import routes
const userRoutes = require("./routes/userRoutes");
const authRoutes = require("./routes/authRoutes");
const readingRoutes = require("./routes/readingRoutes");
const progressRoutes = require("./routes/progressRoutes");
const assessmentRoutes = require('./routes/assessmentRoutes')

// Import middleware
const notFound = require("./middleware/notFoundMiddleware");
const { errorHandler } = require("./middleware/errorMiddleware");

// Initialize Express
const app = express();

// Basic middleware
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API welcome route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to ReadEase API",
  });
});

// Health check route
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "ReadEase server is running",
  });
});

// API routes
app.use("/api/users", userRoutes);
app.use("/api/reading", readingRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/auth", authRoutes);
app.use('/api/assessment', assessmentRoutes)

// 404 middleware
app.use(notFound);

// Global error handler (must be last)
app.use(errorHandler);

// MongoDB connection and server startup
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in the .env file");
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing in the .env file");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully");

    app.listen(PORT, () => {
      console.log(`ReadEase server running on port ${PORT}`);
      console.log(`API URL: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();

module.exports = app;
