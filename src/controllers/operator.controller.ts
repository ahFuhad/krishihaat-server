import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import Batch from "../models/Batch.js";
import Order from "../models/Order.js";

export async function getMyBatches(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await Batch.find({ operatorEmail: req.user?.email }).sort({
      createdAt: -1,
    });
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    next(e);
  }
}

export async function deleteMyBatch(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ success: false, message: "Invalid batch ID" });
      return;
    }
    const batch = await Batch.findOne({
      _id: id,
      operatorEmail: req.user?.email,
    });
    if (!batch) {
      res.status(404).json({ success: false, message: "Batch not found" });
      return;
    }
    const linkedOrders = await Order.countDocuments({
      batchId: batch._id,
      status: { $in: ["confirmed", "dispatched", "delivered"] },
    });
    if (linkedOrders) {
      res
        .status(409)
        .json({
          success: false,
          message: "A batch with confirmed orders cannot be deleted",
        });
      return;
    }
    const anyOrders = await Order.countDocuments({ batchId: batch._id });
    if (anyOrders) {
      res
        .status(409)
        .json({
          success: false,
          message:
            "This batch has orders. Cancel the batch instead of deleting it.",
        });
      return;
    }
    await batch.deleteOne();
    res.json({ success: true, message: "Batch deleted" });
  } catch (e) {
    next(e);
  }
}

export async function getOperatorOrders(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await Order.find({ operatorEmail: req.user?.email }).sort({
      createdAt: -1,
    });
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    next(e);
  }
}

export async function updateOperatorOrderStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { orderId } = req.params;
    const { status } = req.body as { status?: string };
    if (!mongoose.isValidObjectId(orderId)) {
      res.status(400).json({ success: false, message: "Invalid order ID" });
      return;
    }
    if (!["dispatched", "delivered"].includes(status || "")) {
      res
        .status(400)
        .json({
          success: false,
          message: "Status must be dispatched or delivered",
        });
      return;
    }
    const order = await Order.findOne({
      _id: orderId,
      operatorEmail: req.user?.email,
      paymentStatus: "paid",
      status: status === "dispatched" ? "confirmed" : "dispatched",
    });
    if (!order) {
      res
        .status(404)
        .json({
          success: false,
          message:
            "Eligible paid order not found. Status must move confirmed → dispatched → delivered.",
        });
      return;
    }
    order.status = status as "dispatched" | "delivered";
    await order.save();
    res.json({ success: true, message: `Order marked ${status}`, data: order });
  } catch (e) {
    next(e);
  }
}

export async function cancelMyBatch(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ success: false, message: "Invalid batch ID" });
      return;
    }
    const batch = await Batch.findOne({
      _id: id,
      operatorEmail: req.user?.email,
    });
    if (!batch) {
      res.status(404).json({ success: false, message: "Batch not found" });
      return;
    }
    if (batch.status !== "open") {
      res
        .status(409)
        .json({
          success: false,
          message: "Only open batches can be cancelled",
        });
      return;
    }
    const paidOrders = await Order.find({
      batchId: batch._id,
      paymentStatus: "paid",
      status: "confirmed",
    });
    if (paidOrders.length) {
      await Order.updateMany(
        { _id: { $in: paidOrders.map((o) => o._id) } },
        { $set: { status: "cancelled", paymentStatus: "refund_pending" } },
      );
    }
    await Order.updateMany(
      { batchId: batch._id, paymentStatus: "unpaid", status: "pending" },
      { $set: { status: "cancelled" } },
    );
    batch.status = "cancelled";
    await batch.save();
    res.json({
      success: true,
      message:
        "Batch cancelled. Paid orders are marked refund_pending and require manual Stripe refunds.",
      data: batch,
    });
  } catch (e) {
    next(e);
  }
}
