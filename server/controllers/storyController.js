const StoryResult = require("../models/StoryResult");
const User = require("../models/User");

exports.createResult = async (req, res) => {
  const { storyTitle, category = "Other", score, totalQuestions } = req.body;
  if (!storyTitle || !Number.isInteger(score) || !Number.isInteger(totalQuestions) ||
      totalQuestions < 1 || score < 0 || score > totalQuestions) {
    return res.status(400).json({ message: "Provide a story title and valid integer score/totalQuestions." });
  }

  const user = await User.findById(req.account._id);
  const previousAttempts = await StoryResult.countDocuments({
    userId: user._id, storyTitle: String(storyTitle).trim()
  });
  const result = await StoryResult.create({
    userId: user._id,
    adminId: user.assignedAdminId,
    storyTitle: String(storyTitle).trim(),
    category,
    attemptNumber: previousAttempts + 1,
    score,
    totalQuestions,
    percentage: Math.round((score / totalQuestions) * 100)
  });

  res.status(201).json({ message: "Story result saved.", result });
};

exports.getMyStoryResults = async (req, res) => {
  const results = await StoryResult.find({ userId: req.account._id }).sort({ completedAt: -1 });
  res.json({ count: results.length, results });
};
