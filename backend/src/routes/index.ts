import { Router } from "express";
import healthRoutes from "./health.routes";
import authRoutes from "./auth.routes";
import userRoutes from "./user.routes";
import inventoryRoutes from "./inventory.routes";
import orderRoutes from "./order.routes";
import documentRoutes from "./document.routes";
import dashboardRoutes from "./dashboard.routes";

const apiRouter = Router();

apiRouter.use("/health", healthRoutes);
apiRouter.use("/auth", authRoutes);
apiRouter.use("/users", userRoutes);
apiRouter.use("/inventory", inventoryRoutes);
apiRouter.use("/orders", orderRoutes);
apiRouter.use("/documents", documentRoutes);
apiRouter.use("/dashboard", dashboardRoutes);

export default apiRouter;

