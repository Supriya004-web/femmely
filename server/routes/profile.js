


// const express = require("express");
// const { protect } = require("../middleware/auth");
// const UserProfile = require("../models/UserProfile");

// const router = express.Router();
// router.use(protect);

// const AGE_RANGES = ["under-15", "15-17", "18-24", "25-34", "35-44", "45-54", "55-plus"];
// const GENDERS = ["female", "non-binary", "transgender", "prefer-not-to-say"];
// const LIFE_STAGES = ["periods", "trying", "pregnant", "postpartum", "menopause", "exploring"];
// const OTHER = "Other";

// const cleanList = (list) =>
//   Array.isArray(list)
//     ? list
//         .filter((x) => typeof x === "string")
//         .map((x) => x.trim().slice(0, 80))
//         .filter(Boolean)
//         .slice(0, 20)
//     : null;

// // Free text written by the user: remove odd control characters, trim, limit length
// const cleanText = (value) =>
//   typeof value === "string"
//     ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ").trim().slice(0, 500)
//     : "";

// const publicProfile = (profile) => ({
//   ageRange: profile.ageRange,
//   gender: profile.gender,
//   lifeStage: profile.lifeStage,
//   concerns: profile.concerns,
//   concernsOther: profile.concernsOther || "",
//   reasons: profile.reasons,
//   reasonsOther: profile.reasonsOther || "",
//   onboardingCompleted: profile.onboardingCompleted,
// });

// // Get profile (does not create one)
// router.get("/", async (req, res) => {
//   try {
//     const profile = await UserProfile.findOne({ user: req.user._id });
//     res.json({
//       success: true,
//       data: profile ? publicProfile(profile) : { onboardingCompleted: false },
//     });
//   } catch (error) {
//     res.status(500).json({ success: false, message: "Unable to load profile." });
//   }
// });

// // Save profile (onboarding or later edits)
// router.put("/", async (req, res) => {
//   try {
//     const { ageRange, gender, lifeStage } = req.body;
//     const concerns = cleanList(req.body.concerns);
//     const reasons = cleanList(req.body.reasons);

//     if (
//       !AGE_RANGES.includes(ageRange) ||
//       !GENDERS.includes(gender) ||
//       !LIFE_STAGES.includes(lifeStage) ||
//       !concerns ||
//       !reasons
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Please complete all the questions.",
//       });
//     }

//     // The text box is only kept when "Other" is selected, and then it must be filled in
//     let concernsOther = "";
//     let reasonsOther = "";

//     if (concerns.includes(OTHER)) {
//       concernsOther = cleanText(req.body.concernsOther);
//       if (concernsOther.length < 2) {
//         return res.status(400).json({
//           success: false,
//           message: "Please describe your problem in the text box.",
//         });
//       }
//     }

//     if (reasons.includes(OTHER)) {
//       reasonsOther = cleanText(req.body.reasonsOther);
//       if (reasonsOther.length < 2) {
//         return res.status(400).json({
//           success: false,
//           message: "Please explain in the text box what you think is causing it.",
//         });
//       }
//     }

//     const profile = await UserProfile.findOneAndUpdate(
//       { user: req.user._id },
//       {
//         $set: {
//           ageRange,
//           gender,
//           lifeStage,
//           concerns,
//           concernsOther,
//           reasons,
//           reasonsOther,
//           onboardingCompleted: true,
//         },
//         $setOnInsert: { user: req.user._id },
//       },
//       { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
//     );

//     res.json({ success: true, data: publicProfile(profile) });
//   } catch (error) {
//     console.error("Save profile error:", error);
//     res.status(400).json({ success: false, message: "Unable to save profile." });
//   }
// });

// module.exports = router;

const express = require("express");
const { protect } = require("../middleware/auth");
const UserProfile = require("../models/UserProfile");

const router = express.Router();
router.use(protect);

const AGE_RANGES = ["under-15", "15-17", "18-24", "25-34", "35-44", "45-54", "55-plus"];
const GENDERS = ["female", "non-binary", "transgender", "prefer-not-to-say"];
const LIFE_STAGES = ["periods", "trying", "pregnant", "postpartum", "menopause", "exploring"];
const OTHER = "Other";
const NO_CONDITIONS = "No known medical conditions";
const MEDICAL_OPTIONS = [
  "Diabetes", "Thyroid", "PCOS", "PCOD", "Anemia",
  "Blood Pressure", "Endometriosis", OTHER, NO_CONDITIONS,
];

