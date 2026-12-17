import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { getDatabase, getMongoClient } from "./database.js";

export function createAuth() {
  return betterAuth({
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:5000",
    
    database: mongodbAdapter(getDatabase(), {
      client: getMongoClient(),
    }),

    emailAndPassword: {
      enabled: true,
    },

    trustedOrigins: [process.env.CLIENT_URL || "http://localhost:3000"],
  });
}
