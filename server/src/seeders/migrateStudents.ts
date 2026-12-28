
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db";
import { User } from "../models/User";

async function migrateStudents() {
  await connectDB();

  const users = await User.find({})
    .sort({ createdAt: 1, username: 1 })
    .select("_id username fullName studentCode");

  let counter = 1;

  for (const user of users) {
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          fullName: user.fullName || user.username,
          studentCode:
            user.studentCode ||
            `TAL-${String(counter).padStart(3, "0")}`
        }
      }
    );

    counter++;
  }

  console.log(`Migration complete: ${users.length} users updated.`);
  await mongoose.disconnect();
}

migrateStudents().catch(async error => {
  console.error(error);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
