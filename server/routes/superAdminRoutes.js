const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const controller = require("../controllers/superAdminController");
const asyncHandler = require("../utils/asyncHandler");

router.use(protect, allowRoles("super_admin"));
router.get("/dashboard", asyncHandler(controller.dashboard));
router.get("/admins", asyncHandler(controller.listAdmins));
router.post("/admins", asyncHandler(controller.createAdmin));
router.patch("/admins/:adminId/status", asyncHandler(controller.setAdminStatus));

module.exports = router;
