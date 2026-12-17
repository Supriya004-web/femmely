const nodemailer = require("nodemailer");

let transporter = null;

const getTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return null;

  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }
  return transporter;
};

const ACTIONS = {
  signup: "finish creating your account",
  login: "log in",
  reset: "reset your password",
};

async function sendOtpEmail(to, code, purpose) {
  const mailer = getTransporter();

  // No email setup: show the code in the terminal (development only)
  if (!mailer) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email is not configured on the server.");
    }
    console.log(`[DEV] ${purpose} code for ${to}: ${code}`);
    return;
  }

  const action = ACTIONS[purpose] || "verify your email";

  await mailer.sendMail({
    from: `"Femmely" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
    to,
    subject: `Your Femmely verification code: ${code}`,
    text: `Your Femmely code to ${action} is ${code}. It expires in 10 minutes. If this was not you, please ignore this email and do not share the code.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px;border:1px solid #f3d3de;border-radius:16px">
        <h2 style="color:#a3295c;margin:0 0 8px">Femmely</h2>
        <p style="color:#444">Use this code to ${action}:</p>
        <p style="font-size:34px;letter-spacing:8px;font-weight:bold;color:#a3295c;margin:16px 0">${code}</p>
        <p style="color:#666;font-size:13px">It expires in 10 minutes. If this was not you, ignore this email and never share the code with anyone.</p>
      </div>`,
  });
}

module.exports = { sendOtpEmail };