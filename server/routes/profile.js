const express = require("express");
const { protect } = require("../middleware/auth");
const UserProfile = require("../models/UserProfile");

const router = express.Router();
router.use(protect);

const AGE_RANGES = ["under-15", "15-17", "18-24", "25-34", "35-44", "45-54", "55-plus"];
const GENDERS = ["female", "non-binary", "transgender", "prefer-not-to-say"];
const LIFE_STAGES = ["periods", "trying", "pregnant", "postpartum", "menopause", "exploring"];

const cleanList = (list) =>
  Array.isArray(list)
    ? list
        .filter((x) => typeof x === "string")
        .map((x) => x.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 20)
    : null;

// Get profile (does not create one)
router.get("/", async (req, res) => {
  try {
    const profile = await UserProfile.findOne({ user: req.user._id });
    res.json({
      success: true,
      data: profile
        ? {
            ageRange: profile.ageRange,
            gender: profile.gender,
            lifeStage: profile.lifeStage,
            concerns: profile.concerns,
            reasons: profile.reasons,
            onboardingCompleted: profile.onboardingCompleted,
          }
        : { onboardingCompleted: false },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Unable to load profile." });
  }
});

// Save profile (onboarding or later edits)
router.put("/", async (req, res) => {
  try {
    const { ageRange, gender, lifeStage } = req.body;
    const concerns = cleanList(req.body.concerns);
    const reasons = cleanList(req.body.reasons);

    if (
      !AGE_RANGES.includes(ageRange) ||
      !GENDERS.includes(gender) ||
      !LIFE_STAGES.includes(lifeStage) ||
      !concerns ||
      !reasons
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all the questions.",
      });
    }

    const profile = await UserProfile.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: { ageRange, gender, lifeStage, concerns, reasons, onboardingCompleted: true },
        $setOnInsert: { user: req.user._id },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.json({
      success: true,
      data: {
        ageRange: profile.ageRange,
        gender: profile.gender,
        lifeStage: profile.lifeStage,
        concerns: profile.concerns,
        reasons: profile.reasons,
        onboardingCompleted: profile.onboardingCompleted,
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: "Unable to save profile." });
  }
});

module.exports = router;