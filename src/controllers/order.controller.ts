import type { Request, Response, NextFunction } from "express";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

import Batch from "../models/Batch.js";
import Order from "../models/Order.js";

export async function createOrder(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || req.user.role !== "user") {
      res.status(403).json({
        success: false,
        message: "Only buyers can place orders",
      });
      return;
    }

    const {
      batchId,
      buyerPhone,
      deliveryAddress,
      deliveryDistrict,
      quantityKg,
    } = req.body;

    if (
      !batchId ||
      !buyerPhone?.trim() ||
      !deliveryAddress?.trim() ||
      !deliveryDistrict?.trim() ||
      quantityKg === undefined
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide all required order details",
      });
      return;
    }

    if (
      typeof batchId !== "string" ||
      !mongoose.Types.ObjectId.isValid(batchId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid batch ID",
      });
      return;
    }

    const quantity = Number(quantityKg);

    if (!Number.isInteger(quantity) || quantity < 1) {
      res.status(400).json({
        success: false,
        message: "Quantity must be a positive whole number",
      });
      return;
    }

    const batch = await Batch.findById(batchId);

    if (!batch) {
      res.status(404).json({
        success: false,
        message: "Harvest batch not found",
      });
      return;
    }

    if (batch.status !== "open") {
      res.status(400).json({
        success: false,
        message: "This batch is not open for orders",
      });
      return;
    }

    if (batch.harvestDate <= new Date()) {
      res.status(400).json({
        success: false,
        message: "The harvest date has already passed",
      });
      return;
    }

    if (batch.availableKg <= 0) {
      res.status(400).json({
        success: false,
        message: "This batch is sold out",
      });
      return;
    }

    if (quantity < batch.minOrderKg) {
      res.status(400).json({
        success: false,
        message: `Minimum order quantity is ${batch.minOrderKg} kg`,
      });
      return;
    }

    if (quantity > batch.availableKg) {
      res.status(400).json({
        success: false,
        message: `Only ${batch.availableKg} kg is available`,
      });
      return;
    }

    // Calculate the total on the server. Never trust client prices.
    const totalAmount = quantity * batch.pricePerKg + batch.deliveryCharge;

    const tranId = `KH-${randomUUID()}`;

    const order = await Order.create({
      batchId: batch._id,
      batchTitle: batch.title,
      cropName: batch.cropName,
      image: batch.image,
      harvestDate: batch.harvestDate,
      operatorEmail: batch.operatorEmail,
      farmName: batch.farmName,
      buyerName: req.user.name,
      buyerEmail: req.user.email,
      buyerPhone: buyerPhone.trim(),
      deliveryAddress: deliveryAddress.trim(),
      deliveryDistrict: deliveryDistrict.trim(),
      quantityKg: quantity,
      pricePerKg: batch.pricePerKg,
      deliveryCharge: batch.deliveryCharge,
      totalAmount,
      status: "pending",
      paymentStatus: "unpaid",
      tranId,
    });

    res.status(201).json({
      success: true,
      message: "Order created. Payment initialization is next.",
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyOrders(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || req.user.role !== "user") {
      res.status(403).json({
        success: false,
        message: "Only buyers can view buyer orders",
      });
      return;
    }

    const orders = await Order.find({
      buyerEmail: req.user.email,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
}
