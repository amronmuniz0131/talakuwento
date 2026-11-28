const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Admin = require("../models/Admin");
const AccessCode = require("../models/AccessCode");
const StoryResult = require("../models/StoryResult");

exports.registerWithCode = async (req, res) => {
  const { accessCode, userId, fullName, password, email } = req.body;
  if (!accessCode || !userId || !fullName || !password) {
    return res.status(400).json({ message: "Access code, User ID, full name and password are required." });
  }
  if (String(password).length < 8) return res.status(400).json({ message: "Password must be at least 8 characters." });

  const session = await mongoose.startSession();
  try {
    let createdUser;
    await session.withTransaction(async () => {
      const code = await AccessCode.findOne({
        code: String(accessCode).trim().toUpperCase(),
        isUsed: false,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }]
      }).session(session);

      if (!code) {
        const error = new Error("Invalid, expired, or already used access code.");
        error.status = 400;
        throw error;
      }

      const admin = await Admin.findOneAndUpdate(
        { _id: code.adminId, role: "admin", isActive: true, assignedUserCount: { $lt: 50 } },
        { $inc: { assignedUserCount: 1 } },
        { new: true, session }
      );
      if (!admin) {
        const error = new Error("This admin has reached the 50-user limit or is inactive.");
        error.status = 409;
        throw error;
      }

      const existing = await User.findOne({ userId: String(userId).trim() }).session(session);
      if (existing) {
        const error = new Error("That User ID is already registered.");
        error.status = 409;
        throw error;
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      const user = new User({
        userId: String(userId).trim(),
        fullName: String(fullName).trim(),
        email: email ? String(email).toLowerCase().trim() : undefined,
        password: hashedPassword,
        assignedAdminId: admin._id,
        accessCodeId: code._id
      });
      await user.save({ session });

      code.isUsed = true;
      code.usedBy = user._id;
      await code.save({ session });

      createdUser = user;
    });

    res.status(201).json({
      message: "Registration successful.",
      user: {
        id: createdUser._id, userId: createdUser.userId, fullName: createdUser.fullName,
        assignedAdminId: createdUser.assignedAdminId
      }
    });
  } finally {
    await session.endSession();
  }
};

exports.listAdminUsers = async (req, res) => {
  const filter = req.auth.role === "super_admin" ? {} : { assignedAdminId: req.auth.id };
  const users = await User.find(filter)
    .select("-password")
    .populate("assignedAdminId", "fullName email")
    .populate("accessCodeId", "code isUsed createdAt")
    .sort({ createdAt: -1 });

  const userIds = users.map((user) => user._id);
  const results = await StoryResult.find({ userId: { $in: userIds } }).sort({ completedAt: -1 });

  const byUser = new Map();
  for (const result of results) {
    const key = String(result.userId);
    if (!byUser.has(key)) byUser.set(key, []);
    byUser.get(key).push({
      storyTitle: result.storyTitle,
      category: result.category,
      attemptNumber: result.attemptNumber,
      score: result.score,
      totalQuestions: result.totalQuestions,
      percentage: result.percentage,
      completedAt: result.completedAt
    });
  }

  res.json({
    totalUsers: users.length,
    activeUsers: users.filter((user) => user.isActive).length,
    users: users.map((user) => ({
      id: user._id,
      userId: user.userId,
      fullName: user.fullName,
      email: user.email || null,
      isActive: user.isActive,
      accessCode: user.accessCodeId ? user.accessCodeId.code : null,
      admin: user.assignedAdminId,
      storyResults: byUser.get(String(user._id)) || [],
      createdAt: user.createdAt
    }))
  });
};

exports.getMyProfile = async (req, res) => {
  res.json({
    id: req.account._id,
    userId: req.account.userId,
    fullName: req.account.fullName,
    email: req.account.email || null
  });
};

exports.getMyResults = async (req, res) => {
  const results = await StoryResult.find({ userId: req.account._id }).sort({ completedAt: -1 });
  res.json({ count: results.length, results });
};
