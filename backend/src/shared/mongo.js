import mongoose from "mongoose";
import "dotenv/config";

export async function connectMongo() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Missing MONGODB_URI");
  }

  mongoose.set("strictQuery", true);

  await mongoose.connect(uri, {
    autoIndex: process.env.NODE_ENV !== "production"
  });

  console.log(`mongo_connected uri=${redactMongoUri(uri)}`);
}

function redactMongoUri(uri) {
  try {
    const url = new URL(uri);
    if (url.password) url.password = "*****";
    return url.toString();
  } catch {
    return "<invalid_uri>";
  }
}
