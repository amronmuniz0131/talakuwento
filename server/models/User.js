const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, trim: true },
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, lowercase: true, trim: true, sparse: true, unique: true },
  password: { type: String, required: true, minlength: 8, select: false },
  assignedAdminId: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, index: true },
  accessCodeId: { type: mongoose.Schema.Types.ObjectId, ref: "AccessCode", required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model("User", userSchema);
