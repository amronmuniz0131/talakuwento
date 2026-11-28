const Admin = require("../models/Admin");
const User = require("../models/User");
const createToken = require("../utils/token");

exports.adminLogin = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Email and password are required." });

  const admin = await Admin.findOne({ email: String(email).toLowerCase().trim() }).select("+password");
  if (!admin || !(await admin.comparePassword(password))) {
    return res.status(401).json({ message: "Invalid email or password." });
  }
  if (!admin.isActive) return res.status(403).json({ message: "This account is inactive." });

  const token = createToken(admin, admin.role);
  res.json({
    message: "Login successful",
    token,
    account: { id: admin._id, fullName: admin.fullName, email: admin.email, role: admin.role }
  });
};

exports.userLogin = async (req, res) => {
  const { userId, password } = req.body;
  if (!userId || !password) return res.status(400).json({ message: "User ID and password are required." });

  const user = await User.findOne({ userId: String(userId).trim() }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: "Invalid User ID or password." });
  }
  if (!user.isActive) return res.status(403).json({ message: "This account is inactive." });

  const token = createToken(user, "user");
  res.json({
    message: "Login successful",
    token,
    account: { id: user._id, userId: user.userId, fullName: user.fullName, role: "user" }
  });
};

exports.me = async (req, res) => {
  const account = req.account;
  if (req.auth.role === "user") {
    return res.json({
      id: account._id, userId: account.userId, fullName: account.fullName,
      role: "user", assignedAdminId: account.assignedAdminId
    });
  }
  res.json({
    id: account._id, fullName: account.fullName, email: account.email,
    role: account.role, assignedUserCount: account.assignedUserCount
  });
};
