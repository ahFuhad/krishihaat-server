import type { Request, Response, NextFunction } from "express";
import User from "../models/User.js";

export async function getMyProfile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await User.findOne({ email: req.user?.email }).select("-__v");
    if (!user) {
      res.status(404).json({ success: false, message: "Profile not found" });
      return;
    }
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
}

export async function updateMyProfile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const allowed = ["name", "phone", "address", "farmName", "image"];
    const updates: Record<string, string> = {};
    for (const key of allowed) {
      if (req.body?.[key] !== undefined) {
        if (typeof req.body[key] !== "string") {
          res
            .status(400)
            .json({ success: false, message: `${key} must be text` });
          return;
        }
        updates[key] = req.body[key].trim();
      }
    }
    if (!Object.keys(updates).length) {
      res
        .status(400)
        .json({ success: false, message: "No profile fields supplied" });
      return;
    }
    if (updates.name !== undefined && !updates.name) {
      res.status(400).json({ success: false, message: "Name cannot be empty" });
      return;
    }
    const user = await User.findOneAndUpdate(
      { email: req.user?.email },
      { $set: updates },
      { new: true, runValidators: true },
    );
    if (!user) {
      res.status(404).json({ success: false, message: "Profile not found" });
      return;
    }
    res.json({ success: true, message: "Profile updated", data: user });
  } catch (error) {
    next(error);
  }
}
