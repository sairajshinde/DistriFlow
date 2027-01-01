import { Router } from "express";
import { userController } from "../controllers/user.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { asyncHandler } from "../utils/async-handler";
import { idParamSchema } from "../validators/common.validator";
import { listUsersQuerySchema, updateUserStatusSchema } from "../validators/user.validator";

const router = Router();

router.use(authenticate, authorize("admin"));

/**
 * @swagger
 * /users:
 *   get:
 *     summary: List users with filtering and pagination (Admin only)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Paginated list of users
 */
router.get("/", validate({ query: listUsersQuerySchema }), asyncHandler(userController.list));

/**
 * @swagger
 * /users/pending:
 *   get:
 *     summary: List dealer/distributor accounts awaiting approval (Admin only)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Pending users list
 */
router.get("/pending", asyncHandler(userController.listPending));

/**
 * @swagger
 * /users/{id}/approve:
 *   patch:
 *     summary: Approve a pending user account (Admin only)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: User approved
 */
router.patch(
  "/:id/approve",
  validate({ params: idParamSchema }),
  asyncHandler(userController.approve)
);

/**
 * @swagger
 * /users/{id}/status:
 *   patch:
 *     summary: Update user approval status (Admin only)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: User status updated
 */
router.patch(
  "/:id/status",
  validate({ params: idParamSchema, body: updateUserStatusSchema }),
  asyncHandler(userController.updateStatus)
);

/**
 * @swagger
 * /users/{id}:
 *   delete:
 *     summary: Delete a user account (Admin only)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: User deleted
 */
router.delete(
  "/:id",
  validate({ params: idParamSchema }),
  asyncHandler(userController.remove)
);

export default router;

