const mongoose = require("mongoose");

const periodSchema = new mongoose.Schema(
  {
    start: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    duration: {
      type: Number,
      min: 1,
      max: 10,
      default: 5,
    },
  },
  { _id: false }
);

const wellnessSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    date: { type: String, required: true },
    mood: { type: String, required: true },
    energy: { type: Number, min: 1, max: 5, required: true },
    symptoms: { type: [String], default: [] },
  },
  { _id: false }
);

const cycleDataSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    lastPeriod: { type: String, default: "" },
    cycleLength: { type: Number, min: 15, max: 60, default: 28 },
    periodDuration: { type: Number, min: 1, max: 10, default: 5 },
    periods: { type: [periodSchema], default: [] },
    wellnessHistory: { type: [wellnessSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CycleData", cycleDataSchema);