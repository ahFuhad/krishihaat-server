import mongoose, { Document, Model, Schema } from "mongoose";

export interface ICrop extends Document {
  name: string;
  slug: string;
  category: string;
  description: string;
  image: string;
  unit: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const cropSchema = new Schema<ICrop>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    image: {
      type: String,
      default: "",
    },

    unit: {
      type: String,
      default: "kg",
      lowercase: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

const Crop: Model<ICrop> =
  mongoose.models.Crop || mongoose.model<ICrop>("Crop", cropSchema);

export default Crop;
