import fs from "fs";
import path from "path";
import { uploadDirectory } from "../middlewares/upload.middleware";
import type { AuthenticatedUser } from "../middlewares/auth.middleware";
import { documentRepository } from "../repositories/document.repository";
import { inventoryRepository } from "../repositories/inventory.repository";
import { AppError } from "../utils/app-error";

export const documentService = {
  async upload(productId: number, file: Express.Multer.File, actor: AuthenticatedUser) {
    const product = await inventoryRepository.findById(productId);
    if (!product) {
      // Remove orphaned uploaded file
      const filePath = path.join(uploadDirectory, file.filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      throw AppError.notFound("Referenced inventory product not found");
    }

    return documentRepository.create({
      productId,
      filename: file.filename,
      originalName: file.originalname,
      fileType: file.mimetype,
      fileSize: file.size,
      uploadedByUserId: actor.id,
      uploadedByRole: actor.role,
    });
  },

  async listByProduct(productId: number) {
    const product = await inventoryRepository.findById(productId);
    if (!product) {
      throw AppError.notFound("Inventory product not found");
    }
    return documentRepository.findByProductId(productId);
  },

  async getDownloadInfo(documentId: number) {
    const doc = await documentRepository.findById(documentId);
    if (!doc) {
      throw AppError.notFound("Document not found");
    }

    const safeFilename = path.basename(doc.filename);
    const fullPath = path.join(uploadDirectory, safeFilename);
    if (!fs.existsSync(fullPath)) {
      throw AppError.notFound("Document file is missing from storage");
    }

    return { doc, fullPath };
  },

  async remove(documentId: number) {
    const doc = await documentRepository.findById(documentId);
    if (!doc) {
      throw AppError.notFound("Document not found");
    }

    await documentRepository.deleteById(documentId);

    const safeFilename = path.basename(doc.filename);
    const fullPath = path.join(uploadDirectory, safeFilename);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  },
};

