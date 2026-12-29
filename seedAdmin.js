import crypto from "crypto";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import { User } from "./models/User.js";

dotenv.config();

async function hashPassword(plainPassword) {
  try {
    const bcryptMod = await import("bcryptjs");
    const bcrypt = bcryptMod.default || bcryptMod;
    return await bcrypt.hash(plainPassword, 10);
  } catch {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(plainPassword, salt, 64).toString("hex");
    return `scrypt:${salt}:${derived}`;
  }
}

const run = async () => {
  await connectDB();

  const adminEmail = (
    process.env.SEED_ADMIN_EMAIL || "admin@salonbook.com"
  )
    .toLowerCase()
    .trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";

  const passwordHash = await hashPassword(adminPassword);

  await User.findOneAndUpdate(
    { email: adminEmail },
    {
      $set: {
        name: "SalonBook Admin",
        email: adminEmail,
        role: "admin",
        isBlocked: false,
        password: passwordHash,
      },
    },
    { upsert: true, new: true }
  );

  console.log(`Admin ready: ${adminEmail}`);
  console.log(`Password set for seed: ${adminPassword}`);
  process.exit(0);
};

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});