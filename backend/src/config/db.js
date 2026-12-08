import mongoose from "mongoose";

export const DEFAULT_MONGO_URI = "mongodb://127.0.0.1:27017/medislot";

/**
 * Connects Mongoose to the local MongoDB Community Server.
 */
export async function connectDB(uri = process.env.MONGO_URI || DEFAULT_MONGO_URI) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  await mongoose.connect(uri);
  console.log(`Connected to MongoDB at ${uri}`);
  return mongoose.connection;
}
