const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const controller = require("../controllers/storyController");
const asyncHandler = require("../utils/asyncHandler");

router.post("/results", protect, allowRoles("user"), asyncHandler(controller.createResult));
router.get("/my-results", protect, allowRoles("user"), asyncHandler(controller.getMyStoryResults));

module.exports = router;
