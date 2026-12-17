// const mongoose = require("mongoose");

// const userProfileSchema = new mongoose.Schema(
//   {
//     user: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//       unique: true,
//     },
//     ageRange: { type: String, default: "" },
//     gender: { type: String, default: "" },
//     lifeStage: { type: String, default: "" },
//     concerns: { type: [String], default: [] },
//     concernsOther: { type: String, default: "", maxlength: 500 },
//     reasons: { type: [String], default: [] },
//     reasonsOther: { type: String, default: "", maxlength: 500 },
//     onboardingCompleted: { type: Boolean, default: false },
//   },
//   { timestamps: true }
// );

// module.exports = mongoose.models.UserProfile || mongoose.model("UserProfile", userProfileSchema);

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

    // Question 4: how the body feels
    concerns: { type: [String], default: [] },
    concernsOther: { type: String, default: "", maxlength: 500 },

    // Question 5: medical history (kept separate from question 4)
    medicalHistory: { type: [String], default: [] },
    medicalHistoryOther: { type: String, default: "", maxlength: 500 },
    medicalHistoryShareWithAI: { type: Boolean, default: true },
    medicalHistoryUpdatedAt: { type: Date },

    // Old question 5 (no longer collected; kept so old data is not lost)
    reasons: { type: [String], default: [] },
    reasonsOther: { type: String, default: "", maxlength: 500 },

    onboardingCompleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.models.UserProfile || mongoose.model("UserProfile", userProfileSchema);