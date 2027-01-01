import { User } from "./user.model";
import { RefreshToken } from "./refresh-token.model";
import { Inventory } from "./inventory.model";
import { Order } from "./order.model";
import { OrderItem } from "./order-item.model";
import { DocumentRecord } from "./document.model";

// Associations
User.hasMany(RefreshToken, { foreignKey: "userId", as: "refreshTokens", onDelete: "CASCADE" });
RefreshToken.belongsTo(User, { foreignKey: "userId", as: "user" });

User.hasMany(Order, { foreignKey: "userId", as: "orders" });
Order.belongsTo(User, { foreignKey: "userId", as: "customer" });

Order.hasMany(OrderItem, { foreignKey: "orderId", as: "items", onDelete: "CASCADE" });
OrderItem.belongsTo(Order, { foreignKey: "orderId", as: "order" });

Inventory.hasMany(OrderItem, { foreignKey: "inventoryId", as: "orderItems" });
OrderItem.belongsTo(Inventory, { foreignKey: "inventoryId", as: "product" });

Inventory.hasMany(DocumentRecord, {
  foreignKey: "productId",
  as: "documents",
  onDelete: "CASCADE",
});
DocumentRecord.belongsTo(Inventory, { foreignKey: "productId", as: "product" });

User.hasMany(DocumentRecord, { foreignKey: "uploadedByUserId", as: "uploadedDocuments" });
DocumentRecord.belongsTo(User, { foreignKey: "uploadedByUserId", as: "uploader" });

export { User, RefreshToken, Inventory, Order, OrderItem, DocumentRecord };

