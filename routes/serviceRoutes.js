import express from "express";
import Service from "../models/Service.js";
import { verifyToken, verifyAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

const makeSlug = (text = "") =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

// GET /api/services?search=&category=&minPrice=&maxPrice=&sort=
router.get("/", async (req, res, next) => {
  try {
    const {
      search = "",
      category = "",
      minPrice,
      maxPrice,
      sort = "newest",
      includeInactive = "false",
    } = req.query;

    const filter = {};

    if (includeInactive !== "true") {
      filter.isActive = true;
    }

    if (category && category !== "all") {
      filter.category = new RegExp(`^${category.trim()}$`, "i");
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== "" && minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
        filter.price.$gte = Number(minPrice);
      }
      if (maxPrice !== "" && maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
        filter.price.$lte = Number(maxPrice);
      }
      if (Object.keys(filter.price).length === 0) {
        delete filter.price;
      }
    }

    if (search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { title: regex },
        { description: regex },
        { category: regex },
      ];
    }

    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      title_asc: { title: 1 },
    };

    const sortOption = sortMap[sort] || sortMap.newest;

    const services = await Service.find(filter).sort(sortOption);

    res.status(200).json({
      success: true,
      count: services.length,
      data: services,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/services/:id
router.get("/:id", async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, message: "সার্ভিস পাওয়া যায়নি।" });
    }
    res.status(200).json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
});

// POST /api/services (Admin only)
router.post("/", verifyToken, verifyAdmin, async (req, res, next) => {
  try {
    const { title, category, description, price, durationMinutes, imageUrl, isActive } = req.body;

    const baseSlug = makeSlug(title) || `service-${Date.now()}`;
    const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const service = await Service.create({
      title,
      slug,
      category,
      description,
      price: Number(price),
      durationMinutes: Number(durationMinutes),
      imageUrl: imageUrl || "",
      isActive: isActive ?? true,
    });

    res.status(201).json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/services/:id (Admin only)
router.patch("/:id", verifyToken, verifyAdmin, async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.title && !updates.slug) {
      updates.slug = `${makeSlug(updates.title)}-${Date.now().toString().slice(-4)}`;
    }

    const service = await Service.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!service) {
      return res.status(404).json({ success: false, message: "সার্ভিস পাওয়া যায়নি।" });
    }

    res.status(200).json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/services/:id (Admin only)
router.delete("/:id", verifyToken, verifyAdmin, async (req, res, next) => {
  try {
    const service = await Service.findByIdAndDelete(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, message: "সার্ভিস পাওয়া যায়নি।" });
    }
    res.status(200).json({ success: true, message: "সার্ভিস ডিলিট হয়েছে।" });
  } catch (err) {
    next(err);
  }
});

export default router;