const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const controller = require("../controllers/accessCodeController");
const users = require("../controllers/userController");
const asyncHandler = require("../utils/asyncHandler");

router.post("/register", asyncHandler(users.registerWithCode));
router.post("/generate", protect, allowRoles("admin"), asyncHandler(controller.createCode));
router.get("/", protect, allowRoles("admin", "super_admin"), asyncHandler(controller.listMyCodes));

module.exports = router;
