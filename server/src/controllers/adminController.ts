
import { Request, Response } from "express";
import { Types } from "mongoose";
import { z } from "zod";

import { User } from "../models/User";
import { QuizScore } from "../models/QuizScore";
import { generateLoginCode, hashLoginCode } from "../utils";

const createSchema = z.object({
  fullName: z.string().min(2).max(100).trim(),
  username: z.string().min(2).max(40).trim()
});

const updateSchema = z.object({
  fullName: z.string().min(2).max(100).trim().optional(),
  username: z.string().min(2).max(40).trim().optional(),
  isActive: z.boolean().optional()
}).refine(v => Object.keys(v).length > 0);

// GENERATE STUDENT CODE
async function generateStudentCode() {
  const users = await User.find({
    studentCode: /^TAL-\d+$/
  }).select("studentCode");

  const highest = users.reduce((max, user) => {
    const number = Number(user.studentCode.replace("TAL-", ""));
    return Number.isFinite(number) ? Math.max(max, number) : max;
  }, 0);

  return `TAL-${String(highest + 1).padStart(3, "0")}`;
}

// GET ALL USERS
export async function listUsers(req: Request, res: Response) {
  const users = await User.find({
    adminId: req.auth!.sub
  })
    .select("fullName studentCode username isActive createdAt")
    .sort({ createdAt: 1 });

  return res.json({
    count: users.length,
    users
  });
}

// GET ALL USERS WITH QUIZ SCORES
export async function listScores(req: Request, res: Response) {
  const adminId = new Types.ObjectId(req.auth!.sub);

  const users = await User.aggregate([
    {
      $match: { adminId }
    },
    {
      $lookup: {
        from: "quizscores",
        localField: "_id",
        foreignField: "userId",
        as: "scores"
      }
    },
    {
      $sort: { createdAt: 1 }
    },
    {
      $project: {
        _id: 1,
        fullName: 1,
        studentCode: 1,
        username: 1,
        isActive: 1,
        createdAt: 1,
        scores: {
          $map: {
            input: "$scores",
            as: "score",
            in: {
              _id: "$$score._id",
              storyTitle: "$$score.storyTitle",
              quizScore: "$$score.quizScore",
              totalQuestions: "$$score.totalQuestions",
              completedAt: "$$score.completedAt"
            }
          }
        }
      }
    }
  ]);

  return res.json({
    count: users.length,
    users
  });
}

// CREATE USER
export async function createUser(req: Request, res: Response) {
  const parsed = createSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "fullName and username are required",
      errors: parsed.error.flatten()
    });
  }

  const code = generateLoginCode();
  const studentCode = await generateStudentCode();

  try {
    const user = await User.create({
      adminId: req.auth!.sub,
      fullName: parsed.data.fullName,
      studentCode,
      username: parsed.data.username,
      loginCodeHash: hashLoginCode(code),
      role: "user"
    });

    return res.status(201).json({
      message: "Student created successfully. Save the login code.",
      user: {
        id: user.id,
        fullName: user.fullName,
        studentCode: user.studentCode,
        username: user.username,
        isActive: user.isActive
      },
      loginCode: code
    });
  } catch (error: any) {
    if (error?.code === 11000) {
      return res.status(409).json({
        message: "Username or student code already exists"
      });
    }
    throw error;
  }
}

// GET SINGLE USER WITH SCORES
export async function getUser(req: Request, res: Response) {
  const user = await User.findOne({
    _id: req.params.id,
    adminId: req.auth!.sub
  }).select("fullName studentCode username isActive createdAt");

  if (!user) {
    return res.status(404).json({
      message: "User not found"
    });
  }

  const scores = await QuizScore.find({
    userId: user._id
  }).sort({ completedAt: -1 });

  return res.json({ user, scores });
}

// UPDATE USER
export async function updateUser(req: Request, res: Response) {
  const parsed = updateSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Provide fullName, username, or isActive"
    });
  }

  try {
    const user = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        adminId: req.auth!.sub
      },
      { $set: parsed.data },
      { new: true, runValidators: true }
    ).select("fullName studentCode username isActive createdAt");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    return res.json({ user });
  } catch (error: any) {
    if (error?.code === 11000) {
      return res.status(409).json({
        message: "Username or student code already exists"
      });
    }
    throw error;
  }
}

// DELETE USER AND SCORES
export async function deleteUser(req: Request, res: Response) {
  const user = await User.findOneAndDelete({
    _id: req.params.id,
    adminId: req.auth!.sub
  });

  if (!user) {
    return res.status(404).json({
      message: "User not found"
    });
  }

  await QuizScore.deleteMany({
    userId: user._id
  });

  return res.json({
    message: "User and their quiz scores deleted"
  });
}

// RESET USER LOGIN CODE
export async function resetUserCode(req: Request, res: Response) {
  const code = generateLoginCode();

  const user = await User.findOneAndUpdate(
    {
      _id: req.params.id,
      adminId: req.auth!.sub
    },
    { $set: { loginCodeHash: hashLoginCode(code) } },
    { new: true }
  ).select("fullName studentCode username");

  if (!user) {
    return res.status(404).json({
      message: "User not found"
    });
  }

  return res.json({
    message: "New code generated. Save it; it is shown only once.",
    user,
    loginCode: code
  });
}
