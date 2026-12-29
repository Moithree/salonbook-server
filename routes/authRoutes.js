import crypto from "crypto";
import express from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { verifyToken } from "../middlewares/authMiddleware.js";

const router = express.Router();

const SAFE_USER_FIELDS = "name email image phone role isBlocked";

async function verifyPassword(plainPassword, storedHash) {
  if (!plainPassword || !storedHash) return false;

  if (storedHash.startsWith("scrypt:")) {
    const parts = storedHash.split(":");
    if (parts.length !== 3) return false;
    const [, salt, originalHex] = parts;
    const derived = crypto.scryptSync(plainPassword, salt, 64);
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  }

  try {
    const bcryptMod = await import("bcryptjs");
    const bcrypt = bcryptMod.default || bcryptMod;
    return await bcrypt.compare(plainPassword, storedHash);
  } catch {
    return false;
  }
}

// Email + Password Login
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Server JWT configuration is missing",
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select(
      "+password"
    );

    if (!user || !user.password) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account is blocked. Contact support.",
      });
    }

    const isMatch = await verifyPassword(String(password), user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const token = jwt.sign(
      { userId: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    const safeUser = await User.findById(user._id).select(SAFE_USER_FIELDS);

    return res.json({
      success: true,
      token,
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
});

// Better Auth ইউজারকে MongoDB users কালেকশনে sync করে Express JWT দেওয়া
router.post("/sync", async (req, res, next) => {
  try {
    const { name, email, image, phone } = req.body || {};

    if (!email || !name) {
      return res.status(400).json({
        success: false,
        message: "Name and email are required",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Server JWT configuration is missing",
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const trimmedName = String(name).trim();

    let user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      user = await User.create({
        name: trimmedName,
        email: normalizedEmail,
        image: image ? String(image).trim() : "",
        phone: phone ? String(phone).trim() : "",
        role: "customer",
        isBlocked: false,
      });
    } else {
      if (user.isBlocked) {
        return res.status(403).json({
          success: false,
          message: "Your account is blocked. Contact support.",
        });
      }

      user.name = trimmedName;
      if (image !== undefined) user.image = String(image).trim();
      if (phone !== undefined) user.phone = String(phone).trim();
      await user.save();
    }

    const token = jwt.sign(
      { userId: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    const safeUser = await User.findById(user._id).select(SAFE_USER_FIELDS);

    res.json({
      success: true,
      token,
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
});

// বর্তমান লগইন করা ইউজারের প্রোফাইল
router.get("/me", verifyToken, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select(SAFE_USER_FIELDS);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account is blocked. Contact support.",
      });
    }

    res.json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
});

// অনুমোদিত প্রোফাইল আপডেট (role, isBlocked বা email পরিবর্তন সম্পূর্ণ নিষিদ্ধ)
router.patch("/me", verifyToken, async (req, res, next) => {
  try {
    const { name, image, phone } = req.body || {};

    if (
      "role" in (req.body || {}) ||
      "isBlocked" in (req.body || {}) ||
      "email" in (req.body || {})
    ) {
      return res.status(400).json({
        success: false,
        message: "You cannot modify role, blocked status, or email",
      });
    }

    const updates = {};
    if (name !== undefined) updates.name = String(name).trim();
    if (image !== undefined) updates.image = String(image).trim();
    if (phone !== undefined) updates.phone = String(phone).trim();

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    ).select(SAFE_USER_FIELDS);

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
});

export default router;