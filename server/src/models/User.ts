
import { Schema, model, Types } from "mongoose";

export interface IUser {
  adminId: Types.ObjectId;
  fullName: string;
  studentCode: string;
  username: string;
  loginCodeHash: string;
  role: "user";
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>({
  adminId: {
    type: Schema.Types.ObjectId,
    ref: "Admin",
    required: true,
    index: true
  },
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  studentCode: {
    type: String,
    required: true,
    trim: true
  },
  username: {
    type: String,
    required: true,
    trim: true
  },
  loginCodeHash: {
    type: String,
    required: true,
    unique: true,
    select: false
  },
  role: {
    type: String,
    enum: ["user"],
    default: "user"
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

userSchema.index({ adminId: 1, username: 1 }, { unique: true });
userSchema.index({ adminId: 1, studentCode: 1 }, { unique: true });

export const User = model<IUser>("User", userSchema);
