import { connectDB, disconnectDB } from "./config/db.js";
import { seedDemoData } from "./services/seedService.js";

async function run() {
  try {
    const dbInfo = await connectDB();
    const result = await seedDemoData();
    console.log(`[Seed] Completed (${dbInfo.mode}):`, JSON.stringify(result, null, 2));
  } catch (err) {
    console.error("[Seed] Failed:", err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

run();
