import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { z } from "zod";
import { success, error } from "../utils/response.js";
import { formatZodErrors, formatMongoDuplicate } from "../utils/formatters.js";

/* ---------- Validation ---------- */
const registerSchema = z.object({
  firstname: z.string().min(1, "First name is required"),
  lastname:  z.string().min(1, "Last name is required"),
  username:  z.string().min(3, "Username must be at least 3 characters"),
  email:     z.string().email("Invalid email address"),
  password:  z.string().min(6, "Password must be at least 6 characters"),
  state:     z.string().min(1, "State is required"),
  country:   z.string().min(1, "Country is required")
});

const loginSchema = z.object({
  email:    z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required")
});

/* ---------- JWT helpers ---------- */
const JWT_SECRET: jwt.Secret = process.env.JWT_SECRET ?? "dev_secret";
function parseExpires(v?: string): number | string | undefined {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : v;
}
const JWT_EXPIRES = parseExpires(process.env.JWT_EXPIRES);
function signToken(id: string) {
  const opts: jwt.SignOptions = {};
  if (JWT_EXPIRES !== undefined)
    opts.expiresIn = JWT_EXPIRES as NonNullable<jwt.SignOptions["expiresIn"]>;
  return jwt.sign({ id }, JWT_SECRET, opts);
}

/* ---------- Controllers ---------- */
export const register = async (req: Request, res: Response) => {
  try {
    const data = registerSchema.parse(req.body);

    const exists = await User.findOne({
      $or: [{ email: data.email.toLowerCase() }, { username: data.username }]
    });
    if (exists) {
      const field = exists.email === data.email.toLowerCase() ? "email" : "username";
      return error(res, "User already exists", 409, { errors: { [field]: ["Already exists"] } });
    }

    const user = await User.create({ ...data, email: data.email.toLowerCase() });

    const token = signToken(user.id);
    const { password, ...safe } = user.toObject();
    return success(res, "Registration successful", { token, user: safe }, 201);
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return error(res, "Validation failed", 400, { errors: formatZodErrors(err) });
    }
    if (err?.code === 11000) {
      return error(res, "Duplicate value", 409, { errors: formatMongoDuplicate(err) });
    }
    return error(res, "Registration failed", 500);
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return error(res, "Validation failed", 400, { errors: { email: ["Email not found"] } });
    }
    const ok = await user.comparePassword(password);
    if (!ok) {
      return error(res, "Validation failed", 400, { errors: { password: ["Incorrect password"] } });
    }

    const token = signToken(user.id);
    const { password: _omit, ...safe } = user.toObject();
    return success(res, "Login successful", { token, user: safe });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return error(res, "Validation failed", 400, { errors: formatZodErrors(err) });
    }
    return error(res, "Login failed", 500);
  }
};

export const me = async (req: Request, res: Response) => {
  try {
    const id = req.user?.id;
    if (!id) return error(res, "Unauthorized", 401);

    const user = await User.findById(id).select("-password -__v");
    if (!user) return error(res, "User not found", 404);
    return success(res, "Profile fetched", user);
  } catch {
    return error(res, "Failed to fetch profile", 500);
  }
};
