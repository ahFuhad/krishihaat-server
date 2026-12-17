import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { getDatabase, getMongoClient } from "./database.js";

export function createAuth() {
  return betterAuth({
    database: mongodbAdapter(getDatabase(), {
      client: getMongoClient(),
    }),

    emailAndPassword: {
      enabled: true,
    },

    trustedOrigins: [process.env.CLIENT_URL || "http://localhost:3000"],
  });
}
