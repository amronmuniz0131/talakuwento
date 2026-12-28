import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Admin } from "../models/Admin";
import { User } from "../models/User";
import { QuizScore } from "../models/QuizScore";
import { generateLoginCode, hashLoginCode } from "../utils";

const createSchema = z.object({ username: z.string().min(2).max(40).trim() });
const updateSchema = z.object({ username: z.string().min(2).max(40).trim().optional(), isActive: z.boolean().optional() }).refine(v => Object.keys(v).length > 0);

export async function listUsers(req: Request, res: Response) {
  const users = await User.find({ adminId: req.auth!.sub }).select("username isActive createdAt").sort({ createdAt: 1 });
  return res.json({ count: users.length, users });
}

export async function createUser(req: Request, res: Response) {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "username is required" });
  const code = generateLoginCode();
  try {
    const user = await User.create({
      adminId: req.auth!.sub,
      username: parsed.data.username,
      loginCodeHash: hashLoginCode(code)
    });
    return res.status(201).json({
      message: "User created. Save this login code; it is shown only once.",
      user: { id: user.id, username: user.username, isActive: user.isActive },
      loginCode: code
    });
  } catch (error: any) {
    if (error?.code === 11000) return res.status(409).json({ message: "Username already exists under this admin" });
    throw error;
  }
}

export async function getUser(req: Request, res: Response) {
  const user = await User.findOne({ _id: req.params.id, adminId: req.auth!.sub }).select("username isActive createdAt");
  if (!user) return res.status(404).json({ message: "User not found" });
  const scores = await QuizScore.find({ userId: user.id }).sort({ completedAt: -1 });
  return res.json({ user, scores });
}

export async function updateUser(req: Request, res: Response) {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Provide username and/or isActive" });
  try {
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, adminId: req.auth!.sub },
      { $set: parsed.data },
      { new: true, runValidators: true }
    ).select("username isActive createdAt");
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json({ user });
  } catch (error: any) {
    if (error?.code === 11000) return res.status(409).json({ message: "Username already exists under this admin" });
    throw error;
  }
}

export async function deleteUser(req: Request, res: Response) {
  const user = await User.findOneAndDelete({ _id: req.params.id, adminId: req.auth!.sub });
  if (!user) return res.status(404).json({ message: "User not found" });
  await QuizScore.deleteMany({ userId: user.id });
  return res.json({ message: "User and their quiz scores deleted" });
}

export async function listScores(req: Request, res: Response) {
  const users = await User.find({ adminId: req.auth!.sub }).select("_id username");
  const ids = users.map(u => u._id);
  const scores = await QuizScore.find({ userId: { $in: ids } }).populate("userId", "username").sort({ completedAt: -1 });
  return res.json({ count: scores.length, scores });
}

export async function resetUserCode(req: Request, res: Response) {
  const code = generateLoginCode();
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, adminId: req.auth!.sub },
    { $set: { loginCodeHash: hashLoginCode(code) } },
    { new: true }
  ).select("username");
  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json({ message: "New code generated. Save it; it is shown only once.", username: user.username, loginCode: code });
}
