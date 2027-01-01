import swaggerJSDoc from "swagger-jsdoc";
import { env } from "./env";

const options: swaggerJSDoc.Options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title: "DistriFlow — Dealer & Distributor Management API",
      version: "2.0.0",
      description:
        "Production REST API for managing dealer/distributor onboarding, inventory SKUs, transactional orders, product documents, and executive analytics.",
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}/api`,
        description: "Local API server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        ErrorResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string" },
            details: { type: "object", nullable: true },
          },
        },
        User: {
          type: "object",
          properties: {
            id: { type: "integer" },
            name: { type: "string" },
            email: { type: "string", format: "email" },
            role: { type: "string", enum: ["admin", "distributor", "dealer"] },
            status: { type: "string", enum: ["pending", "approved", "rejected"] },
            companyName: { type: "string", nullable: true },
            phone: { type: "string", nullable: true },
            region: { type: "string", nullable: true },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        InventoryItem: {
          type: "object",
          properties: {
            id: { type: "integer" },
            sku: { type: "string" },
            productName: { type: "string" },
            category: { type: "string" },
            description: { type: "string", nullable: true },
            quantity: { type: "integer" },
            reorderLevel: { type: "integer" },
            unitPrice: { type: "number" },
            unit: { type: "string" },
            isActive: { type: "boolean" },
          },
        },
        Order: {
          type: "object",
          properties: {
            id: { type: "integer" },
            orderNumber: { type: "string" },
            userId: { type: "integer" },
            status: {
              type: "string",
              enum: ["pending", "approved", "shipped", "delivered", "cancelled"],
            },
            totalAmount: { type: "number" },
            notes: { type: "string", nullable: true },
            createdAt: { type: "string", format: "date-time" },
          },
        },
      },
    },
    tags: [
      { name: "Health", description: "Service liveness and dependency probes" },
      { name: "Auth", description: "Authentication & refresh token rotation" },
      { name: "Users", description: "Admin onboarding approval & user management" },
      { name: "Inventory", description: "SKU catalog and stock management" },
      { name: "Orders", description: "Transactional order lifecycle" },
      { name: "Documents", description: "Product brochures and compliance files" },
      { name: "Dashboard", description: "KPIs, sales trends, and stock alerts" },
    ],
  },
  apis: ["./src/routes/*.ts", "./dist/routes/*.js"],
};

export const swaggerSpec = swaggerJSDoc(options);

