
import "dotenv/config";
import mongoose from "mongoose";
import { hashPassword } from "better-auth/crypto";
import {
  connectDB,
  getDatabase,
  getMongoClient,
} from "../src/config/database.js";
import User from "../src/models/User.js";

const accounts = [
  {
    email: process.env.DEMO_ADMIN_EMAIL,
    password: process.env.DEMO_ADMIN_PASSWORD,
    role: "admin",
    name: "KrishiHaat Admin",
    isVerified: true,
    farmName: "",
  },
  {
    email: process.env.DEMO_FARMER_EMAIL,
    password: process.env.DEMO_FARMER_PASSWORD,
    role: "operator",
    name: "Verified Demo Farmer",
    isVerified: true,
    farmName: "Demo Organic Farm",
  },
  {
    email: process.env.DEMO_BUYER_EMAIL,
    password: process.env.DEMO_BUYER_PASSWORD,
    role: "user",
    name: "Demo Buyer",
    isVerified: false,
    farmName: "",
  },
];

async function main() {
  for (const account of accounts) {
    if (!account.email || !account.password || account.password.length < 8) {
      throw new Error("Missing or invalid demo account environment variables.");
    }
  }

  await connectDB();

  const db = getDatabase();
  const authUsers = db.collection("user");
  const authAccounts = db.collection("account");

  for (const account of accounts) {
    const user = await authUsers.findOne({ email: account.email });

    if (!user) {
      throw new Error(`User not found: ${account.email}`);
    }

    const identifiers: Record<string, unknown>[] = [
      { accountId: account.email },
    ];

    if (user.id) identifiers.push({ userId: user.id });
    if (user._id) {
      identifiers.push({ userId: user._id });
      identifiers.push({ userId: user._id.toString() });
    }

    const credential = await authAccounts.findOne({
      providerId: "credential",
      $or: identifiers,
    });

    if (!credential) {
      throw new Error(
        `No credential record found for ${account.email}. No password changed for this account.`,
      );
    }

    const passwordHash = await hashPassword(account.password!);

    await authAccounts.updateOne(
      { _id: credential._id },
      { $set: { password: passwordHash } },
    );

    await authUsers.updateOne(
      { _id: user._id },
      {
        $set: {
          name: account.name,
          role: account.role,
          isVerified: account.isVerified,
          farmName: account.farmName,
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
        },
      },
      { upsert: true },
    );

    console.log(`Updated ${account.role} account.`);
  }

  console.log("All three demo accounts updated successfully.");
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