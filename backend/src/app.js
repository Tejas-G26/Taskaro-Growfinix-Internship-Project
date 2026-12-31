const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const taskRoutes = require("./routes/task.routes");
const errorHandler = require("./middleware/error.middleware");

const app = express();

app.disable("x-powered-by");
app.set("query parser", "simple");

// Allow the local frontend to call the API.
const origins = (process.env.CORS_ORIGIN ||
  "http://localhost:5500,http://127.0.0.1:5500").split(",").map(origin => origin.trim());

app.use((req, res, next) => {
  if (req.headers.origin && !origins.includes(req.headers.origin)) {
    return res.status(403).json({ success: false, message: "Origin is not allowed" });
  }
  next();
});
app.use(cors({ origin: origins, exposedHeaders: ["Location"] }));
app.use(express.json({ limit: "32kb" }));

// Health check: is the database connected?
app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    success: connected,
    message: connected ? "Taskaro API is running" : "Database unavailable",
  });
});

// Prevent database requests when the connection is down.
app.use("/api/tasks", (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ success: false, message: "Database unavailable" });
  }
  next();
});

app.use("/api/tasks", taskRoutes);

// Handle unknown routes and errors. These must be last.
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});
app.use(errorHandler);

module.exports = app;
