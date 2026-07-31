export interface User {
  id: number;
  uid: string;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
}

export interface Employee {
  id: number;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  salary: number;
  role: string;
  shift: string;
  status: string;
  joiningDate: string;
  address: string;
}

export interface Attendance {
  id: number;
  employeeId: number;
  date: string;
  checkIn: string;
  checkOut?: string | null;
  totalHours?: number | null;
  status: string;
}

export interface Supplier {
  id: number;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  rating: number;
  outstanding: number;
}

export interface Warehouse {
  id: number;
  name: string;
  location: string;
  capacity: number;
  usedCapacity?: number;
  availableCapacity?: number;
  occupancyPercent?: number;
}

export interface RawMaterial {
  id: number;
  name: string;
  code: string;
  unit: string;
  minStock: number;
  currentStock: number;
  pricePerUnit: number;
  openingStock: number;
  reorderLevel: number;
}

export interface InventoryItem {
  id: number;
  rawMaterialId: number;
  warehouseId: number;
  batchNumber: string;
  lotNumber: string;
  expiryDate: string;
  quantity: number;
  costPrice: number;
  writeOffReason?: string | null;
  openingStock: number;
  minStock: number;
  reorderLevel: number;
  unit: string;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  barcode: string;
  sellingPrice: number;
  gstPercent: number;
  description?: string | null;
  currentStock: number;
  openingStock: number;
  minStock: number;
  reorderLevel: number;
  unit: string;
}

export interface RecipeBOM {
  id: number;
  productId: number;
  rawMaterialId: number;
  quantityRequired: number;
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  creditLimit: number;
  outstanding: number;
  gst?: string | null;
}

export interface Order {
  id: number;
  customerId: number;
  orderNumber: string;
  status: string;
  totalAmount: number;
  orderDate: string;
  deliveryDate?: string | null;
}

export interface Invoice {
  id: number;
  orderId: number;
  invoiceNumber: string;
  totalAmount: number;
  gstAmount: number;
  dueAmount: number;
  status: string;
  createdAt: string;
}

export interface Payment {
  id: number;
  invoiceId?: number | null;
  orderId?: number | null;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  type: string;
}

export interface Machine {
  id: number;
  name: string;
  code: string;
  status: string;
}

export interface ProductionPlan {
  id: number;
  productId: number;
  planNumber: string;
  quantityPlanned: number;
  startDate: string;
  endDate: string;
  status: string;
}

export interface ProductionBatch {
  id: number;
  planId: number;
  batchCode: string;
  machineId: number;
  operatorId: number;
  quantityPlanned: number;
  quantityProduced: number;
  yieldPercent: number;
  rejectPercent: number;
  qcStatus: string;
  notes?: string | null;
  createdAt: string;
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
}

export interface PurchaseOrder {
  id: number;
  supplierId: number;
  rawMaterialId: number;
  poNumber: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  status: string; // Pending, Approved, Received, Cancelled
  orderDate: string;
  deliveryDate?: string | null;
}
