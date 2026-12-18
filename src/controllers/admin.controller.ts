import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import Crop from "../models/Crop.js";
import Batch from "../models/Batch.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";

export async function getAdminOverview(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const [
      users,
      operators,
      verifiedOperators,
      batches,
      openBatches,
      orders,
      payments,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "operator" }),
      User.countDocuments({ role: "operator", isVerified: true }),
      Batch.countDocuments(),
      Batch.countDocuments({ status: "open" }),
      Order.countDocuments(),
      Payment.aggregate([
        { $match: { status: "VALID" } },
        { $group: { _id: null, revenue: { $sum: "$amount" } } },
      ]),
    ]);
    res.json({
      success: true,
      data: {
        users,
        operators,
        verifiedOperators,
        batches,
        openBatches,
        orders,
        revenue: payments[0]?.revenue || 0,
      },
    });
  } catch (e) {
    next(e);
  }
}

export async function getAdminUsers(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const filter: Record<string, unknown> = {};
    if (["user", "operator", "admin"].includes(String(req.query.role)))
      filter.role = req.query.role;
    const data = await User.find(filter)
      .select(
        "name email role image isVerified phone address farmName createdAt",
      )
      .sort({ createdAt: -1 });
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    next(e);
  }
}

export async function verifyOperator(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { userId } = req.params;
    if (!mongoose.isValidObjectId(userId)) {
      res.status(400).json({ success: false, message: "Invalid user ID" });
      return;
    }
    const { isVerified } = req.body as { isVerified?: boolean };
    if (typeof isVerified !== "boolean") {
      res
        .status(400)
        .json({ success: false, message: "isVerified must be true or false" });
      return;
    }
    const user = await User.findOneAndUpdate(
      { _id: userId, role: "operator" },
      { $set: { isVerified } },
      { new: true },
    ).select("name email role isVerified farmName");
    if (!user) {
      res.status(404).json({ success: false, message: "Operator not found" });
      return;
    }
    res.json({
      success: true,
      message: isVerified
        ? "Operator verified"
        : "Operator verification revoked",
      data: user,
    });
  } catch (e) {
    next(e);
  }
}

export async function getAdminCrops(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await Crop.find().sort({ name: 1 });
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    next(e);
  }
}

export async function getAdminBatches(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await Batch.find().sort({ createdAt: -1 });
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    next(e);
  }
}

export async function getAdminOrders(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await Order.find().sort({ createdAt: -1 });
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    next(e);
  }
}

export async function deleteCropSafely(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ success: false, message: "Invalid crop ID" });
      return;
    }
    const crop = await Crop.findById(id);
    if (!crop) {
      res.status(404).json({ success: false, message: "Crop not found" });
      return;
    }
    const used = await Batch.exists({ cropId: crop._id });
    if (used) {
      crop.isActive = false;
      await crop.save();
      res.json({
        success: true,
        message:
          "Crop is used by batches, so it was deactivated instead of deleted",
        data: crop,
      });
      return;
    }
    await crop.deleteOne();
    res.json({ success: true, message: "Crop deleted" });
  } catch (e) {
    next(e);
  }
}
