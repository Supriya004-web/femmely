require("dotenv").config();
const nodemailer = require("nodemailer");

const user = process.env.EMAIL_USER;
const pass = process.env.EMAIL_PASS;

console.log("EMAIL_USER:", user || "(missing)");
console.log("EMAIL_PASS length:", (pass || "").length, "(should be 16)");

if (!user || !pass) {
  console.log("Missing EMAIL_USER or EMAIL_PASS in server/.env");
  process.exit(1);
}

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: { user, pass },
});

transporter
  .verify()
  .then(() => console.log("OK: Gmail login works. Codes can be sent."))
  .catch((error) => console.log("FAILED:", error.code, "-", error.message));