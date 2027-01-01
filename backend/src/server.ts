import http from "http";
import { createApp } from "./app";
import { connectDB, sequelize } from "./config/db";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { closeRedis, connectRedis } from "./config/redis";
import "./models";

async function bootstrap(): Promise<void> {
  await connectDB();
  await sequelize.sync();
  await connectRedis();

  const app = createApp();
  const server = http.createServer(app);

  server.listen(env.PORT, () => {
    logger.info(
      {
        port: env.PORT,
        env: env.NODE_ENV,
        docs: `http://localhost:${env.PORT}/api-docs`,
        health: `http://localhost:${env.PORT}/api/health`,
      },
      "DistriFlow backend server started"
    );
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Shutting down gracefully...");
    server.close(async () => {
      await closeRedis();
      await sequelize.close();
      logger.info("Shutdown complete");
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

bootstrap().catch((err) => {
  logger.fatal({ err }, "Failed to start DistriFlow backend");
  process.exit(1);
});

