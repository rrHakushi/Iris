import { LynxClient } from "./client/client";

export const client = new LynxClient();

await client.start();

let isShuttingDown = false;

const shutdown = async () => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  try {
    const { rewindBuffer } = await import("./services/rewindBufferService");
    await rewindBuffer.flushToDatabase();
  } catch (err) {
    console.error("Failed to flush buffer on shutdown:", err);
  }

  await client.destroy();
  await client.cache.close();
  await client.prisma.close();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
