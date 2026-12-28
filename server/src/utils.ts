import crypto from "crypto";
import jwt from "jsonwebtoken";

export type AuthPayload = { sub: string; role: "admin" | "user"; adminId?: string };

export function hashLoginCode(code: string): string {
  return crypto.createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
}

export function generateLoginCode(): string {
  // 10 random bytes = 80 bits of entropy; user receives the code once.
  return `TAL-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
}

export function signToken(payload: AuthPayload): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");
  return jwt.sign(payload, secret, { expiresIn: (process.env.JWT_EXPIRES_IN || "1d") as jwt.SignOptions["expiresIn"] });
}
