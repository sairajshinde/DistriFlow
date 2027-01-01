import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from "sequelize";
import { sequelize } from "../config/db";

export class Inventory extends Model<
  InferAttributes<Inventory>,
  InferCreationAttributes<Inventory>
> {
  declare id: CreationOptional<number>;
  declare sku: string;
  declare productName: string;
  declare category: string;
  declare description: CreationOptional<string | null>;
  declare quantity: CreationOptional<number>;
  declare reorderLevel: CreationOptional<number>;
  declare unitPrice: number;
  declare unit: CreationOptional<string>;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Inventory.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    sku: {
      type: DataTypes.STRING(48),
      allowNull: false,
      unique: true,
    },
    productName: {
      type: DataTypes.STRING(160),
      allowNull: false,
    },
    category: {
      type: DataTypes.STRING(80),
      allowNull: false,
      defaultValue: "General",
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    quantity: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    reorderLevel: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 20,
    },
    unitPrice: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      get() {
        const raw = this.getDataValue("unitPrice") as unknown as string | number;
        return Number(raw);
      },
    },
    unit: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: "pcs",
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: "inventory",
    timestamps: true,
    indexes: [
      { unique: true, fields: ["sku"] },
      { fields: ["category"] },
      { fields: ["quantity"] },
    ],
  }
);

