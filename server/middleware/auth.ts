import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { db, UserRow } from "../db";

const JWT_SECRET = process.env.JWT_SECRET || "studokart_super_secret_jwt_key_2026";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    email: string;
    isAdmin: boolean;
  };
  userData?: UserRow;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Authentication required. Please login." });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    const user = db.data.users.find((u) => u.id === payload.sub);

    if (!user) {
      return res.status(401).json({ error: "User account no longer exists." });
    }

    if (user.is_blocked) {
      return res.status(403).json({ error: "Your account has been suspended by campus moderators." });
    }

    req.user = {
      id: user.id,
      email: user.email,
      isAdmin: !!user.is_admin,
    };
    req.userData = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired session token. Please login again." });
  }
}

export function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return next();
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    const user = db.data.users.find((u) => u.id === payload.sub);
    if (user && !user.is_blocked) {
      req.user = {
        id: user.id,
        email: user.email,
        isAdmin: !!user.is_admin,
      };
      req.userData = user;
    }
  } catch (err) {
    // Ignore invalid token in optionalAuth
  }
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: "Administrator privileges required." });
    }
    next();
  });
}
