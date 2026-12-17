const express = require("express");
const crypto = require("crypto");
const dns = require("node:dns").promises;
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");

// Uses whichever bcrypt package your project already has
let bcrypt;
try {
  bcrypt = require("bcryptjs");
} catch {
  bcrypt = require("bcrypt");
}

const { protect } = require("../middleware/auth");
const User = require("../models/User");
const OtpCode = require("../models/OtpCode");
const { sendOtpEmail } = require("../utils/sendEmail");

const router = express.Router();

const OTP_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_SECONDS = 60;

// Token banane ka helper
const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

// The shape the frontend receives after a successful login or signup
const sessionResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  language: user.language,
  role: user.role,
  token: generateToken(user._id),
});

// ---- Real email check: the domain must be able to receive mail ----

async function emailDomainIsReal(email) {
  const domain = email.split("@")[1];
  if (!domain || !domain.includes(".")) return false;

  try {
    const records = await dns.resolveMx(domain);
    if (records && records.length > 0) return true;
  } catch (error) {
    if (error.code !== "ENODATA" && error.code !== "ENOTFOUND") {
      // DNS trouble on our side (timeout etc.): do not block real people
      return true;
    }
  }

  // Some domains receive mail without an MX record
  try {
    const addresses = await dns.resolve4(domain);
    return addresses.length > 0;
  } catch {
    return false;
  }
}

// ---- OTP helpers ----

const hashCode = (email, purpose, code) =>
  crypto
    .createHmac("sha256", process.env.JWT_SECRET)
    .update(`${email}:${purpose}:${code}`)
    .digest("hex");

const safeEqual = (a, b) => {
  const first = Buffer.from(a);
  const second = Buffer.from(b);
  return first.length === second.length && crypto.timingSafeEqual(first, second);
};

const makeCode = () => String(crypto.randomInt(0, 1000000)).padStart(6, "0");

// Creates or replaces the code for this email + purpose, then emails it.
// If a code was sent less than a minute ago, no new email is sent.
async function issueOtp(email, purpose, payload) {
  const existing = await OtpCode.findOne({ email, purpose });

  if (existing && Date.now() - existing.lastSentAt.getTime() < RESEND_SECONDS * 1000) {
    if (payload) {
      existing.payload = payload;
      await existing.save();
    }
    return;
  }

  const code = makeCode();

  const update = {
    codeHash: hashCode(email, purpose, code),
    attempts: 0,
    lastSentAt: new Date(),
    expiresAt: new Date(Date.now() + OTP_MINUTES * 60 * 1000),
  };
  if (payload) update.payload = payload;

  await OtpCode.findOneAndUpdate({ email, purpose }, { $set: update }, { upsert: true });

  await sendOtpEmail(email, code, purpose);
}

// Checks a code. Returns { record } when correct, or { error } when not.
async function checkCode(email, purpose, code) {
  const record = await OtpCode.findOne({ email, purpose });

  if (!record || record.expiresAt < new Date()) {
    return { error: { status: 400, message: "This code has expired. Please request a new one." } };
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    await OtpCode.deleteOne({ _id: record._id });
    return { error: { status: 429, message: "Too many wrong attempts. Please start again." } };
  }

  if (!safeEqual(hashCode(email, purpose, code), record.codeHash)) {
    record.attempts += 1;
    await record.save();
    const left = MAX_ATTEMPTS - record.attempts;
    return {
      error: {
        status: 400,
        message: left > 0 ? `Incorrect code. ${left} attempt(s) left.` : "Too many wrong attempts. Please start again.",
      },
    };
  }

  return { record };
}

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again in a few minutes." },
});

// POST /api/auth/signup  -> step 1: check details, email a code
router.post("/signup", otpLimiter, async (req, res) => {
  try {
    const { name, email, password, language } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "name, email and password is must" });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const normalizedEmail = normalizeEmail(email);

    if (!(await emailDomainIsReal(normalizedEmail))) {
      return res.status(400).json({ message: "Please enter a real email address." });
    }

    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(400).json({ message: "Already have an account" });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    await issueOtp(normalizedEmail, "signup", {
      name: String(name).trim(),
      passwordHash,
      language: ["en", "hi"].includes(language) ? language : "en",
    });

    res.json({
      otpRequired: true,
      purpose: "signup",
      email: normalizedEmail,
      message: `We sent a 6-digit code to ${normalizedEmail}.`,
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Could not send the verification email. Please try again." });
  }
});

