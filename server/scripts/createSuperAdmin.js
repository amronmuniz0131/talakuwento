require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Admin = require("../models/Admin");

async function main() {
  const { MONGO_URI, SUPERADMIN_NAME, SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD } = process.env;
  if (!MONGO_URI || !SUPERADMIN_NAME || !SUPERADMIN_EMAIL || !SUPERADMIN_PASSWORD) {
    throw new Error("Set MONGO_URI, SUPERADMIN_NAME, SUPERADMIN_EMAIL and SUPERADMIN_PASSWORD in .env.");
  }
  if (SUPERADMIN_PASSWORD.length < 12) {
    throw new Error("SUPERADMIN_PASSWORD must be at least 12 characters.");
  }
  await mongoose.connect(MONGO_URI);
  const email = SUPERADMIN_EMAIL.toLowerCase().trim();
  const existing = await Admin.findOne({ email });
  if (existing) {
    console.log("An account with this email already exists. No changes made.");
  } else {
    const password = await bcrypt.hash(SUPERADMIN_PASSWORD, 12);
    const admin = await Admin.create({
      fullName: SUPERADMIN_NAME.trim(),
      email,
      password,
      role: "super_admin"
    });
    console.log(`Super Admin created: ${admin.email}`);
  }
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
