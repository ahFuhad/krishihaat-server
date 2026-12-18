import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import Crop from "../models/Crop.js";
import Batch from "../models/Batch.js";

export async function getCrops(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const crops = await Crop.find({ isActive: true }).sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: crops.length,
      data: crops,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCropById(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({
        success: false,
        message: "Invalid crop ID",
      });
      return;
    }

    const crop = await Crop.findOne({
      _id: req.params.id,
      isActive: true,
    });

    if (!crop) {
      res.status(404).json({
        success: false,
        message: "Crop not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: crop,
    });
  } catch (error) {
    next(error);
  }
}

export async function createCrop(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { name, slug, category, description, image, unit } = req.body;

    if (!name?.trim() || !slug?.trim() || !category?.trim()) {
      res.status(400).json({
        success: false,
        message: "Name, slug, and category are required",
      });
      return;
    }

    const crop = await Crop.create({
      name,
      slug,
      category,
      description,
      image,
      unit,
    });

    res.status(201).json({
      success: true,
      message: "Crop created successfully",
      data: crop,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateCrop(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({
        success: false,
        message: "Invalid crop ID",
      });
      return;
    }

    const allowedFields = [
      "name",
      "slug",
      "category",
      "description",
      "image",
      "unit",
      "isActive",
    ];

    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key)),
    );

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
      return;
    }

    const crop = await Crop.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!crop) {
      res.status(404).json({
        success: false,
        message: "Crop not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Crop updated successfully",
      data: crop,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteCrop(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({
        success: false,
        message: "Invalid crop ID",
      });
      return;
    }

    const existing = await Crop.findById(req.params.id);

    if (!existing) {
      res.status(404).json({
        success: false,
        message: "Crop not found",
      });
      return;
    }

    const referenced = await Batch.exists({ cropId: existing._id });
    if (referenced) {
      existing.isActive = false;
      await existing.save();
      res
        .status(200)
        .json({
          success: true,
          message: "Crop is used by batches and was deactivated instead",
          data: existing,
        });
      return;
    }
    await existing.deleteOne();
    res
      .status(200)
      .json({ success: true, message: "Crop deleted successfully" });
  } catch (error) {
    next(error);
  }
}
