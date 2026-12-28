import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { connectDB } from "./config/db";
import authRoutes from "./routes/authRoutes";
import adminRoutes from "./routes/adminRoutes";
import scoreRoutes from "./routes/scoreRoutes";
import { errorHandler, notFound } from "./middleware/errors";

const app = express();
app.use(helmet());
app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://hoppscotch.io",
    "https://hoppscotch.com"
  ]
}));
app.use(express.json({ limit: "20kb" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false }), authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/scores", scoreRoutes);
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use(notFound);
app.use(errorHandler);

const port = Number(process.env.PORT || 4000);
connectDB().then(() => app.listen(port, () => console.log(`API running at http://localhost:${port}`)))
  .catch(error => { console.error("Failed to start API", error); process.exit(1); });
