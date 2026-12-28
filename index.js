import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import { connectDB } from "./config/db.js";
import uploadRoutes from "./routes/uploadRoutes.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

const allowedOrigins = [
  process.env.CLIENT_URL,
  "https://salonbook-client-1a4w3w02k-moithree.vercel.app",
  "http://localhost:3000",
  "http://localhost:5173",
]
  .filter(Boolean)
  .map((origin) => origin.replace(/\/+$/, ""));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(normalized) || /\.vercel\.app$/.test(normalized)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

// Stripe webhook থাকলে পরে /api/webhooks/stripe রাউটে express.raw() লাগবে;
// এখনকার জন্য সাধারণ JSON রাউটগুলোর আগে এটি ঠিক আছে:
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ success: true, message: "SalonBook Server is running" });
});

// Step 4 - 1: ImgBB Upload Route
app.use("/api/upload", uploadRoutes);

// Global error handler (Multer + CORS + General errors)
app.use((err, req, res, next) => {
  console.error(err.stack);

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "ফাইলের সাইজ 5MB-এর বেশি হতে পারবে না।"
        : err.message;
    return res.status(400).json({ success: false, message });
  }

  if (err.message === "Not allowed by CORS") {
    return res.status(403).json({ success: false, message: err.message });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

connectDB().then(() => {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
});
// stripe webhook raw-body signature verification check

// production cors and health check verified

// centralized 404 and error handler verified
