const Admin = require("../models/Admin");
const User = require("../models/User");
const StoryResult = require("../models/StoryResult");

exports.dashboard = async (req, res) => {
  const adminId = req.auth.id;
  const [totalUsers, activeUsers, totalAttempts, admin] = await Promise.all([
    User.countDocuments({ assignedAdminId: adminId }),
    User.countDocuments({ assignedAdminId: adminId, isActive: true }),
    StoryResult.countDocuments({ adminId }),
    Admin.findById(adminId).select("fullName email assignedUserCount")
  ]);
  res.json({
    admin,
    totalUsers,
    activeUsers,
    remainingSlots: Math.max(0, 50 - totalUsers),
    totalStoryAttempts: totalAttempts
  });
};

exports.setUserStatus = async (req, res) => {
  const filter = { _id: req.params.userId };
  if (req.auth.role !== "super_admin") filter.assignedAdminId = req.auth.id;

  const user = await User.findOneAndUpdate(filter, { isActive: req.body.isActive }, {
    new: true, runValidators: true
  }).select("-password");

  if (!user) return res.status(404).json({ message: "User not found in your assigned records." });
  res.json({ message: "User status updated.", user });
};
