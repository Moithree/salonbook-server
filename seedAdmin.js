import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import { User } from "./models/User.js";

dotenv.config();

const run = async () => {
  await connectDB();

  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@salonbook.local";
  const adminPasswordHint = "ইভ্যালুয়েশনের জন্য Better Auth ক্রেডেনশিয়াল আলাদাভাবে সেট করো";

  await User.findOneAndUpdate(
    { email: adminEmail },
    {
      $setOnInsert: {
        name: "SalonBook Admin",
        email: adminEmail,
        role: "admin",
        isBlocked: false,
      },
    },
    { upsert: true, new: true }
  );

  console.log(`Admin record ready: ${adminEmail} (${adminPasswordHint})`);
  process.exit(0);
};

run();