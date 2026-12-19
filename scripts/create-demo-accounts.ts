import "dotenv/config";
import mongoose from "mongoose";
import {
  connectDB,
  getDatabase,
  getMongoClient,
} from "../src/config/database.js";
import { createAuth } from "../src/config/auth.js";
import User from "../src/models/User.js";

const accounts = [
  {
    name: "KrishiHaat Admin",
    email: "admin@krishihaat.demo",
    password: "KrishiAdmin@2026",
    role: "admin",
    isVerified: true,
    farmName: "",
  },
  {
    name: "Verified Demo Farmer",
    email: "farmer@krishihaat.demo",
    password: "KrishiFarmer@2026",
    role: "operator",
    isVerified: true,
    farmName: "Demo Organic Farm",
  },
  {
    name: "Demo Buyer",
    email: "buyer@krishihaat.demo",
    password: "KrishiBuyer@2026",
    role: "user",
    isVerified: false,
    farmName: "",
  },
] as const;

async function main() {
  await connectDB();
  const auth = createAuth();
  const authUsers = getDatabase().collection("user");

  for (const account of accounts) {
    const existing = await authUsers.findOne({ email: account.email });
    if (!existing) {
      const result = await auth.api.signUpEmail({
        body: {
          name: account.name,
          email: account.email,
          password: account.password,
        },
      });
      if (!result?.user)
        throw new Error(`BetterAuth failed to create ${account.email}`);
    }
    await authUsers.updateOne(
      { email: account.email },
      {
        $set: {
          name: account.name,
          role: account.role,
          isVerified: account.isVerified,
          farmName: account.farmName,
          phone: "01700000000",
          district: "Dhaka",
          address: "Demo address",
        },
      },
    );
    await User.updateOne(
      { email: account.email },
      {
        $set: {
          name: account.name,
          role: account.role,
          isVerified: account.isVerified,
          farmName: account.farmName,
          phone: "01700000000",
          district: "Dhaka",
          address: "Demo address",
        },
        $setOnInsert: { email: account.email, image: "" },
      },
      { upsert: true },
    );
    console.log(`Ready ${account.role}: ${account.email}`);
  }
  console.log("Demo accounts created/updated. Passwords are listed in README.");
}
main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
    await getMongoClient().close();
  });
