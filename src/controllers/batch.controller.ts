import type { Request, Response } from "express";
import mongoose from "mongoose";
import Batch from "../models/Batch.js";
import Crop from "../models/Crop.js";

// GET /api/batches
export async function getBatches(req: Request, res: Response): Promise<void> {
  try {
    const filter: Record<string, unknown> = {
      status: "open",
      availableKg: { $gt: 0 },
    };

    if (typeof req.query.category === "string") {
      filter.category = req.query.category;
    }

    if (typeof req.query.district === "string") {
      filter.district = req.query.district;
    }

    const batches = await Batch.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: batches.length,
      data: batches,
    });
  } catch (error) {
    console.error("Get batches error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve batches",
    });
  }
}

// GET /api/batches/:id
export async function getBatchById(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid batch ID",
      });
      return;
    }

    const batch = await Batch.findById(id);

    if (!batch) {
      res.status(404).json({
        success: false,
        message: "Batch not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: batch,
    });
  } catch (error) {
    console.error("Get batch error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve batch",
    });
  }
}

// POST /api/batches
export async function createBatch(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user || req.user.role !== "operator") {
      res.status(403).json({
        success: false,
        message: "Only operators can create batches",
      });
      return;
    }

    if (!req.user.isVerified) {
      res.status(403).json({
        success: false,
        message: "Your operator account must be verified first",
      });
      return;
    }

    if (!req.user.farmName.trim()) {
      res.status(400).json({
        success: false,
        message: "Please add your farm name to your profile first",
      });
      return;
    }

    const {
      cropId,
      title,
      description,
      image,
      district,
      harvestDate,
      totalKg,
      pricePerKg,
      minOrderKg,
      deliveryCharge,
    } = req.body;

    if (
      typeof cropId !== "string" ||
      typeof title !== "string" ||
      !title.trim() ||
      typeof district !== "string" ||
      !district.trim() ||
      !harvestDate ||
      totalKg === undefined ||
      pricePerKg === undefined ||
      minOrderKg === undefined ||
      deliveryCharge === undefined
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide all required batch fields",
      });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(cropId)) {
      res.status(400).json({
        success: false,
        message: "Invalid crop ID",
      });
      return;
    }

    const crop = await Crop.findOne({
      _id: cropId,
      isActive: true,
    });

    if (!crop) {
      res.status(400).json({
        success: false,
        message: "Selected crop does not exist or is inactive",
      });
      return;
    }

    const parsedHarvestDate = new Date(harvestDate);
    const parsedTotalKg = Number(totalKg);
    const parsedPricePerKg = Number(pricePerKg);
    const parsedMinOrderKg = Number(minOrderKg);
    const parsedDeliveryCharge = Number(deliveryCharge);

    if (
      Number.isNaN(parsedHarvestDate.getTime()) ||
      parsedHarvestDate <= new Date()
    ) {
      res.status(400).json({
        success: false,
        message: "Harvest date must be a valid future date",
      });
      return;
    }

    if (
      !Number.isInteger(parsedTotalKg) ||
      parsedTotalKg < 1 ||
      !Number.isInteger(parsedMinOrderKg) ||
      parsedMinOrderKg < 1 ||
      parsedMinOrderKg > parsedTotalKg ||
      !Number.isFinite(parsedPricePerKg) ||
      parsedPricePerKg <= 0 ||
      !Number.isFinite(parsedDeliveryCharge) ||
      parsedDeliveryCharge < 0
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide valid quantities and prices",
      });
      return;
    }

    const batch = await Batch.create({
      cropId: crop._id,
      cropName: crop.name,
      category: crop.category,
      title: title.trim(),
      description: typeof description === "string" ? description.trim() : "",
      image: typeof image === "string" ? image : "",
      district: district.trim(),
      harvestDate: parsedHarvestDate,
      totalKg: parsedTotalKg,
      availableKg: parsedTotalKg,
      pricePerKg: parsedPricePerKg,
      minOrderKg: parsedMinOrderKg,
      deliveryCharge: parsedDeliveryCharge,
      status: "open",
      operatorName: req.user.name,
      operatorEmail: req.user.email,
      farmName: req.user.farmName,
    });

    res.status(201).json({
      success: true,
      message: "Harvest batch created successfully",
      data: batch,
    });
  } catch (error) {
    console.error("Create batch error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create batch",
    });
  }
}

