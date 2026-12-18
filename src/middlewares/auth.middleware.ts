import type { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { createAuth } from "../config/auth.js";
import User, { type UserRole } from "../models/User.js";

// Extend Express Request with our authenticated user.
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        name: string;
        email: string;
        role: UserRole;
        isVerified: boolean;
        farmName: string;
        phone: string;
        address: string;
      };
    }
  }
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const auth = createAuth();

    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const authUser = session.user;

    let appUser = await User.findOne({ email: authUser.email });

    if (!appUser) {
      appUser = await User.create({
        name: authUser.name,
        email: authUser.email,
        image: authUser.image || "",
        role: "user",
      });
    }

    req.user = {
      id: appUser._id.toString(),
      name: appUser.name,
      email: appUser.email,
      role: appUser.role,
      isVerified: appUser.isVerified,
      farmName: appUser.farmName || "",
      phone: appUser.phone || "",
      address: appUser.address || "",
    };

    next();
  } catch (error) {
    next(error);
  }
}

export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource",
      });
      return;
    }

    next();
  };
}
