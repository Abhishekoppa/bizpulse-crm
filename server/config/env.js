import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  clientUrls: (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean),
  mongodbUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/bizpulse",
  useInMemoryMongo: String(process.env.USE_IN_MEMORY_MONGO || "false").toLowerCase() === "true",
  autoSeedInMemory: String(process.env.AUTO_SEED_IN_MEMORY || "true").toLowerCase() !== "false",
  jwtSecret: process.env.JWT_SECRET || "bizpulse-dev-secret-change-in-production",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
};

export function assertSafeEnv() {
  if (env.nodeEnv === "production" && env.jwtSecret.includes("dev-secret")) {
    throw new Error("JWT_SECRET must be set to a strong secret in production.");
  }
}
