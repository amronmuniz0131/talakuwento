const mongoose = require("mongoose");

const accessCodeSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, index: true },
  usedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  isUsed: { type: Boolean, default: false },
  expiresAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model("AccessCode", accessCodeSchema);
