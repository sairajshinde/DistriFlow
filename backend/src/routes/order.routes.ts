import { Router } from "express";
import { orderController } from "../controllers/order.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { asyncHandler } from "../utils/async-handler";
import { idParamSchema } from "../validators/common.validator";
import {
  createOrderSchema,
  listOrdersQuerySchema,
  updateOrderStatusSchema,
} from "../validators/order.validator";

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * /orders:
 *   get:
 *     summary: List orders (dealers see only their own orders)
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Paginated orders list
 */
router.get("/", validate({ query: listOrdersQuerySchema }), asyncHandler(orderController.list));

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     summary: Get order details by ID
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Order details
 */
router.get("/:id", validate({ params: idParamSchema }), asyncHandler(orderController.getById));

/**
 * @swagger
 * /orders:
 *   post:
 *     summary: Create a new order atomically (calculates totals & decrements stock)
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201:
 *         description: Order created
 */
router.post("/", validate({ body: createOrderSchema }), asyncHandler(orderController.create));

/**
 * @swagger
 * /orders/{id}/status:
 *   patch:
 *     summary: Transition order status (restores stock if cancelled)
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Order status updated
 */
router.patch(
  "/:id/status",
  validate({ params: idParamSchema, body: updateOrderStatusSchema }),
  asyncHandler(orderController.updateStatus)
);

/**
 * @swagger
 * /orders/{id}/cancel:
 *   patch:
 *     summary: Cancel an order and restore inventory stock
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Order cancelled
 */
router.patch(
  "/:id/cancel",
  validate({ params: idParamSchema }),
  asyncHandler(orderController.cancel)
);

export default router;

