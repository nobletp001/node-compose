// src/middleware/auth.ts
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

type JwtUserPayload = { id: string; iat?: number; exp?: number };

export const auth = (req: Request, res: Response, next: NextFunction) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "No token provided" });
    }

    const token = header.slice(7); // after "Bearer "
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);

    // Narrow the type: must be an object and contain "id"
    if (typeof decoded !== "object" || decoded === null || !("id" in decoded)) {
      return res.status(401).json({ message: "Invalid token payload" });
    }

    const { id } = decoded as JwtUserPayload;
    req.user = { id };
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
