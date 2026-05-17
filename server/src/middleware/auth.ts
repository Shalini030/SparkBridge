import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { User, IUser, UserRole } from "../models/User";

export interface AuthRequest extends Request {
  user?: IUser;
}

interface JwtPayload {
  userId: string;
  role: UserRole;
}

export function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Missing or invalid authorization header" } });
  }

  const token = header.substring("Bearer ".length);

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;
    User.findById(decoded.userId)
      .then((user) => {
        if (!user) {
          return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "User not found" } });
        }
        req.user = user;
        next();
      })
      .catch((err) => {
        console.error("authMiddleware error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to authenticate" } });
      });
  } catch (err) {
    return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Invalid token" } });
  }
}

export function requireRole(role: UserRole) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }
    if (req.user.role !== role) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Insufficient permissions" } });
    }
    next();
  };
}

