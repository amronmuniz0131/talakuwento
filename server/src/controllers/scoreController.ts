import { Request, Response } from "express";
import { z } from "zod";
import { QuizScore } from "../models/QuizScore";

const scoreSchema = z.object({
  storyTitle: z.string().min(1).max(150),
  quizScore: z.number().int().min(0),
  totalQuestions: z.number().int().min(1)
}).refine(v => v.quizScore <= v.totalQuestions, { message: "quizScore cannot exceed totalQuestions" });

export async function createScore(req: Request, res: Response) {
  const parsed = scoreSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid score data", errors: parsed.error.flatten() });
  const score = await QuizScore.create({ ...parsed.data, userId: req.auth!.sub });
  return res.status(201).json({ score });
}

export async function myScores(req: Request, res: Response) {
  const scores = await QuizScore.find({ userId: req.auth!.sub }).sort({ completedAt: -1 });
  return res.json({ count: scores.length, scores });
}
