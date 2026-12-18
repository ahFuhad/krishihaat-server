import type { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { createAuth } from "../config/auth.js";
import User, { type UserRole } from "../models/User.js";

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
        district: string;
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

    const role: UserRole =
      authUser.role === "admin" || authUser.role === "operator"
        ? authUser.role
        : "user";

    const appUser = await User.findOneAndUpdate(
      { email: authUser.email },
      {
        $set: {
          name: authUser.name,
          image: authUser.image || "",
          role,
          isVerified: authUser.isVerified === true,
          farmName: authUser.farmName || "",
          phone: authUser.phone || "",
          district: authUser.district || "",
          address: authUser.address || "",
        },
        $setOnInsert: {
          email: authUser.email,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      },
    );

    req.user = {
      id: appUser._id.toString(),
      name: appUser.name,
      email: appUser.email,
      role: appUser.role,
      isVerified: appUser.isVerified,
      farmName: appUser.farmName || "",
      phone: appUser.phone || "",
      district: appUser.district || "",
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

