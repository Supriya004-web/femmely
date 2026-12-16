const mongoose = require("mongoose");

const userProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    ageRange: { type: String, default: "" },
    gender: { type: String, default: "" },
    lifeStage: { type: String, default: "" },
    concerns: { type: [String], default: [] },
    reasons: { type: [String], default: [] },
    onboardingCompleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("UserProfile", userProfileSchema);