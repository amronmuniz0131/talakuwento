const bcrypt = require("bcryptjs");
const Admin = require("../models/Admin");
const User = require("../models/User");
const StoryResult = require("../models/StoryResult");

exports.dashboard = async (_req, res) => {
  const [totalAdmins, totalUsers, activeUsers, totalAttempts, admins] = await Promise.all([
    Admin.countDocuments({ role: "admin" }),
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    StoryResult.countDocuments(),
    Admin.find({ role: "admin" }).select("fullName email isActive assignedUserCount createdAt").sort({ createdAt: 1 })
  ]);
  res.json({
    totalAdmins,
    totalUsers,
    activeUsers,
    inactiveUsers: totalUsers - activeUsers,
    totalStoryAttempts: totalAttempts,
    admins: admins.map((admin) => ({
      ...admin.toObject(),
      remainingSlots: Math.max(0, 50 - admin.assignedUserCount)
    }))
  });
};

exports.createAdmin = async (req, res) => {
  const { fullName, email, password } = req.body;
  if (!fullName || !email || !password) return res.status(400).json({ message: "Full name, email and password are required." });
  if (String(password).length < 8) return res.status(400).json({ message: "Password must be at least 8 characters." });
  const existing = await Admin.findOne({ email: String(email).toLowerCase().trim() });
  if (existing) return res.status(409).json({ message: "An admin with that email already exists." });

  const adminCount = await Admin.countDocuments({ role: "admin" });
  if (adminCount >= 5) {
    return res.status(409).json({ message: "The system already has the maximum of 5 Admin accounts." });
  }

  const hashed = await bcrypt.hash(password, 12);
  const admin = await Admin.create({
    fullName: String(fullName).trim(),
    email: String(email).toLowerCase().trim(),
    password: hashed,
    role: "admin"
  });
  res.status(201).json({
    message: "Admin account created.",
    admin: { id: admin._id, fullName: admin.fullName, email: admin.email, role: admin.role }
  });
};

exports.listAdmins = async (_req, res) => {
  const admins = await Admin.find({ role: "admin" })
    .select("fullName email isActive assignedUserCount createdAt")
    .sort({ createdAt: 1 });
  res.json({ count: admins.length, admins });
};

exports.setAdminStatus = async (req, res) => {
  const admin = await Admin.findOneAndUpdate(
    { _id: req.params.adminId, role: "admin" },
    { isActive: req.body.isActive },
    { new: true }
  ).select("fullName email role isActive assignedUserCount");
  if (!admin) return res.status(404).json({ message: "Admin not found." });
  res.json({ message: "Admin status updated.", admin });
};
