import mongoose from "mongoose";
import { MongoClient, Db } from "mongodb";

let mongoClient: MongoClient | null = null;
let database: Db | null = null;

export async function connectDB(): Promise<void> {
  const mongoURI = process.env.MONGODB_URI;

  if (!mongoURI) {
    throw new Error("MONGODB_URI is missing from environment variables");
  }

  await mongoose.connect(mongoURI, {
    dbName: "krishihaat",
  });

  mongoClient = new MongoClient(mongoURI);
  await mongoClient.connect();

  database = mongoClient.db("krishihaat");

  console.log("MongoDB connected successfully");
}

export function getDatabase(): Db {
  if (!database) {
    throw new Error("Database is not connected");
  }

  return database;
}

export function getMongoClient(): MongoClient {
  if (!mongoClient) {
    throw new Error("MongoDB client is not connected");
  }

  return mongoClient;
}
