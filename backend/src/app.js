const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const roomRoutes = require("./routes/rooms");
const userRoutes = require("./routes/users");

function createApp() {
  const app = express();

  const allowedOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: allowedOrigins.length > 0 ? allowedOrigins : true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/rooms", roomRoutes);
  app.use("/api/users", userRoutes);

  app.use((req, res) => {
    res.status(404).json({ error: "Route not found" });
  });

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err && err.name === "ValidationError") {
      const first = Object.values(err.errors)[0];
      return res.status(400).json({ error: first ? first.message : "Validation failed" });
    }
    if (err && err.name === "CastError") {
      return res.status(400).json({ error: "Invalid id" });
    }
    if (err && err.code === 11000) {
      return res.status(409).json({ error: "Duplicate value" });
    }
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

module.exports = { createApp };
