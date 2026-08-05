import { pgTable, serial, text, integer, doublePrecision, boolean, timestamp, date } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// 1. Users table (linked to Firebase Auth UID)
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  uid: text("uid").notNull().unique(), // Firebase Auth UID
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull().default("Operator"), // Admin, Manager, Production Manager, Store Keeper, Sales, Quality Control, Supervisor, Operator
  status: text("status").notNull().default("Active"), // Active, Suspended
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 2. Employees table
export const employees = pgTable("employees", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  department: text("department").notNull(), // Production, Quality, Logistics, Sales, HR, Admin
  designation: text("designation").notNull(),
  salary: doublePrecision("salary").notNull().default(0.0),
  role: text("role").notNull().default("Employee"),
  shift: text("shift").notNull().default("Day"), // Day, Night, Evening
  status: text("status").notNull().default("Active"), // Active, Terminated, On Leave
  joiningDate: text("joining_date").notNull(),
  address: text("address"),
});

// 3. Attendance table
export const attendance = pgTable("attendance", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").references(() => employees.id, { onDelete: "cascade" }).notNull(),
  date: text("date").notNull(),
  checkIn: text("check_in").notNull(),
  checkOut: text("check_out"),
  totalHours: doublePrecision("total_hours").default(0.0),
  status: text("status").notNull().default("Present"), // Present, Absent, Late, Half Day
});

// 4. Suppliers table
export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  contactPerson: text("contact_person"),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  rating: doublePrecision("rating").default(5.0).notNull(),
  outstanding: doublePrecision("outstanding").default(0.0).notNull(),
});

// 5. Warehouses table
export const warehouses = pgTable("warehouses", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  location: text("location").notNull(),
  capacity: doublePrecision("capacity").notNull(), // in metric tons or cubic meters
});

// 6. Raw Materials table
export const rawMaterials = pgTable("raw_materials", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  code: text("code").notNull().unique(),
  unit: text("unit").notNull(), // kg, Liters, Units, Bags
  minStock: doublePrecision("min_stock").notNull().default(0.0),
  currentStock: doublePrecision("current_stock").notNull().default(0.0),
  pricePerUnit: doublePrecision("price_per_unit").notNull().default(0.0),
  openingStock: doublePrecision("opening_stock").notNull().default(0.0),
  reorderLevel: doublePrecision("reorder_level").notNull().default(0.0),
});

// 7. Inventory / Batches table (Raw materials in warehouses)
export const inventory = pgTable("inventory", {
  id: serial("id").primaryKey(),
  rawMaterialId: integer("raw_material_id").references(() => rawMaterials.id, { onDelete: "cascade" }).notNull(),
  warehouseId: integer("warehouse_id").references(() => warehouses.id, { onDelete: "cascade" }).notNull(),
  batchNumber: text("batch_number").notNull(),
  lotNumber: text("lot_number").notNull(),
  expiryDate: text("expiry_date").notNull(),
  quantity: doublePrecision("quantity").notNull().default(0.0),
  costPrice: doublePrecision("cost_price").notNull().default(0.0),
  writeOffReason: text("write_off_reason"), // If damaged, write off reason
  openingStock: doublePrecision("opening_stock").notNull().default(0.0),
  minStock: doublePrecision("min_stock").notNull().default(0.0),
  reorderLevel: doublePrecision("reorder_level").notNull().default(0.0),
  unit: text("unit").notNull().default("units"),
});

