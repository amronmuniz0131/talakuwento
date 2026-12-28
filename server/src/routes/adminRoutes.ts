
import { Router } from "express";

import {
  listUsers,
  listScores,
  createUser,
  getUser,
  updateUser,
  deleteUser,
  resetUserCode
} from "../controllers/adminController";

import { authenticate, requireRole } from "../middleware/auth";

const router = Router();

router.use(authenticate, requireRole("admin"));

router.get("/users", listUsers);
router.post("/users", createUser);
router.get("/users/:id", getUser);
router.put("/users/:id", updateUser);
router.delete("/users/:id", deleteUser);
router.post("/users/:id/reset-code", resetUserCode);

router.get("/scores", listScores);

export default router;
