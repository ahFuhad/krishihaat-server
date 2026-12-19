import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { getDatabase, getMongoClient } from "./database.js";

export function createAuth() {
  const isProduction = process.env.NODE_ENV === "production";

  return betterAuth({
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:5000",

    database: mongodbAdapter(getDatabase(), {
      client: getMongoClient(),
    }),

    emailAndPassword: {
      enabled: true,
    },

    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID || "",
        clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
        prompt: "select_account",
      },
    },

    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "user",
          input: true,
        },
        farmName: {
          type: "string",
          required: false,
          input: true,
        },
        phone: {
          type: "string",
          required: false,
          input: true,
        },
        district: {
          type: "string",
          required: false,
          input: true,
        },
        address: {
          type: "string",
          required: false,
          input: true,
        },
        isVerified: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
      },
    },

    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const role = user.role === "operator" ? "operator" : "user";

            if (
              role === "operator" &&
              (typeof user.farmName !== "string" || !user.farmName.trim())
            ) {
              throw new Error("Farm or group name is required");
            }

            return {
              data: {
                ...user,
                role,
                isVerified: false,
              },
            };
          },
        },
      },
    },

    advanced: {
      defaultCookieAttributes: {
        sameSite: isProduction ? "none" : "lax",
        secure: isProduction,
      },
    },

    trustedOrigins: [process.env.CLIENT_URL || "http://localhost:3000"],
  });
}
