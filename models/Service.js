import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "সার্ভিসের নাম আবশ্যক"],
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
      required: [true, "ক্যাটাগরি আবশ্যক"],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, "বিবরণ আবশ্যক"],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "দাম আবশ্যক"],
      min: [0, "দাম 0-এর কম হতে পারবে না"],
      index: true,
    },
    durationMinutes: {
      type: Number,
      required: [true, "সময় (মিনিটে) আবশ্যক"],
      min: [5, "সময় অন্তত 5 মিনিট হতে হবে"],
    },
    imageUrl: {
      type: String,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

// টেক্সট সার্চের জন্য ইনডেক্স
serviceSchema.index({ title: "text", description: "text", category: "text" });

export default mongoose.model("Service", serviceSchema);