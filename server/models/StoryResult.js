const mongoose = require("mongoose");

const storyResultSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, index: true },
  storyTitle: { type: String, required: true, trim: true },
  category: { type: String, enum: ["Alamat", "Pabula", "Epiko", "Other"], default: "Other" },
  attemptNumber: { type: Number, required: true, min: 1 },
  score: { type: Number, required: true, min: 0 },
  totalQuestions: { type: Number, required: true, min: 1 },
  percentage: { type: Number, required: true, min: 0, max: 100 },
  completedAt: { type: Date, default: Date.now }
}, { timestamps: true });

storyResultSchema.index({ userId: 1, storyTitle: 1, attemptNumber: 1 }, { unique: true });

module.exports = mongoose.model("StoryResult", storyResultSchema);
