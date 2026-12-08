import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { registerReminderListener } from "./events/reminderListener.js";

registerReminderListener();

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
  })
);
app.use(express.json());
app.use(requestLogger);

const healthHandler = (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "medislot-backend",
    timestamp: new Date().toISOString(),
  });
};

app.get("/api/health", healthHandler);
app.get("/api/v1/health", healthHandler);

app.use("/api/auth", authRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/appointments", appointmentRoutes);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/doctors", doctorRoutes);
app.use("/api/v1/appointments", appointmentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
