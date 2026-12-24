import express from "express";
import multer from "multer";
import { verifyToken, verifyAdmin } from "../middleware/authMiddleware.js"; // তোমার ফাইল/নাম অনুযায়ী মিলিয়ে নিও

const router = express.Router();

// ফাইল ডিস্কে না রেখে RAM-এ রাখা (Vercel/Render-এর মতো জায়গায় নিরাপদ)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // সর্বোচ্চ 5MB
  },
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("শুধুমাত্র JPG, PNG, WEBP বা GIF ছবি আপলোড করা যাবে।"));
    }
  },
});

// POST /api/upload
router.post("/", verifyToken, verifyAdmin, upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "কোনো ছবি ফাইল পাওয়া যায়নি (field name: image)।" });
    }

    const apiKey = process.env.IMGBB_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ message: "সার্ভারে IMGBB_API_KEY কনফিগার করা নেই।" });
    }

    // Buffer -> Base64
    const base64Image = req.file.buffer.toString("base64");

    const formData = new FormData();
    formData.append("key", apiKey);
    formData.append("image", base64Image);
    if (req.body?.name) {
      formData.append("name", req.body.name);
    }

    const imgbbRes = await fetch("https://api.imgbb.com/1/upload", {
      method: "POST",
      body: formData,
    });

    const imgbbData = await imgbbRes.json();

    if (!imgbbRes.ok || !imgbbData?.success) {
      return res.status(502).json({
        message: "ImgBB-এ ছবি আপলোড ব্যর্থ হয়েছে।",
        error: imgbbData?.error?.message || "Unknown ImgBB error",
      });
    }

    return res.status(200).json({
      success: true,
      url: imgbbData.data.display_url || imgbbData.data.url,
      directUrl: imgbbData.data.url,
      deleteUrl: imgbbData.data.delete_url,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message || "আপলোড প্রসেসে সমস্যা হয়েছে।",
    });
  }
});

export default router;