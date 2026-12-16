require("node:dns/promises").setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");

const app = express();

// 1) Middleware FIRST (order matters)
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());
app.use("/api/settings", require("./routes/settings"));
app.use("/api/conversations", require("./routes/conversations"));

// 2) Routes AFTER the middleware
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Femmely API is running successfully!",
  });
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/doctors", require("./routes/doctors"));
app.use("/api/conversations", require("./routes/conversations"));
app.use("/api/cycle", require("./routes/cycle"));
app.use("/api/profile", require("./routes/profile"));
app.use("/api/appointments", require("./routes/appointmentRoute"));
app.use("/api/video", require("./routes/video"));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", app: "Femmely" });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    app.listen(5000, () => {
      console.log("Femmely server running on port 5000");
    });
  })
  .catch((err) => {
    console.error("DB error:", err.message);
  });