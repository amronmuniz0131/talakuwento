import { Schema, model, Types } from "mongoose";

export interface IAdmin {
  adminName: string;
  username: string;
  passwordHash: string;
  role: "admin";
  createdAt: Date;
  updatedAt: Date;
}

const adminSchema = new Schema<IAdmin>({
  adminName: { type: String, required: true, trim: true },
  username: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["admin"], default: "admin" }
}, { timestamps: true });

export const Admin = model<IAdmin>("Admin", adminSchema);
