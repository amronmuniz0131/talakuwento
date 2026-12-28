import { Schema, model, Types } from "mongoose";

export interface IQuizScore {
  userId: Types.ObjectId;
  storyTitle: string;
  quizScore: number;
  totalQuestions: number;
  completedAt: Date;
}

const quizScoreSchema = new Schema<IQuizScore>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  storyTitle: { type: String, required: true, trim: true },
  quizScore: { type: Number, required: true, min: 0 },
  totalQuestions: { type: Number, required: true, min: 1 },
  completedAt: { type: Date, default: Date.now }
}, { timestamps: true });

export const QuizScore = model<IQuizScore>("QuizScore", quizScoreSchema);
