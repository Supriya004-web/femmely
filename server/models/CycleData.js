const mongoose = require("mongoose");

const cycleDataSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    lastPeriod: { type: String, default: "" },
    cycleLength: { type: Number, default: 28, min: 15, max: 60 },
    periodDuration: { type: Number, default: 5, min: 1, max: 10 },

    // New: fixed or variable cycle
    cycleType: { type: String, enum: ["fixed", "variable"], default: "fixed" },
    variationDirection: { type: String, enum: ["early", "late"], default: "late" },
    variationDays: { type: Number, default: 0, min: 0, max: 15 },

    periods: { type: [mongoose.Schema.Types.Mixed], default: [] },
    wellnessHistory: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.models.CycleData || mongoose.model("CycleData", cycleDataSchema);