import { Router } from "express";
import { getHealth } from "../controllers/health.controller";
import { asyncHandler } from "../utils/async-handler";

const router = Router();

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Service health check (actively pings DB and Redis)
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Healthy or degraded (if optional Redis is down)
 *       503:
 *         description: Database unavailable
 */
router.get("/", asyncHandler(getHealth));

export default router;

