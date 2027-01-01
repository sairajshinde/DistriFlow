import type { Request, Response } from "express";
import { documentService } from "../services/document.service";
import { AppError } from "../utils/app-error";
import type { UploadDocumentBody } from "../validators/document.validator";

export const documentController = {
  async upload(req: Request, res: Response): Promise<void> {
    if (!req.file) {
      throw AppError.badRequest("File is required");
    }
    const { productId } = req.body as UploadDocumentBody;
    const data = await documentService.upload(productId, req.file, req.user!);
    res.status(201).json({ success: true, data });
  },

  async listByProduct(req: Request, res: Response): Promise<void> {
    const data = await documentService.listByProduct(Number(req.params.id));
    res.json({ success: true, data });
  },

  async download(req: Request, res: Response): Promise<void> {
    const { doc, fullPath } = await documentService.getDownloadInfo(Number(req.params.id));
    res.setHeader("Content-Type", doc.fileType);
    res.download(fullPath, doc.originalName);
  },

  async remove(req: Request, res: Response): Promise<void> {
    await documentService.remove(Number(req.params.id));
    res.json({ success: true, message: "Document deleted" });
  },
};

