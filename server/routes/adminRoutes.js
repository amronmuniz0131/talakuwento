const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const controller = require("../controllers/adminController");
const users = require("../controllers/userController");
const asyncHandler = require("../utils/asyncHandler");

router.use(protect, allowRoles("admin", "super_admin"));
router.get("/dashboard", asyncHandler(controller.dashboard));
router.get("/users", asyncHandler(users.listAdminUsers));
router.patch("/users/:userId/status", asyncHandler(controller.setUserStatus));

module.exports = router;
