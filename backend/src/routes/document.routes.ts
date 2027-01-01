import { Router } from "express";
import { documentController } from "../controllers/document.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";
import { uploadMiddleware } from "../middlewares/upload.middleware";
import { validate } from "../middlewares/validate.middleware";
import { asyncHandler } from "../utils/async-handler";
import { idParamSchema } from "../validators/common.validator";
import { uploadDocumentBodySchema } from "../validators/document.validator";

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * /documents/product/{id}:
 *   get:
 *     summary: List documents attached to an inventory product ID
 *     tags: [Documents]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: List of documents
 */
router.get(
  "/product/:id",
  validate({ params: idParamSchema }),
  asyncHandler(documentController.listByProduct)
);

/**
 * @swagger
 * /documents/{id}/download:
 *   get:
 *     summary: Download a stored product document
 *     tags: [Documents]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: File stream
 */
router.get(
  "/:id/download",
  validate({ params: idParamSchema }),
  asyncHandler(documentController.download)
);

/**
 * @swagger
 * /documents:
 *   post:
 *     summary: Upload a document for an inventory product (Admin/Distributor)
 *     tags: [Documents]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201:
 *         description: Document uploaded
 */
router.post(
  "/",
  authorize("admin", "distributor"),
  uploadMiddleware.single("file"),
  validate({ body: uploadDocumentBodySchema }),
  asyncHandler(documentController.upload)
);

/**
 * @swagger
 * /documents/{id}:
 *   delete:
 *     summary: Delete a document record and file (Admin/Distributor)
 *     tags: [Documents]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Document deleted
 */
router.delete(
  "/:id",
  authorize("admin", "distributor"),
  validate({ params: idParamSchema }),
  asyncHandler(documentController.remove)
);

export default router;

