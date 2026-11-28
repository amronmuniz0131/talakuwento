const router = require("express").Router();
const controller = require("../controllers/authController");
const protect = require("../middleware/authMiddleware");
const asyncHandler = require("../utils/asyncHandler");

router.post("/admin/login", asyncHandler(controller.adminLogin));
router.post("/user/login", asyncHandler(controller.userLogin));
router.get("/me", protect, asyncHandler(controller.me));

module.exports = router;
