import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { env } from "./env.js";

let memoryServer = null;
let dbMode = "disconnected";

function findSystemMongod() {
  if (process.env.MONGOMS_SYSTEM_BINARY && fs.existsSync(process.env.MONGOMS_SYSTEM_BINARY)) {
    return process.env.MONGOMS_SYSTEM_BINARY;
  }
  if (process.platform !== "win32") return null;
  const baseDir = "C:\\Program Files\\MongoDB\\Server";
  if (!fs.existsSync(baseDir)) return null;
  try {
    const versions = fs.readdirSync(baseDir).sort().reverse();
    for (const ver of versions) {
      const candidate = path.join(baseDir, ver, "bin", "mongod.exe");
      if (fs.existsSync(candidate)) return candidate;
    }
  } catch {
    return null;
  }
  return null;
}

export function getDbMode() {
  return dbMode;
}

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return { mode: dbMode, uri: mongoose.connection.host };
  }

  mongoose.set("strictQuery", true);

  if (env.useInMemoryMongo) {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    const systemBinary = findSystemMongod();
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: "bizpulse",
      },
      ...(systemBinary ? { binary: { systemBinary } } : {}),
    });
    const uri = memoryServer.getUri();
    await mongoose.connect(uri);
    dbMode = "in-memory";
    console.log(
      `[DB] Connected to mongodb-memory-server (${uri})${systemBinary ? ` via ${systemBinary}` : ""}`
    );
    return { mode: dbMode, uri };
  }

  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 5000,
  });
  dbMode = "mongodb";
  console.log(`[DB] Connected to MongoDB (${env.mongodbUri})`);
  return { mode: dbMode, uri: env.mongodbUri };
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  dbMode = "disconnected";
}
