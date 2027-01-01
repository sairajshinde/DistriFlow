export type UserRole = "admin" | "distributor" | "dealer";
export type UserStatus = "pending" | "approved" | "rejected";
export type OrderStatus = "pending" | "approved" | "shipped" | "delivered" | "cancelled";

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  details?: Record<string, string[]>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  companyName: string | null;
  phone: string | null;
  region: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  accessToken: string;
  user: User;
}

export interface DocumentRecord {
  id: number;
  productId: number;
  filename: string;
  originalName: string;
  fileType: string;
  fileSize: number;
  uploadedByUserId: number;
  uploadedByRole: string;
  createdAt: string;
}

export interface InventoryItem {
  id: number;
  sku: string;
  productName: string;
  category: string;
  description: string | null;
  quantity: number;
  reorderLevel: number;
  unitPrice: number;
  unit: string;
  isActive: boolean;
  documents?: Pick<DocumentRecord, "id" | "originalName" | "fileType" | "fileSize" | "createdAt">[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: number;
  inventoryId: number;
  sku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number;
  status: OrderStatus;
  totalAmount: number;
  notes: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: Pick<User, "id" | "name" | "email" | "role" | "companyName" | "region">;
  items: OrderItem[];
}

export interface DashboardStats {
  kpis: {
    totalProducts: number;
    lowStockCount: number;
    totalOrders: number;
    totalRevenue: number;
    activePartners: number;
    pendingUsersCount: number;
  };
  lowStockProducts: InventoryItem[];
  orderStatusBreakdown: Array<{ status: OrderStatus; count: number }>;
  monthlySales: Array<{
    label: string;
    year: number;
    month: number;
    revenue: number;
    orders: number;
  }>;
  topSellingProducts: Array<{
    inventoryId: number;
    sku: string;
    productName: string;
    quantitySold: number;
    revenue: number;
  }>;
}

