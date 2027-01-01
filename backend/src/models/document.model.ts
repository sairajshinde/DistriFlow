import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from "sequelize";
import { sequelize } from "../config/db";

export class DocumentRecord extends Model<
  InferAttributes<DocumentRecord>,
  InferCreationAttributes<DocumentRecord>
> {
  declare id: CreationOptional<number>;
  declare productId: number;
  declare filename: string;
  declare originalName: string;
  declare fileType: string;
  declare fileSize: number;
  declare uploadedByUserId: number;
  declare uploadedByRole: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

DocumentRecord.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    productId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    filename: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    originalName: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    fileType: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    fileSize: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    uploadedByUserId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    uploadedByRole: {
      type: DataTypes.STRING(32),
      allowNull: false,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: "documents",
    timestamps: true,
    indexes: [{ fields: ["productId"] }],
  }
);

