import bcrypt from "bcrypt";
import { connectDB, sequelize } from "../config/db";
import { logger } from "../config/logger";
import { Inventory, Order, OrderItem, User } from "../models";
import type { OrderStatus } from "../models/order.model";

const SEED_USERS = [
  {
    name: "Aarav Mehta",
    email: "admin@distriflow.io",
    password: "Password123!",
    role: "admin" as const,
    status: "approved" as const,
    companyName: "DistriFlow HQ",
    phone: "+1-555-0100",
    region: "National",
  },
  {
    name: "Priya Nair",
    email: "distributor@distriflow.io",
    password: "Password123!",
    role: "distributor" as const,
    status: "approved" as const,
    companyName: "Apex Regional Logistics",
    phone: "+1-555-0142",
    region: "West Coast",
  },
  {
    name: "Marcus Chen",
    email: "dealer@distriflow.io",
    password: "Password123!",
    role: "dealer" as const,
    status: "approved" as const,
    companyName: "Metro Hardware Supply",
    phone: "+1-555-0188",
    region: "Pacific Northwest",
  },
  {
    name: "Elena Rodriguez",
    email: "dealer2@distriflow.io",
    password: "Password123!",
    role: "dealer" as const,
    status: "approved" as const,
    companyName: "Sunbelt Builders Depot",
    phone: "+1-555-0211",
    region: "Southwest",
  },
  {
    name: "Jordan Patel",
    email: "pending.dealer@distriflow.io",
    password: "Password123!",
    role: "dealer" as const,
    status: "pending" as const,
    companyName: "Harborline Traders",
    phone: "+1-555-0255",
    region: "East Coast",
  },
  {
    name: "Sophia Kim",
    email: "pending.distributor@distriflow.io",
    password: "Password123!",
    role: "distributor" as const,
    status: "pending" as const,
    companyName: "NorthStar Freight Co.",
    phone: "+1-555-0299",
    region: "Midwest",
  },
];

const SEED_INVENTORY = [
  {
    sku: "DF-PUMP-101",
    productName: "HydroMax Centrifugal Pump 2HP",
    category: "Pumps & Motors",
    description: "Cast-iron industrial pump rated for 140 L/min continuous flow.",
    quantity: 64,
    reorderLevel: 15,
    unitPrice: 485.0,
    unit: "unit",
  },
  {
    sku: "DF-VALVE-204",
    productName: "Stainless Ball Valve 2-Inch",
    category: "Valves & Fittings",
    description: "316 stainless steel flanged valve, PN40 pressure rating.",
    quantity: 12,
    reorderLevel: 25,
    unitPrice: 68.5,
    unit: "pcs",
  },
  {
    sku: "DF-CABLE-310",
    productName: "Armored Copper Cable 4C x 16mm",
    category: "Electrical",
    description: "XLPE insulated armored power cable sold in 100m drums.",
    quantity: 42,
    reorderLevel: 12,
    unitPrice: 315.0,
    unit: "drum",
  },
  {
    sku: "DF-PANEL-402",
    productName: "Smart Distribution Board 12-Way",
    category: "Electrical",
    description: "IP65 weatherproof enclosure with surge protection module.",
    quantity: 8,
    reorderLevel: 18,
    unitPrice: 229.0,
    unit: "unit",
  },
  {
    sku: "DF-PIPE-511",
    productName: "HDPE Pressure Pipe 90mm",
    category: "Piping",
    description: "PE100 SDR11 high-density polyethylene pipe (6m length).",
    quantity: 190,
    reorderLevel: 40,
    unitPrice: 44.0,
    unit: "length",
  },
  {
    sku: "DF-SEAL-605",
    productName: "Mechanical Shaft Seal Kit",
    category: "Spare Parts",
    description: "Silicon carbide replacement seal kit for HydroMax series.",
    quantity: 14,
    reorderLevel: 20,
    unitPrice: 92.0,
    unit: "kit",
  },
  {
    sku: "DF-LED-701",
    productName: "High-Bay Industrial LED 200W",
    category: "Lighting",
    description: "28,000 lumen IP66 warehouse fixture, 5000K daylight.",
    quantity: 118,
    reorderLevel: 30,
    unitPrice: 124.0,
    unit: "unit",
  },
  {
    sku: "DF-COMP-803",
    productName: "Rotary Air Compressor 5HP",
    category: "Pumps & Motors",
    description: "Low-noise shop compressor with 200L receiver tank.",
    quantity: 9,
    reorderLevel: 10,
    unitPrice: 1420.0,
    unit: "unit",
  },
  {
    sku: "DF-GAUGE-902",
    productName: "Glycerin Pressure Gauge 0-16 Bar",
    category: "Valves & Fittings",
    description: "100mm dial stainless gauge with 1/2\" BSP bottom entry.",
    quantity: 155,
    reorderLevel: 35,
    unitPrice: 28.75,
    unit: "pcs",
  },
  {
    sku: "DF-SENSOR-950",
    productName: "Ultrasonic Tank Level Sensor",
    category: "Electrical",
    description: "4-20mA output non-contact sensor with 10m sensing range.",
    quantity: 27,
    reorderLevel: 12,
    unitPrice: 264.0,
    unit: "unit",
  },
];

