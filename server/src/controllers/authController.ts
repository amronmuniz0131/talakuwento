import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Admin } from "../models/Admin";
import { User } from "../models/User";
import { hashLoginCode, signToken } from "../utils";

const adminSchema = z.object({ username: z.string().min(3).max(40), password: z.string().min(8).max(100) });
const userSchema = z.object({ code: z.string().min(8).max(40) });

export async function adminLogin(req: Request, res: Response) {
  const parsed = adminSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid username or password format" });
  const admin = await Admin.findOne({ username: parsed.data.username.toLowerCase() }).select("+passwordHash");
  if (!admin || !(await bcrypt.compare(parsed.data.password, admin.passwordHash))) {
    return res.status(401).json({ message: "Invalid credentials" });
  }
  const token = signToken({ sub: admin.id, role: "admin" });
  return res.json({ token, admin: { id: admin.id, adminName: admin.adminName, username: admin.username, role: admin.role } });
}

export async function userLogin(req: Request, res: Response) {
  const parsed = userSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "A valid login code is required" });
  const user = await User.findOne({ loginCodeHash: hashLoginCode(parsed.data.code), isActive: true });
  if (!user) return res.status(401).json({ message: "Invalid login code" });
  const token = signToken({ sub: user.id, role: "user", adminId: user.adminId.toString() });
  return res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
}
