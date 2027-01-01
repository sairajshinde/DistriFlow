import { Router } from "express";
import { inventoryController } from "../controllers/inventory.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { asyncHandler } from "../utils/async-handler";
import { idParamSchema } from "../validators/common.validator";
import {
  createInventorySchema,
  listInventoryQuerySchema,
  updateInventorySchema,
} from "../validators/inventory.validator";

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * /inventory:
 *   get:
 *     summary: List inventory SKUs with search, category, low-stock filter, and pagination
 *     tags: [Inventory]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Paginated inventory list
 */
router.get(
  "/",
  validate({ query: listInventoryQuerySchema }),
  asyncHandler(inventoryController.list)
);

/**
 * @swagger
 * /inventory/categories:
 *   get:
 *     summary: Get distinct inventory categories
 *     tags: [Inventory]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: List of categories
 */
router.get("/categories", asyncHandler(inventoryController.categories));

/**
 * @swagger
 * /inventory/{id}:
 *   get:
 *     summary: Get single inventory SKU by ID
 *     tags: [Inventory]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Inventory item details
 */
router.get(
  "/:id",
  validate({ params: idParamSchema }),
  asyncHandler(inventoryController.getById)
);

/**
 * @swagger
 * /inventory:
 *   post:
 *     summary: Create a new inventory SKU (Admin/Distributor)
 *     tags: [Inventory]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201:
 *         description: Inventory item created
 */
router.post(
  "/",
  authorize("admin", "distributor"),
  validate({ body: createInventorySchema }),
  asyncHandler(inventoryController.create)
);

/**
 * @swagger
 * /inventory/{id}:
 *   put:
 *     summary: Update an inventory SKU (Admin/Distributor)
 *     tags: [Inventory]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Inventory item updated
 */
router.put(
  "/:id",
  authorize("admin", "distributor"),
  validate({ params: idParamSchema, body: updateInventorySchema }),
  asyncHandler(inventoryController.update)
);

/**
 * @swagger
 * /inventory/{id}:
 *   delete:
 *     summary: Delete an inventory SKU (Admin/Distributor)
 *     tags: [Inventory]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Inventory item deleted
 */
router.delete(
  "/:id",
  authorize("admin", "distributor"),
  validate({ params: idParamSchema }),
  asyncHandler(inventoryController.remove)
);

export default router;

