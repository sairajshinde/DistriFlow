import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env";
import { swaggerSpec } from "./config/swagger";
import { requestLogger } from "./middlewares/request-logger.middleware";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware";
import apiRouter from "./routes";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(requestLogger);

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 500,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many requests, please try again later." },
  });
  app.use("/api", limiter);

  app.get("/", (_req, res) => {
    res.json({
      name: "DistriFlow API",
      version: "2.0.0",
      docs: "/api-docs",
      health: "/api/health",
    });
  });

  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get("/api-docs.json", (_req, res) => res.json(swaggerSpec));

  app.use("/api", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const serverlessApp = express();
let initPromise: Promise<void> | null = null;
async function ensureConnected(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const { connectDB, sequelize } = await import("./config/db");
      const { connectRedis } = await import("./config/redis");
      await import("./models");
      await connectDB();
      await sequelize.sync();
      await connectRedis();
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}
serverlessApp.use((req, _res, next) => {
  ensureConnected()
    .then(() => next())
    .catch((err) => {
      if (req.path === "/api/health" || req.path.startsWith("/api-docs")) return next();
      return next(err);
    });
});
serverlessApp.use(createApp());
export default serverlessApp;

