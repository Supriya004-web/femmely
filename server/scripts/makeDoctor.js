require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");

const email = (process.argv[2] || "").trim().toLowerCase();

if (!email) {
  console.log("Usage: node scripts/makeDoctor.js the-real-email@gmail.com");
  process.exit(1);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    const user = await User.findOneAndUpdate(
      { email },
      { $set: { role: "doctor" } },
      { returnDocument: "after" }
    );

    if (user) {
      console.log(`${user.email} is now a doctor (id: ${user._id})`);
    } else {
      const all = await User.find().select("email").limit(20);
      console.log("No user with that email. Accounts that exist:");
      all.forEach((u) => console.log(" -", u.email));
    }
    process.exit(0);
  })
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });