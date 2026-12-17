// const express = require("express");
// const { protect } = require("../middleware/auth");
// const CycleData = require("../models/CycleData");

// const router = express.Router();

// // Every route requires a valid login.
// router.use(protect);

// // Get the logged-in user's cycle data.
// router.get("/", async (req, res) => {
//   try {
//     let data = await CycleData.findOne({ user: req.user._id });

//     if (!data) {
//       data = await CycleData.create({ user: req.user._id });
//     }

//     res.json({
//       success: true,
//       data: {
//         lastPeriod: data.lastPeriod,
//         cycleLength: data.cycleLength,
//         periodDuration: data.periodDuration,
//         periods: data.periods,
//         wellnessHistory: data.wellnessHistory,
//       },
//     });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: "Unable to load cycle data.",
//     });
//   }
// });

// // Save the logged-in user's cycle data.
// router.put("/", async (req, res) => {
//   try {
//     const {
//       lastPeriod = "",
//       cycleLength = 28,
//       periodDuration = 5,
//       periods = [],
//       wellnessHistory = [],
//     } = req.body;

//     if (
//       typeof lastPeriod !== "string" ||
//       !Number.isInteger(Number(cycleLength)) ||
//       Number(cycleLength) < 15 ||
//       Number(cycleLength) > 60 ||
//       !Number.isInteger(Number(periodDuration)) ||
//       Number(periodDuration) < 1 ||
//       Number(periodDuration) > 10 ||
//       !Array.isArray(periods) ||
//       !Array.isArray(wellnessHistory)
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Please check your cycle details.",
//       });
//     }

//     const data = await CycleData.findOneAndUpdate(
//       { user: req.user._id },
//       {
//         $set: {
//           lastPeriod,
//           cycleLength: Number(cycleLength),
//           periodDuration: Number(periodDuration),
//           periods,
//           wellnessHistory,
//         },
//         $setOnInsert: { user: req.user._id },
//       },
//       {
//         new: true,
//         upsert: true,
//         runValidators: true,
//         setDefaultsOnInsert: true,
//       }
//     );

//     res.json({
//       success: true,
//       message: "Your wellness data has been saved.",
//       data,
//     });
//   } catch (error) {
//     res.status(400).json({
//       success: false,
//       message: error.message || "Unable to save cycle data.",
//     });
//   }
// });

// module.exports = router;

const express = require("express");
const { protect } = require("../middleware/auth");
const CycleData = require("../models/CycleData");

const router = express.Router();

// Every route requires a valid login.
router.use(protect);

const publicData = (data) => ({
  lastPeriod: data.lastPeriod,
  cycleLength: data.cycleLength,
  periodDuration: data.periodDuration,
  cycleType: data.cycleType || "fixed",
  variationDirection: data.variationDirection || "late",
  variationDays: data.variationDays || 0,
  periods: data.periods,
  wellnessHistory: data.wellnessHistory,
});

// Get the logged-in user's cycle data.
router.get("/", async (req, res) => {
  try {
    let data = await CycleData.findOne({ user: req.user._id });

    if (!data) {
      data = await CycleData.create({ user: req.user._id });
    }

    res.json({ success: true, data: publicData(data) });
  } catch (error) {
    console.error("Load cycle data error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load cycle data.",
    });
  }
});

// Save the logged-in user's cycle data.
router.put("/", async (req, res) => {
  try {
    const {
      lastPeriod = "",
      cycleLength = 28,
      periodDuration = 5,
      cycleType = "fixed",
      variationDirection = "late",
      variationDays = 0,
      periods = [],
      wellnessHistory = [],
    } = req.body;

    if (
      typeof lastPeriod !== "string" ||
      !Number.isInteger(Number(cycleLength)) ||
      Number(cycleLength) < 15 ||
      Number(cycleLength) > 60 ||
      !Number.isInteger(Number(periodDuration)) ||
      Number(periodDuration) < 1 ||
      Number(periodDuration) > 10 ||
      !["fixed", "variable"].includes(cycleType) ||
      !["early", "late"].includes(variationDirection) ||
      !Number.isInteger(Number(variationDays)) ||
      Number(variationDays) < 0 ||
      Number(variationDays) > 15 ||
      !Array.isArray(periods) ||
      !Array.isArray(wellnessHistory) ||
      periods.length > 500 ||
      wellnessHistory.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please check your cycle details.",
      });
    }

    const data = await CycleData.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: {
          lastPeriod,
          cycleLength: Number(cycleLength),
          periodDuration: Number(periodDuration),
          cycleType,
          variationDirection,
          variationDays: Number(variationDays),
          periods,
          wellnessHistory,
        },
        $setOnInsert: { user: req.user._id },
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    res.json({
      success: true,
      message: "Your wellness data has been saved.",
      data: publicData(data),
    });
  } catch (error) {
    console.error("Save cycle data error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Unable to save cycle data.",
    });
  }
});

module.exports = router;