// PATCH /api/batches/:id
export async function updateBatch(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user || req.user.role !== "operator") {
      res.status(403).json({
        success: false,
        message: "Only operators can update batches",
      });
      return;
    }

    if (!req.user.isVerified) {
      res.status(403).json({
        success: false,
        message: "Your operator account must be verified first",
      });
      return;
    }

    const id = req.params.id;

    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid batch ID",
      });
      return;
    }

    const batch = await Batch.findById(id);

    if (!batch) {
      res.status(404).json({
        success: false,
        message: "Batch not found",
      });
      return;
    }

    if (batch.operatorEmail !== req.user.email) {
      res.status(403).json({
        success: false,
        message: "You can only update your own batches",
      });
      return;
    }

    if (batch.status !== "open") {
      res.status(400).json({
        success: false,
        message: "Only open batches can be updated",
      });
      return;
    }

    const {
      cropId,
      title,
      description,
      image,
      district,
      harvestDate,
      totalKg,
      pricePerKg,
      minOrderKg,
      deliveryCharge,
    } = req.body;

    if (cropId !== undefined) {
      if (
        typeof cropId !== "string" ||
        !mongoose.Types.ObjectId.isValid(cropId)
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid crop ID",
        });
        return;
      }

      const crop = await Crop.findOne({
        _id: cropId,
        isActive: true,
      });

      if (!crop) {
        res.status(400).json({
          success: false,
          message: "Selected crop does not exist or is inactive",
        });
        return;
      }

      batch.cropId = crop._id;
      batch.cropName = crop.name;
      batch.category = crop.category;
    }

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        res.status(400).json({
          success: false,
          message: "Batch title cannot be empty",
        });
        return;
      }
      batch.title = title.trim();
    }

    if (description !== undefined) {
      batch.description =
        typeof description === "string" ? description.trim() : "";
    }

    if (image !== undefined) {
      batch.image = typeof image === "string" ? image : "";
    }

    if (district !== undefined) {
      if (typeof district !== "string" || !district.trim()) {
        res.status(400).json({
          success: false,
          message: "District cannot be empty",
        });
        return;
      }
      batch.district = district.trim();
    }

    if (harvestDate !== undefined) {
      const date = new Date(harvestDate);

      if (Number.isNaN(date.getTime()) || date <= new Date()) {
        res.status(400).json({
          success: false,
          message: "Harvest date must be a valid future date",
        });
        return;
      }

      batch.harvestDate = date;
    }

    const soldKg = batch.totalKg - batch.availableKg;

    if (totalKg !== undefined) {
      const value = Number(totalKg);

      if (!Number.isInteger(value) || value < 1 || value < soldKg) {
        res.status(400).json({
          success: false,
          message:
            "Total quantity cannot be less than the quantity already sold",
        });
        return;
      }

      batch.totalKg = value;
      batch.availableKg = value - soldKg;
    }

    if (pricePerKg !== undefined) {
      const value = Number(pricePerKg);

      if (!Number.isFinite(value) || value <= 0) {
        res.status(400).json({
          success: false,
          message: "Price per kg must be greater than zero",
        });
        return;
      }

      batch.pricePerKg = value;
    }

    if (minOrderKg !== undefined) {
      const value = Number(minOrderKg);

      if (!Number.isInteger(value) || value < 1) {
        res.status(400).json({
          success: false,
          message: "Minimum order must be a positive whole number",
        });
        return;
      }

      batch.minOrderKg = value;
    }

    if (deliveryCharge !== undefined) {
      const value = Number(deliveryCharge);

      if (!Number.isFinite(value) || value < 0) {
        res.status(400).json({
          success: false,
          message: "Delivery charge cannot be negative",
        });
        return;
      }

      batch.deliveryCharge = value;
    }

    if (batch.minOrderKg > batch.totalKg) {
      res.status(400).json({
        success: false,
        message: "Minimum order cannot exceed total quantity",
      });
      return;
    }

    await batch.save();

    res.status(200).json({
      success: true,
      message: "Batch updated successfully",
      data: batch,
    });
  } catch (error) {
    console.error("Update batch error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update batch",
    });
  }
}
