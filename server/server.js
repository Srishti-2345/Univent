import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import clubRoutes from "./routes/clubRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import volunteerRoutes from "./routes/volunteerRoutes.js";
import financeRoutes from "./routes/financeRoutes.js";
import { startNotificationWorker } from "./services/notificationService.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/clubs", clubRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/volunteers", volunteerRoutes);
app.use("/api/finances", financeRoutes);

app.get("/", (req, res) => {
  res.send("Express server is running!");
});

connectDB().then(() => {
  startNotificationWorker();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
