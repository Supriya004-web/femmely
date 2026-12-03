const express = require("express");
const Doctor = require("../models/Doctor");
const mongoose = require("mongoose");
const router = express.Router();

// GET /api/doctors?city=&gender=&mode=&specialization=&language=&maxFee=
router.get("/", async (req, res) => {
  try {
    const { city, gender, mode, specialization, language, maxFee } = req.query;

    // Sirf verified doctors dikhayenge
    const filter = { verified: true };

    if (city) filter.city = new RegExp(`^${city}$`, "i");
    if (gender) filter.gender = gender;
    if (mode) filter.mode = mode; // "online" ya "offline"
    if (specialization) filter.specialization = specialization;
    if (language) filter.languages = new RegExp(`^${language}$`, "i");
    if (maxFee) filter.fee = { $lte: Number(maxFee) };

    const doctors = await Doctor.find(filter).sort({ rating: -1 });

    res.json({ count: doctors.length, doctors });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/doctors/:id
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID",
      });
    }

    const doctor = await Doctor.findOne({
      _id: req.params.id,
      verified: true,
    });
    if (!doctor) {
      return res.status(404).json({ message: "Doctor nahi mila" });
    }
    res.json(doctor);
  } catch (err) {
    res.status(400).json({ message: "Galat doctor ID" });
  }
});

module.exports = router;