// 8. Stock Movements table
export const stockMovements = pgTable("stock_movements", {
  id: serial("id").primaryKey(),
  rawMaterialId: integer("raw_material_id").references(() => rawMaterials.id, { onDelete: "cascade" }).notNull(),
  type: text("type").notNull(), // IN, OUT, TRANSFER, ADJUSTMENT, WRITE_OFF
  quantity: doublePrecision("quantity").notNull(),
  fromWarehouseId: integer("from_warehouse_id").references(() => warehouses.id, { onDelete: "set null" }),
  toWarehouseId: integer("to_warehouse_id").references(() => warehouses.id, { onDelete: "set null" }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 9. Finished Products table
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  sku: text("sku").notNull().unique(),
  barcode: text("barcode").notNull().unique(),
  sellingPrice: doublePrecision("selling_price").notNull().default(0.0),
  gstPercent: doublePrecision("gst_percent").notNull().default(18.0),
  description: text("description"),
  currentStock: doublePrecision("current_stock").notNull().default(0.0),
  openingStock: doublePrecision("opening_stock").notNull().default(0.0),
  minStock: doublePrecision("min_stock").notNull().default(0.0),
  reorderLevel: doublePrecision("reorder_level").notNull().default(0.0),
  unit: text("unit").notNull().default("units"),
});

// 10. Recipe Bill of Materials (BOM)
export const recipeBom = pgTable("recipe_bom", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => products.id, { onDelete: "cascade" }).notNull(),
  rawMaterialId: integer("raw_material_id").references(() => rawMaterials.id, { onDelete: "cascade" }).notNull(),
  quantityRequired: doublePrecision("quantity_required").notNull(), // Quantity of raw material needed for 1 unit of product
});

// 11. Customers table
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  creditLimit: doublePrecision("credit_limit").notNull().default(100000.0),
  outstanding: doublePrecision("outstanding").notNull().default(0.0),
  gst: text("gst"),
});

// 12. Sales Orders table
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id, { onDelete: "cascade" }).notNull(),
  orderNumber: text("order_number").notNull().unique(),
  status: text("status").notNull().default("Pending"), // Pending, Processing, Dispatched, Delivered, Cancelled
  totalAmount: doublePrecision("total_amount").notNull().default(0.0),
  orderDate: text("order_date").notNull(),
  deliveryDate: text("delivery_date"),
});

// 13. Invoices table
export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "cascade" }).notNull(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  totalAmount: doublePrecision("total_amount").notNull(),
  gstAmount: doublePrecision("gst_amount").notNull(),
  dueAmount: doublePrecision("due_amount").notNull(),
  status: text("status").notNull().default("Unpaid"), // Unpaid, Paid, Overdue
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 14. Payments table
export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id").references(() => invoices.id, { onDelete: "cascade" }),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "cascade" }),
  amount: doublePrecision("amount").notNull(),
  paymentMethod: text("payment_method").notNull(), // Cash, Bank Transfer, UPI, Credit Card
  paymentDate: text("payment_date").notNull(),
  type: text("type").notNull(), // Receipt (from customer), Disbursement (to supplier)
});

// 14b. Purchase Orders table (Supplier Raw Materials)
export const purchaseOrders = pgTable("purchase_orders", {
  id: serial("id").primaryKey(),
  supplierId: integer("supplier_id").references(() => suppliers.id, { onDelete: "cascade" }).notNull(),
  rawMaterialId: integer("raw_material_id").references(() => rawMaterials.id, { onDelete: "cascade" }).notNull(),
  poNumber: text("po_number").notNull().unique(),
  quantity: doublePrecision("quantity").notNull(),
  unitPrice: doublePrecision("unit_price").notNull(),
  totalAmount: doublePrecision("total_amount").notNull(),
  status: text("status").notNull().default("Pending"), // Pending, Approved, Received, Cancelled
  orderDate: text("order_date").notNull(),
  deliveryDate: text("delivery_date"),
});

// 15. Machines table
export const machines = pgTable("machines", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  code: text("code").notNull().unique(),
  status: text("status").notNull().default("Operational"), // Operational, Maintenance, Downtime
});

// 16. Production Plans table
export const productionPlans = pgTable("production_plans", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => products.id, { onDelete: "cascade" }).notNull(),
  planNumber: text("plan_number").notNull().unique(),
  quantityPlanned: doublePrecision("quantity_planned").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  status: text("status").notNull().default("Pending"), // Pending, Running, Completed, Cancelled
});

