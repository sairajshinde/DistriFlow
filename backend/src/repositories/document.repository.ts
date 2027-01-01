import { DocumentRecord } from "../models/document.model";

export interface CreateDocumentData {
  productId: number;
  filename: string;
  originalName: string;
  fileType: string;
  fileSize: number;
  uploadedByUserId: number;
  uploadedByRole: string;
}

export const documentRepository = {
  async create(data: CreateDocumentData): Promise<DocumentRecord> {
    return DocumentRecord.create(data);
  },

  async findByProductId(productId: number): Promise<DocumentRecord[]> {
    return DocumentRecord.findAll({
      where: { productId },
      order: [["createdAt", "DESC"]],
    });
  },

  async findById(id: number): Promise<DocumentRecord | null> {
    return DocumentRecord.findByPk(id);
  },

  async deleteById(id: number): Promise<number> {
    return DocumentRecord.destroy({ where: { id } });
  },
};