interface SeedOrderSpec {
  orderNumber: string;
  userEmail: string;
  monthsAgo: number;
  dayOfMonth: number;
  status: OrderStatus;
  notes: string;
  lines: Array<{ sku: string; quantity: number }>;
}

const SEED_ORDERS: SeedOrderSpec[] = [
  {
    orderNumber: "ORD-SEED-0001",
    userEmail: "dealer@distriflow.io",
    monthsAgo: 5,
    dayOfMonth: 8,
    status: "delivered",
    notes: "Initial quarterly restock for Seattle warehouse",
    lines: [
      { sku: "DF-PUMP-101", quantity: 4 },
      { sku: "DF-VALVE-204", quantity: 20 },
    ],
  },
  {
    orderNumber: "ORD-SEED-0002",
    userEmail: "dealer2@distriflow.io",
    monthsAgo: 5,
    dayOfMonth: 19,
    status: "delivered",
    notes: "Phase 1 solar farm electrical build",
    lines: [
      { sku: "DF-CABLE-310", quantity: 6 },
      { sku: "DF-PANEL-402", quantity: 5 },
    ],
  },
  {
    orderNumber: "ORD-SEED-0003",
    userEmail: "dealer@distriflow.io",
    monthsAgo: 4,
    dayOfMonth: 12,
    status: "delivered",
    notes: "Warehouse lighting retrofit",
    lines: [
      { sku: "DF-LED-701", quantity: 18 },
      { sku: "DF-GAUGE-902", quantity: 16 },
    ],
  },
  {
    orderNumber: "ORD-SEED-0004",
    userEmail: "dealer2@distriflow.io",
    monthsAgo: 4,
    dayOfMonth: 22,
    status: "delivered",
    notes: "Municipal piping tender",
    lines: [
      { sku: "DF-PIPE-511", quantity: 45 },
      { sku: "DF-VALVE-204", quantity: 14 },
    ],
  },
  {
    orderNumber: "ORD-SEED-0005",
    userEmail: "distributor@distriflow.io",
    monthsAgo: 3,
    dayOfMonth: 6,
    status: "delivered",
    notes: "Regional hub buffer stock",
    lines: [
      { sku: "DF-COMP-803", quantity: 3 },
      { sku: "DF-PUMP-101", quantity: 6 },
    ],
  },
  {
    orderNumber: "ORD-SEED-0006",
    userEmail: "dealer@distriflow.io",
    monthsAgo: 3,
    dayOfMonth: 24,
    status: "delivered",
    notes: "Automation upgrade order",
    lines: [
      { sku: "DF-SENSOR-950", quantity: 8 },
      { sku: "DF-SEAL-605", quantity: 10 },
    ],
  },
  {
    orderNumber: "ORD-SEED-0007",
    userEmail: "dealer2@distriflow.io",
    monthsAgo: 2,
    dayOfMonth: 10,
    status: "delivered",
    notes: "Phoenix depot restock",
    lines: [
      { sku: "DF-LED-701", quantity: 24 },
      { sku: "DF-CABLE-310", quantity: 8 },
    ],
  },
  {
    orderNumber: "ORD-SEED-0008",
    userEmail: "dealer@distriflow.io",
    monthsAgo: 2,
    dayOfMonth: 18,
    status: "cancelled",
    notes: "Duplicate purchase order cancelled by dealer",
    lines: [{ sku: "DF-PANEL-402", quantity: 4 }],
  },
  {
    orderNumber: "ORD-SEED-0009",
    userEmail: "dealer2@distriflow.io",
    monthsAgo: 1,
    dayOfMonth: 7,
    status: "delivered",
    notes: "Urgent compressor replacement",
    lines: [
      { sku: "DF-COMP-803", quantity: 2 },
      { sku: "DF-SEAL-605", quantity: 12 },
    ],
  },
  {
    orderNumber: "ORD-SEED-0010",
    userEmail: "dealer@distriflow.io",
    monthsAgo: 1,
    dayOfMonth: 20,
    status: "shipped",
    notes: "Dispatched via FreightLine #FL-8821",
    lines: [
      { sku: "DF-PUMP-101", quantity: 5 },
      { sku: "DF-PIPE-511", quantity: 30 },
    ],
  },
  {
    orderNumber: "ORD-SEED-0011",
    userEmail: "dealer2@distriflow.io",
    monthsAgo: 0,
    dayOfMonth: 2,
    status: "approved",
    notes: "Scheduled for next-day pallet pickup",
    lines: [
      { sku: "DF-SENSOR-950", quantity: 6 },
      { sku: "DF-GAUGE-902", quantity: 22 },
    ],
  },
  {
    orderNumber: "ORD-SEED-0012",
    userEmail: "dealer@distriflow.io",
    monthsAgo: 0,
    dayOfMonth: 3,
    status: "pending",
    notes: "Awaiting distributor dispatch slot",
    lines: [
      { sku: "DF-LED-701", quantity: 12 },
      { sku: "DF-PANEL-402", quantity: 4 },
    ],
  },
];

