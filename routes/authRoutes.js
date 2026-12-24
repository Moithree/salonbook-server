import express from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { verifyToken } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Better Auth ইউজারকে MongoDB users কালেকশনে sync করে Express JWT দেওয়া
router.post("/sync", async (req, res, next) => {
  try {
    const { name, email, image, phone } = req.body;

    if (!email || !name) {
      return res.status(400).json({
        success: false,
        message: "Name and email are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    let user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        image: image || "",
        phone: phone || "",
        role: "customer",
        isBlocked: false,
      });
    } else if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account is blocked. Contact support.",
      });
    }

    const token = jwt.sign(
      { userId: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
});

// বর্তমান লগইন করা ইউজারের প্রোফাইল
router.get("/me", verifyToken, (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

// অনুমোদিত প্রোফাইল আপডেট (role বা isBlocked পরিবর্তন সম্পূর্ণ নিষিদ্ধ)
router.patch("/me", verifyToken, async (req, res, next) => {
  try {
    const { name, image, phone } = req.body;

    if (
      "role" in req.body ||
      "isBlocked" in req.body ||
      "email" in req.body
    ) {
      return res.status(400).json({
        success: false,
        message: "You cannot modify role, blocked status, or email",
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        ...(name !== undefined && { name: String(name).trim() }),
        ...(image !== undefined && { image: String(image).trim() }),
        ...(phone !== undefined && { phone: String(phone).trim() }),
      },
      { new: true, runValidators: true }
    ).select("name email image phone role isBlocked");

    res.json({
      success: true,
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
});

export default router;