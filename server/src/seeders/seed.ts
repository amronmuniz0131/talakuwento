import "dotenv/config";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../config/db";
import { Admin } from "../models/Admin";
import { User } from "../models/User";
import { generateLoginCode, hashLoginCode } from "../utils";

async function seed() {
  const adminPassword = process.env.ADMIN_DEFAULT_PASSWORD;
  if (!adminPassword || adminPassword.length < 12) {
    throw new Error("Set ADMIN_DEFAULT_PASSWORD to at least 12 characters in .env");
  }
  await connectDB();

  // Seed is repeatable: it replaces only the five demo admin accounts and their users.
  const oldAdmins = await Admin.find({ username: /^admin[1-5]$/ }).select("_id");
  const oldIds = oldAdmins.map(a => a._id);
  if (oldIds.length) await User.deleteMany({ adminId: { $in: oldIds } });
  await Admin.deleteMany({ username: /^admin[1-5]$/ });

  const passwordHash = await bcrypt.hash(adminPassword, 12);
  const credentials: Array<{ adminUsername: string; adminPassword: string; users: Array<{ username: string; loginCode: string }> }> = [];

  for (let a = 1; a <= 5; a++) {
    const admin = await Admin.create({
      adminName: `Admin ${a}`,
      username: `admin${a}`,
      passwordHash,
      role: "admin"
    });
    const users: Array<{ username: string; loginCode: string }> = [];
    for (let u = 1; u <= 50; u++) {
      const username = `admin${a}_user${String(u).padStart(3, "0")}`;
      const loginCode = generateLoginCode();
      await User.create({ adminId: admin._id, username, loginCodeHash: hashLoginCode(loginCode), role: "user" });
      users.push({ username, loginCode });
    }
    credentials.push({ adminUsername: `admin${a}`, adminPassword, users });
  }

  const output = path.resolve(process.cwd(), "seed-credentials.json");
  fs.writeFileSync(output, JSON.stringify(credentials, null, 2), { mode: 0o600 });
  console.log(`Seed complete: 5 admins and 250 users created.`);
  console.log(`One-time user login codes saved to ${output}. Keep this file private and delete it after securely distributing codes.`);
  await mongoose.disconnect();
}

seed().catch(async error => {
  console.error(error);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
