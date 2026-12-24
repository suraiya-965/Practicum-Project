const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");

async function seedAdmin() {
  const email = (
    process.argv[2] ||
    process.env.ADMIN_EMAIL ||
    "admin@englishjanala.com"
  )
    .trim()
    .toLowerCase();

  const password =
    process.argv[3] || process.env.ADMIN_PASSWORD || "Admin@1234";

  const name = (
    process.argv[4] ||
    process.env.ADMIN_NAME ||
    "English Janala Admin"
  ).trim();

  if (password.length < 6) {
    console.error("Password must be at least 6 characters long.");
    process.exit(1);
  }

  try {
    await connectDB();

    const hashedPassword = await bcrypt.hash(password, 10);
    const existing = await User.findOne({ email });

    if (existing) {
      existing.name = name;
      existing.password = hashedPassword;
      existing.role = "admin";
      await existing.save();
      console.log(`Updated existing user as Admin: ${email}`);
    } else {
      await User.create({
        name,
        email,
        password: hashedPassword,
        role: "admin",
      });
      console.log(`Created new Admin account: ${email}`);
    }
  } catch (error) {
    console.error("Failed to seed admin:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin();
