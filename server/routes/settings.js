const express = require("express");
const mongoose = require("mongoose");
const { protect } = require("../middleware/auth");
const User = require("../models/User");

// Uses whichever bcrypt package your project already has
let bcrypt;
try {
  bcrypt = require("bcryptjs");
} catch {
  bcrypt = require("bcrypt");
}

const router = express.Router();
router.use(protect);

// Looks up a model that was registered elsewhere (returns null if it does not exist)
const model = (name) => mongoose.models[name] || null;

const passwordMatches = async (user, plain) => {
  if (typeof user.matchPassword === "function") return user.matchPassword(plain);
  return bcrypt.compare(plain, user.password);
};

// GET /api/settings  -> account details
router.get("/", async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });

    res.json({
      success: true,
      data: {
        name: user.name,
        email: user.email,
        language: user.language || "en",
        role: user.role || "patient",
        createdAt: user.createdAt || null,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Unable to load settings." });
  }
});

// PUT /api/settings/profile  -> name + language
router.put("/profile", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const language = req.body.language;

    if (name.length < 2 || name.length > 60) {
      return res.status(400).json({ success: false, message: "Name should be 2 to 60 characters." });
    }
    if (!["en", "hi"].includes(language)) {
      return res.status(400).json({ success: false, message: "Please choose a valid language." });
    }

    const user = await mongoose
      .model("User")
      .findByIdAndUpdate(req.user._id, { name, language }, { new: true, runValidators: true })
      .select("-password");

    res.json({
      success: true,
      message: "Your details have been updated.",
      data: { name: user.name, language: user.language || language },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: "Unable to update your details." });
  }
});

// PUT /api/settings/password  -> change password
router.put("/password", async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
      return res.status(400).json({ success: false, message: "Please fill in both passwords." });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: "New password must be at least 6 characters." });
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({ success: false, message: "New password must be different from the current one." });
    }

    const User = mongoose.model("User");
    const user = await User.findById(req.user._id).select("+password");
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });

    if (!(await passwordMatches(user, currentPassword))) {
      return res.status(400).json({ success: false, message: "Current password is incorrect." });
    }

    // updateOne skips any "pre save" hash hook, so the password is never hashed twice
    const hashed = await bcrypt.hash(newPassword, 10);
    await User.updateOne({ _id: user._id }, { $set: { password: hashed } });

    res.json({ success: true, message: "Your password has been changed." });
  } catch (error) {
    res.status(500).json({ success: false, message: "Unable to change password." });
  }
});

// GET /api/settings/export  -> everything stored about this user
router.get("/export", async (req, res) => {
  try {
    const id = req.user._id;

    const [user, cycle, profile, conversations, appointments] = await Promise.all([
      mongoose.model("User").findById(id).select("-password").lean(),
      model("CycleData")?.findOne({ user: id }).lean(),
      model("UserProfile")?.findOne({ user: id }).lean(),
      model("Conversation")?.find({ user: id }).lean(),
      model("Appointment")?.find({ patientId: id }).lean(),
    ]);

    res.json({
      exportedAt: new Date().toISOString(),
      account: user,
      cycleData: cycle || null,
      healthProfile: profile || null,
      conversations: conversations || [],
      appointments: appointments || [],
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Unable to export your data." });
  }
});

// DELETE /api/settings/account  -> delete account and all data
router.delete("/account", async (req, res) => {
  try {
    const { password } = req.body || {};
    if (typeof password !== "string" || !password) {
      return res.status(400).json({ success: false, message: "Please enter your password to confirm." });
    }

    const User = mongoose.model("User");
    const user = await User.findById(req.user._id).select("+password");
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });

    if (!(await passwordMatches(user, password))) {
      return res.status(400).json({ success: false, message: "Password is incorrect." });
    }

    const id = user._id;
    await Promise.all([
      model("CycleData")?.deleteMany({ user: id }),
      model("UserProfile")?.deleteMany({ user: id }),
      model("Conversation")?.deleteMany({ user: id }),
      model("Appointment")?.deleteMany({ patientId: id }),
    ]);
    await User.deleteOne({ _id: id });

    res.json({ success: true, message: "Your account has been deleted." });
  } catch (error) {
    res.status(500).json({ success: false, message: "Unable to delete your account." });
  }
  console.error("Settings error:", error);
});

module.exports = router;