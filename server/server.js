import http from "http";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import { assertSafeEnv, env } from "./config/env.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { initSocket } from "./socket/index.js";
import apiRoutes from "./routes/index.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { seedDemoData } from "./services/seedService.js";

assertSafeEnv();

const app = express();

app.use(
  cors({
    origin: env.clientUrls.length === 1 ? env.clientUrls[0] : env.clientUrls,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

if (env.nodeEnv !== "test") {
  app.use(morgan("dev"));
}

app.get("/", (_req, res) => {
  res.json({
    name: "BizPulse CRM API",
    version: "1.0.0",
    docs: "/api/health",
  });
});

app.use("/api", apiRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

const httpServer = http.createServer(app);
initSocket(httpServer);

async function start() {
  try {
    const dbInfo = await connectDB();
    if (dbInfo.mode === "in-memory" && env.autoSeedInMemory) {
      const seedResult = await seedDemoData();
      console.log("[Seed] In-memory DB initialized:", seedResult);
    }

    httpServer.listen(env.port, () => {
      console.log(
        `[BizPulse] API & Socket.IO server listening on http://localhost:${env.port} (DB: ${dbInfo.mode})`
      );
    });
  } catch (err) {
    console.error("[Startup Error]", err);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\n[BizPulse] Received ${signal}, shutting down gracefully...`);
  httpServer.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

start();
