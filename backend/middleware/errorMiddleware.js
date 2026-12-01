// middleware/errorMiddleware.js

// 404 - Route not found
const notFound = (req, res, next) => {
  const error = new Error(`Route not found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

// Global error handler
const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;

  // MongoDB invalid ObjectId
  if (err.name === "CastError") {
    statusCode = 400;
    err.message = "Invalid resource ID";
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    err.message = "This record already exists";
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    err.message = Object.values(err.errors)
      .map((error) => error.message)
      .join(", ");
  }

  // JWT errors
  if (
    err.name === "JsonWebTokenError" ||
    err.name === "TokenExpiredError"
  ) {
    statusCode = 401;
    err.message = "Invalid or expired authentication token";
  }

  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
    stack: process.env.NODE_ENV === "production" ? undefined : err.stack,
  });
};

module.exports = {
  notFound,
  errorHandler,
};