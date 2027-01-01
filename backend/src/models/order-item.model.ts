import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from "sequelize";
import { sequelize } from "../config/db";

export class OrderItem extends Model<
  InferAttributes<OrderItem>,
  InferCreationAttributes<OrderItem>
> {
  declare id: CreationOptional<number>;
  declare orderId: number;
  declare inventoryId: number;
  declare sku: string;
  declare productName: string;
  declare quantity: number;
  declare unitPrice: number;
  declare lineTotal: number;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

OrderItem.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    orderId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    inventoryId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    sku: {
      type: DataTypes.STRING(48),
      allowNull: false,
    },
    productName: {
      type: DataTypes.STRING(160),
      allowNull: false,
    },
    quantity: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    unitPrice: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      get() {
        const raw = this.getDataValue("unitPrice") as unknown as string | number;
        return Number(raw);
      },
    },
    lineTotal: {
      type: DataTypes.DECIMAL(14, 2),
      allowNull: false,
      get() {
        const raw = this.getDataValue("lineTotal") as unknown as string | number;
        return Number(raw);
      },
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: "order_items",
    timestamps: true,
    indexes: [
      { fields: ["orderId"] },
      { fields: ["inventoryId"] },
    ],
  }
);

