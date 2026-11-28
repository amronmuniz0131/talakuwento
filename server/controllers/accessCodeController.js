const crypto = require("crypto");
const AccessCode = require("../models/AccessCode");
const Admin = require("../models/Admin");

function makeCode() {
  return `TALA-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

exports.createCode = async (req, res) => {
  const adminId = req.auth.id;
  const admin = await Admin.findById(adminId);
  if (!admin || admin.role !== "admin") return res.status(403).json({ message: "Only an admin can generate user access codes." });

  let code;
  for (let i = 0; i < 5; i++) {
    code = makeCode();
    try {
      const created = await AccessCode.create({ code, adminId });
      return res.status(201).json({
        message: "Access code generated. Give this code to one user. It can only be used once.",
        accessCode: { id: created._id, code: created.code, isUsed: created.isUsed, createdAt: created.createdAt }
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
  return res.status(500).json({ message: "Could not generate a unique code. Please try again." });
};

exports.listMyCodes = async (req, res) => {
  const filter = req.auth.role === "super_admin" ? {} : { adminId: req.auth.id };
  const codes = await AccessCode.find(filter)
    .populate("adminId", "fullName email")
    .populate("usedBy", "userId fullName")
    .sort({ createdAt: -1 });
  res.json({ count: codes.length, accessCodes: codes });
};
