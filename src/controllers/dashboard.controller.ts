import type { Request, Response, NextFunction } from "express";
import Batch from "../models/Batch.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";

export async function getBuyerDashboard(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const email = req.user?.email;
    const [orders, paidOrders, payments] = await Promise.all([
      Order.countDocuments({ buyerEmail: email }),
      Order.countDocuments({ buyerEmail: email, paymentStatus: "paid" }),
      Payment.find({ buyerEmail: email }).sort({ createdAt: -1 }).limit(10),
    ]);
    res.json({
      success: true,
      data: { totalOrders: orders, paidOrders, recentPayments: payments },
    });
  } catch (e) {
    next(e);
  }
}

export async function getOperatorDashboard(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const email = req.user?.email;
    const [totalBatches, openBatches, confirmedOrders, sold] =
      await Promise.all([
        Batch.countDocuments({ operatorEmail: email }),
        Batch.countDocuments({ operatorEmail: email, status: "open" }),
        Order.countDocuments({
          operatorEmail: email,
          status: "confirmed",
          paymentStatus: "paid",
        }),
        Order.aggregate([
          {
            $match: {
              operatorEmail: email,
              paymentStatus: "paid",
              status: { $in: ["confirmed", "dispatched", "delivered"] },
            },
          },
          { $group: { _id: null, kg: { $sum: "$quantityKg" } } },
        ]),
      ]);
    res.json({
      success: true,
      data: {
        totalBatches,
        openBatches,
        confirmedOrders,
        totalKgSold: sold[0]?.kg || 0,
      },
    });
  } catch (e) {
    next(e);
  }
}

export async function getPaymentHistory(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await Payment.find({ buyerEmail: req.user?.email }).sort({
      createdAt: -1,
    });
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    next(e);
  }
}