const cleanList = (list) =>
  Array.isArray(list)
    ? list
        .filter((x) => typeof x === "string")
        .map((x) => x.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 20)
    : null;

// Free text written by the user: remove odd control characters, trim, limit length
const cleanText = (value) =>
  typeof value === "string"
    ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ").trim().slice(0, 500)
    : "";

// Checks the medical history part of a request
function readMedical(body) {
  const raw = Array.isArray(body.medicalHistory)
    ? [...new Set(body.medicalHistory.filter((x) => typeof x === "string").map((x) => x.trim()))]
    : null;

  if (!raw || raw.length === 0 || raw.some((x) => !MEDICAL_OPTIONS.includes(x))) {
    return { error: "Please choose at least one option for your medical history." };
  }

  // "No known medical conditions" cannot be combined with other options
  const items = raw.includes(NO_CONDITIONS) ? [NO_CONDITIONS] : raw;

  let other = "";
  if (items.includes(OTHER)) {
    other = cleanText(body.medicalHistoryOther);
    if (other.length < 2) {
      return { error: "Please describe your medical condition in the text box." };
    }
  }

  return { items, other };
}

const publicProfile = (profile) => ({
  ageRange: profile.ageRange,
  gender: profile.gender,
  lifeStage: profile.lifeStage,
  concerns: profile.concerns,
  concernsOther: profile.concernsOther || "",
  medicalHistory: profile.medicalHistory || [],
  medicalHistoryOther: profile.medicalHistoryOther || "",
  medicalHistoryShareWithAI: profile.medicalHistoryShareWithAI !== false,
  medicalHistoryUpdatedAt: profile.medicalHistoryUpdatedAt || null,
  onboardingCompleted: profile.onboardingCompleted,
});

// Get profile (does not create one)
router.get("/", async (req, res) => {
  try {
    const profile = await UserProfile.findOne({ user: req.user._id });
    res.json({
      success: true,
      data: profile ? publicProfile(profile) : { onboardingCompleted: false },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Unable to load profile." });
  }
});

// Save the five onboarding answers
router.put("/", async (req, res) => {
  try {
    const { ageRange, gender, lifeStage } = req.body;
    const concerns = cleanList(req.body.concerns);

    if (
      !AGE_RANGES.includes(ageRange) ||
      !GENDERS.includes(gender) ||
      !LIFE_STAGES.includes(lifeStage) ||
      !concerns
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all the questions.",
      });
    }

    // Question 4: the text box is only kept when "Other" is selected
    let concernsOther = "";
    if (concerns.includes(OTHER)) {
      concernsOther = cleanText(req.body.concernsOther);
      if (concernsOther.length < 2) {
        return res.status(400).json({
          success: false,
          message: "Please describe your problem in the text box.",
        });
      }
    }

    // Question 5: medical history
    const medical = readMedical(req.body);
    if (medical.error) {
      return res.status(400).json({ success: false, message: medical.error });
    }

    const set = {
      ageRange,
      gender,
      lifeStage,
      concerns,
      concernsOther,
      medicalHistory: medical.items,
      medicalHistoryOther: medical.other,
      medicalHistoryUpdatedAt: new Date(),
      onboardingCompleted: true,
    };

    // Keep the person's existing sharing choice unless the request sets one
    if (typeof req.body.medicalHistoryShareWithAI === "boolean") {
      set.medicalHistoryShareWithAI = req.body.medicalHistoryShareWithAI;
    }

    const profile = await UserProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: set, $setOnInsert: { user: req.user._id } },
      { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.json({ success: true, data: publicProfile(profile) });
  } catch (error) {
    console.error("Save profile error:", error);
    res.status(400).json({ success: false, message: "Unable to save profile." });
  }
});

// Edit only the medical history (from the Dashboard card)
router.put("/medical-history", async (req, res) => {
  try {
    const medical = readMedical(req.body);
    if (medical.error) {
      return res.status(400).json({ success: false, message: medical.error });
    }

    const profile = await UserProfile.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: {
          medicalHistory: medical.items,
          medicalHistoryOther: medical.other,
          medicalHistoryShareWithAI: req.body.medicalHistoryShareWithAI !== false,
          medicalHistoryUpdatedAt: new Date(),
        },
      },
      { returnDocument: "after", runValidators: true }
    );

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Please complete the health questions first.",
      });
    }

    res.json({ success: true, data: publicProfile(profile) });
  } catch (error) {
    console.error("Save medical history error:", error);
    res.status(400).json({ success: false, message: "Unable to save your medical history." });
  }
});

module.exports = router;