// POST /api/auth/login  -> step 1: check password, email a code
router.post("/login", otpLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "enter Email or Password" });
    }

    const normalizedEmail = normalizeEmail(email);

    // password by default hidden hai, isliye .select("+password")
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Email or password is wrong" });
    }

    await issueOtp(normalizedEmail, "login");

    res.json({
      otpRequired: true,
      purpose: "login",
      email: normalizedEmail,
      message: `We sent a 6-digit code to ${normalizedEmail}.`,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Could not send the verification email. Please try again." });
  }
});

// POST /api/auth/verify-otp  -> step 2: check the code, then give the token
router.post("/verify-otp", otpLimiter, async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const purpose = req.body.purpose;
    const code = String(req.body.code || "").trim();

    if (!["signup", "login"].includes(purpose) || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: "Please enter the 6-digit code." });
    }

    const result = await checkCode(email, purpose, code);
    if (result.error) {
      return res.status(result.error.status).json({ message: result.error.message });
    }

    const record = result.record;

    // Correct code: use it only once
    await OtpCode.deleteOne({ _id: record._id });

    let user;

    if (purpose === "signup") {
      if (await User.findOne({ email })) {
        return res.status(400).json({ message: "Already have an account" });
      }

      const { name, passwordHash, language } = record.payload || {};
      if (!name || !passwordHash) {
        return res.status(400).json({ message: "Please sign up again." });
      }

      // Create with a throw-away password, then store the real hash directly,
      // so the password is never hashed twice by a model hook
      user = await User.create({
        name,
        email,
        password: crypto.randomBytes(16).toString("hex"),
        language,
      });
      await User.updateOne({ _id: user._id }, { $set: { password: passwordHash } });
    } else {
      user = await User.findOne({ email });
      if (!user) {
        return res.status(400).json({ message: "Account not found." });
      }
    }

    res.status(purpose === "signup" ? 201 : 200).json(sessionResponse(user));
  } catch (err) {
    console.error("Verify OTP error:", err);
    res.status(500).json({ message: "Could not verify the code. Please try again." });
  }
});

// POST /api/auth/forgot-password  -> email a code (same answer whether or not the account exists)
router.post("/forgot-password", otpLimiter, async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    if (!email) {
      return res.status(400).json({ message: "Please enter your email address." });
    }

    if (!(await emailDomainIsReal(email))) {
      return res.status(400).json({ message: "Please enter a real email address." });
    }

    const user = await User.findOne({ email });
    if (user) {
      await issueOtp(email, "reset");
    }

    res.json({
      otpRequired: true,
      purpose: "reset",
      email,
      message: `If an account exists for ${email}, we sent a 6-digit code to it.`,
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    res.status(500).json({ message: "Could not send the email. Please try again." });
  }
});

// POST /api/auth/reset-password  -> check the code and set the new password
router.post("/reset-password", otpLimiter, async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const code = String(req.body.code || "").trim();
    const newPassword = String(req.body.newPassword || "");

    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: "Please enter the 6-digit code." });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters." });
    }

    const result = await checkCode(email, "reset", code);
    if (result.error) {
      return res.status(result.error.status).json({ message: result.error.message });
    }

    const user = await User.findOne({ email });
    if (!user) {
      await OtpCode.deleteOne({ _id: result.record._id });
      return res.status(400).json({ message: "Account not found." });
    }

    // Saving through the model lets its own password hook hash the password
    user.password = newPassword;
    await user.save();

    await OtpCode.deleteOne({ _id: result.record._id });

    res.json({ message: "Your password has been changed. Please login with the new password." });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({ message: "Could not change the password. Please try again." });
  }
});

// POST /api/auth/resend-otp  -> send a fresh code (not more than once a minute)
router.post("/resend-otp", otpLimiter, async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const purpose = req.body.purpose;

    if (!["signup", "login", "reset"].includes(purpose)) {
      return res.status(400).json({ message: "Invalid request." });
    }

    const record = await OtpCode.findOne({ email, purpose });

    if (!record) {
      // For password reset we never reveal whether an account exists
      if (purpose === "reset") {
        return res.json({ message: `If an account exists for ${email}, a new code was sent.` });
      }
      return res.status(400).json({ message: "Please start again." });
    }

    const waitMs = RESEND_SECONDS * 1000 - (Date.now() - record.lastSentAt.getTime());
    if (waitMs > 0) {
      return res.status(429).json({
        message: `Please wait ${Math.ceil(waitMs / 1000)} seconds before asking for a new code.`,
      });
    }

    await issueOtp(email, purpose);

    res.json({ message: `A new code was sent to ${email}.` });
  } catch (err) {
    console.error("Resend OTP error:", err);
    res.status(500).json({ message: "Could not send the email. Please try again." });
  }
});

// GET /api/auth/me (protected)
router.get("/me", protect, (req, res) => {
  res.json({
    _id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    language: req.user.language,
    role: req.user.role,
  });
});

module.exports = router;