function computeOrderDate(monthsAgo: number, dayOfMonth: number): Date {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1, 10, 30, 0);
  const maxDay = Math.min(dayOfMonth, now.getMonth() === d.getMonth() && now.getFullYear() === d.getFullYear() ? Math.max(1, now.getDate()) : 26);
  d.setDate(maxDay);
  return d;
}

async function seed(): Promise<void> {
  await connectDB();
  await sequelize.sync();

  const usersByEmail = new Map<string, User>();
  for (const data of SEED_USERS) {
    const passwordHash = await bcrypt.hash(data.password, 12);
    const [user] = await User.findOrCreate({
      where: { email: data.email },
      defaults: {
        name: data.name,
        email: data.email,
        passwordHash,
        role: data.role,
        status: data.status,
        companyName: data.companyName,
        phone: data.phone,
        region: data.region,
      },
    });
    usersByEmail.set(data.email, user);
  }
  logger.info({ count: usersByEmail.size }, "Users seeded (idempotent)");

  const productsBySku = new Map<string, Inventory>();
  for (const item of SEED_INVENTORY) {
    const [product] = await Inventory.findOrCreate({
      where: { sku: item.sku },
      defaults: item,
    });
    productsBySku.set(item.sku, product);
  }
  logger.info({ count: productsBySku.size }, "Inventory SKUs seeded (idempotent)");

  let ordersCreated = 0;
  for (const spec of SEED_ORDERS) {
    const existing = await Order.findOne({ where: { orderNumber: spec.orderNumber } });
    if (existing) continue;

    const user = usersByEmail.get(spec.userEmail);
    if (!user) continue;

    const createdAt = computeOrderDate(spec.monthsAgo, spec.dayOfMonth);

    let totalAmount = 0;
    const itemRows = spec.lines.map((line) => {
      const product = productsBySku.get(line.sku)!;
      const unitPrice = Number(product.unitPrice);
      const lineTotal = Number((unitPrice * line.quantity).toFixed(2));
      totalAmount += lineTotal;
      return {
        inventoryId: product.id,
        sku: product.sku,
        productName: product.productName,
        quantity: line.quantity,
        unitPrice,
        lineTotal,
      };
    });

    await sequelize.transaction(async (transaction) => {
      const order = await Order.create(
        {
          orderNumber: spec.orderNumber,
          userId: user.id,
          status: spec.status,
          totalAmount: Number(totalAmount.toFixed(2)),
          notes: spec.notes,
          shippedAt: spec.status === "shipped" || spec.status === "delivered" ? createdAt : null,
          deliveredAt: spec.status === "delivered" ? createdAt : null,
          createdAt,
          updatedAt: createdAt,
        },
        { transaction }
      );

      await OrderItem.bulkCreate(
        itemRows.map((row) => ({ ...row, orderId: order.id })),
        { transaction }
      );
    });
    ordersCreated += 1;
  }

  logger.info({ ordersCreated, totalSeedOrders: SEED_ORDERS.length }, "Orders seeded (idempotent)");
  await sequelize.close();
}

seed()
  .then(() => {
    logger.info("Seed completed successfully");
    process.exit(0);
  })
  .catch((err) => {
    logger.fatal({ err }, "Seed failed");
    process.exit(1);
  });

