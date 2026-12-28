import { Router } from "express";
import { authenticate, requireRole } from "../middleware/auth";
import { createScore, myScores } from "../controllers/scoreController";
const router = Router();
router.use(authenticate, requireRole("user"));
router.post("/", createScore);
router.get("/my-scores", myScores);
export default router;
