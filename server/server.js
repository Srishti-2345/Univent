import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";


import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import clubRoutes from "./routes/clubRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import volunteerRoutes from "./routes/volunteerRoutes.js";
import financeRoutes from "./routes/financeRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import operatorRoutes from "./routes/operatorRoutes.js";
import { startNotificationWorker } from "./services/notificationService.js";
import { ensureBucket } from "./config/objectStorage.js";
import { buildCorsOptions, validateSecurityEnv } from "./config/security.js";

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(cors(buildCorsOptions()));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/clubs", clubRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/volunteers", volunteerRoutes);
app.use("/api/finances", financeRoutes);
app.use("/api/audit-logs", auditRoutes);
app.use("/api/operators", operatorRoutes);

// Root route
app.get("/", (req, res) => {
  res.send("Express server is running!");
});

// Health check route
app.get("/health", (req, res) => {
  const isDatabaseConnected = mongoose.connection.readyState === 1;

  res.status(isDatabaseConnected ? 200 : 503).json({
    success: isDatabaseConnected,
    message: isDatabaseConnected
      ? "Server and database are healthy"
      : "Database connection is not ready",
    data: {
      database: isDatabaseConnected ? "connected" : "disconnected",
    },
  });
});
// Handle file upload and other API errors.
app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  // File exceeds the configured 5 MB limit.
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      success: false,
      message: "Image size must not exceed 5 MB",
    });
  }

  // Unsupported file type or other Multer upload errors.
  if (
    error.name === "MulterError" ||
    error.message === "Only JPEG, PNG, and WebP images are allowed."
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (error.status === 403) {
    return res.status(403).json({
      success: false,
      message: error.message || "Forbidden",
    });
  }

  console.error("Unexpected server error:", error);

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});
// Start server only after security env validation and MongoDB connection
const startServer = async () => {
  try {
    validateSecurityEnv();
    await connectDB();

    // Connect to object storage and ensure the bucket exists.
    await ensureBucket();
    startNotificationWorker();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};
startServer();