// 17. Production Batches table
export const productionBatches = pgTable("production_batches", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id").references(() => productionPlans.id, { onDelete: "cascade" }).notNull(),
  batchCode: text("batch_code").notNull().unique(),
  machineId: integer("machine_id").references(() => machines.id, { onDelete: "cascade" }).notNull(),
  operatorId: integer("operator_id").references(() => employees.id, { onDelete: "cascade" }).notNull(),
  quantityPlanned: doublePrecision("quantity_planned").notNull(),
  quantityProduced: doublePrecision("quantity_produced").default(0.0).notNull(),
  yieldPercent: doublePrecision("yield_percent").default(0.0).notNull(),
  rejectPercent: doublePrecision("reject_percent").default(0.0).notNull(),
  qcStatus: text("qc_status").notNull().default("Pending"), // Pending, Passed, Failed
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 18. Notifications table
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: text("type").notNull().default("Info"), // Info, Warning, Alert
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations declarations
export const usersRelations = relations(users, ({}) => ({}));

export const employeesRelations = relations(employees, ({ many }) => ({
  attendance: many(attendance),
  productionBatches: many(productionBatches),
}));

export const attendanceRelations = relations(attendance, ({ one }) => ({
  employee: one(employees, { fields: [attendance.employeeId], references: [employees.id] }),
}));

export const suppliersRelations = relations(suppliers, ({ many }) => ({
  purchaseOrders: many(purchaseOrders),
}));

export const warehousesRelations = relations(warehouses, ({ many }) => ({
  inventory: many(inventory),
}));

export const rawMaterialsRelations = relations(rawMaterials, ({ many }) => ({
  inventory: many(inventory),
  recipeBoms: many(recipeBom),
  purchaseOrders: many(purchaseOrders),
}));

export const purchaseOrdersRelations = relations(purchaseOrders, ({ one }) => ({
  supplier: one(suppliers, { fields: [purchaseOrders.supplierId], references: [suppliers.id] }),
  rawMaterial: one(rawMaterials, { fields: [purchaseOrders.rawMaterialId], references: [rawMaterials.id] }),
}));

export const inventoryRelations = relations(inventory, ({ one }) => ({
  rawMaterial: one(rawMaterials, { fields: [inventory.rawMaterialId], references: [rawMaterials.id] }),
  warehouse: one(warehouses, { fields: [inventory.warehouseId], references: [warehouses.id] }),
}));

export const productsRelations = relations(products, ({ many }) => ({
  recipeBoms: many(recipeBom),
  productionPlans: many(productionPlans),
}));

export const recipeBomRelations = relations(recipeBom, ({ one }) => ({
  product: one(products, { fields: [recipeBom.productId], references: [products.id] }),
  rawMaterial: one(rawMaterials, { fields: [recipeBom.rawMaterialId], references: [rawMaterials.id] }),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
  invoices: many(invoices),
  payments: many(payments),
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  order: one(orders, { fields: [invoices.orderId], references: [orders.id] }),
  payments: many(payments),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  invoice: one(invoices, { fields: [payments.invoiceId], references: [invoices.id] }),
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
}));

export const machinesRelations = relations(machines, ({ many }) => ({
  productionBatches: many(productionBatches),
}));

export const productionPlansRelations = relations(productionPlans, ({ one, many }) => ({
  product: one(products, { fields: [productionPlans.productId], references: [products.id] }),
  batches: many(productionBatches),
}));

export const productionBatchesRelations = relations(productionBatches, ({ one }) => ({
  plan: one(productionPlans, { fields: [productionBatches.planId], references: [productionPlans.id] }),
  machine: one(machines, { fields: [productionBatches.machineId], references: [machines.id] }),
  operator: one(employees, { fields: [productionBatches.operatorId], references: [employees.id] }),
}));
