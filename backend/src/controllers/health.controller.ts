import type { Request, Response } from "express";
import { pingDB } from "../config/db";
import { pingRedis } from "../config/redis";

export async function getHealth(_req: Request, res: Response): Promise<void> {
  const [db, redis] = await Promise.all([pingDB(), pingRedis()]);
  const healthy = db === "up" && redis !== "down";
  const status = db === "down" ? "error" : redis === "down" ? "degraded" : "ok";

  res.status(healthy ? 200 : db === "down" ? 503 : 200).json({
    status,
    db,
    redis,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}

