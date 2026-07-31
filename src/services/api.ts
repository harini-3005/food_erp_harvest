import axios from "axios";
import { 
  Employee, Attendance, Supplier, Warehouse, RawMaterial, InventoryItem, 
  Product, RecipeBOM, Customer, Order, Invoice, Payment, Machine, 
  ProductionPlan, ProductionBatch, Notification, PurchaseOrder 
} from "../types.ts";

const API_BASE_URL = "/api";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor to add Firebase Token to headers (if authenticated)
apiClient.interceptors.request.use(async (config) => {
  const token = sessionStorage.getItem("firebase_id_token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Helper for error handling
const handleApiError = (error: any, fallbackData: any) => {
  console.warn("API request failed, returning fallback data.", error);
  return fallbackData;
};

export const api = {
  // 1. Dashboard Stats
  getDashboardStats: async () => {
    try {
      const response = await apiClient.get("/dashboard");
      return response.data;
    } catch (e) {
      return handleApiError(e, {
        totalProductionToday: 2450,
        totalSalesToday: 13750,
        totalInventoryValue: 24560,
        pendingOrdersCount: 2,
        machines: [
          { id: 1, name: "Industrial Batch Mixer 1000", code: "MCH-MIX-01", status: "Operational" },
          { id: 2, name: "Pasteurizer Unit 03", code: "MCH-PST-03", status: "Operational" },
          { id: 3, name: "Automated Packer & Sealer", code: "MCH-PKG-02", status: "Operational" },
          { id: 4, name: "High-Temp Convection Oven 05", code: "MCH-OVN-05", status: "Maintenance" }
        ],
        lowStock: [
          { id: 1, name: "Organic Wheat Flour", code: "RM-WFL-001", unit: "kg", minStock: 1000, currentStock: 850, pricePerUnit: 1.2 }
        ],
        notifications: [
          { id: 1, title: "Raw Material Alert", message: "Organic Wheat Flour stock is approaching minimum stock level.", type: "Warning", read: false, createdAt: new Date().toISOString() },
          { id: 2, title: "Production Complete", message: "Batch BCH-CC-098 for Premium Chocolate Cookies has successfully passed Quality Check.", type: "Info", read: false, createdAt: new Date().toISOString() }
        ],
        productionTrend: [
          { date: "Mon", quantity: 1800 },
          { date: "Tue", quantity: 2400 },
          { date: "Wed", quantity: 2100 },
          { date: "Thu", quantity: 2700 },
          { date: "Fri", quantity: 2500 },
          { date: "Sat", quantity: 3000 },
          { date: "Sun", quantity: 2450 }
        ],
        salesTrend: [
          { name: "Week 1", sales: 8500 },
          { name: "Week 2", sales: 12000 },
          { name: "Week 3", sales: 9800 },
          { name: "Week 4", sales: 13750 }
        ]
      });
    }
  },

  // 2. Employees Module
  getEmployees: async (): Promise<Employee[]> => {
    try {
      const response = await apiClient.get("/employees");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, name: "David Miller", email: "david.miller@harvest.com", phone: "9876543210", department: "Production", designation: "Production Manager", salary: 8500, role: "Production Manager", shift: "Day", status: "Active", joiningDate: "2025-01-15", address: "123 Factory Lane" },
        { id: 2, name: "Sarah Connor", email: "sarah.connor@harvest.com", phone: "9876543211", department: "Quality", designation: "Quality Analyst", salary: 6200, role: "Quality Control", shift: "Day", status: "Active", joiningDate: "2025-03-10", address: "45 Quality Road" }
      ]);
    }
  },
  createEmployee: async (data: Partial<Employee>): Promise<Employee> => {
    const response = await apiClient.post("/employees", data);
    return response.data;
  },
  updateEmployee: async (id: number, data: Partial<Employee>): Promise<Employee> => {
    const response = await apiClient.put(`/employees/${id}`, data);
    return response.data;
  },
  deleteEmployee: async (id: number): Promise<void> => {
    await apiClient.delete(`/employees/${id}`);
  },

  // Attendance
  getAttendance: async (): Promise<Attendance[]> => {
    try {
      const response = await apiClient.get("/attendance");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, employeeId: 1, date: "2026-07-16", checkIn: "09:00 AM", checkOut: "05:00 PM", status: "Present", totalHours: 8.0 }
      ]);
    }
  },
  recordAttendance: async (data: Partial<Attendance>): Promise<Attendance> => {
    const response = await apiClient.post("/attendance", data);
    return response.data;
  },
  clockIn: async (employeeId: number): Promise<Attendance> => {
    const response = await apiClient.post("/attendance/clock-in", { employeeId });
    return response.data;
  },
  clockOut: async (employeeId: number): Promise<Attendance> => {
    const response = await apiClient.post("/attendance/clock-out", { employeeId });
    return response.data;
  },
  deleteAttendance: async (id: number): Promise<void> => {
    await apiClient.delete(`/attendance/${id}`);
  },

  // 3. Suppliers Module
  getSuppliers: async (): Promise<Supplier[]> => {
    try {
      const response = await apiClient.get("/suppliers");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, name: "Golden Grains Flour Co", contactPerson: "George Geller", email: "sales@goldengrains.com", phone: "1234567890", address: "1 Flour Mills, Chicago", rating: 4.8, outstanding: 15000.00 }
      ]);
    }
  },
  createSupplier: async (data: Partial<Supplier>): Promise<Supplier> => {
    const response = await apiClient.post("/suppliers", data);
    return response.data;
  },
  updateSupplier: async (id: number, data: Partial<Supplier>): Promise<Supplier> => {
    const response = await apiClient.put(`/suppliers/${id}`, data);
    return response.data;
  },
  deleteSupplier: async (id: number): Promise<void> => {
    await apiClient.delete(`/suppliers/${id}`);
  },

  // 4. Warehouse Module
  getWarehouses: async (): Promise<Warehouse[]> => {
    try {
      const response = await apiClient.get("/warehouses");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, name: "Raw Material Store A", location: "Sector 4, Building 1", capacity: 500.0 },
        { id: 2, name: "Cold Storage B", location: "Sector 4, Annex 2", capacity: 200.0 },
        { id: 3, name: "Finished Goods Warehouse C", location: "Sector 5, Building 2", capacity: 600.0 }
      ]);
    }
  },
  createWarehouse: async (data: Partial<Warehouse>): Promise<Warehouse> => {
    const response = await apiClient.post("/warehouses", data);
    return response.data;
  },
  updateWarehouse: async (id: number, data: Partial<Warehouse>): Promise<Warehouse> => {
    const response = await apiClient.put(`/warehouses/${id}`, data);
    return response.data;
  },
  deleteWarehouse: async (id: number): Promise<void> => {
    await apiClient.delete(`/warehouses/${id}`);
  },

  // 5. Raw Materials Module
  getRawMaterials: async (): Promise<RawMaterial[]> => {
    try {
      const response = await apiClient.get("/raw-materials");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, name: "Organic Wheat Flour", code: "RM-WFL-001", unit: "kg", minStock: 1000, currentStock: 3500, pricePerUnit: 1.20 },
        { id: 2, name: "Refined White Sugar", code: "RM-SUG-002", unit: "kg", minStock: 500, currentStock: 1800, pricePerUnit: 0.85 },
        { id: 3, name: "Pasteurized Whole Milk", code: "RM-MLK-003", unit: "Liters", minStock: 300, currentStock: 1200, pricePerUnit: 1.50 }
      ]);
    }
  },
  createRawMaterial: async (data: Partial<RawMaterial>): Promise<RawMaterial> => {
    const response = await apiClient.post("/raw-materials", data);
    return response.data;
  },
  updateRawMaterial: async (id: number, data: Partial<RawMaterial>): Promise<RawMaterial> => {
    const response = await apiClient.put(`/raw-materials/${id}`, data);
    return response.data;
  },
  deleteRawMaterial: async (id: number): Promise<void> => {
    await apiClient.delete(`/raw-materials/${id}`);
  },

  // 6. Inventory Module
  getInventory: async (): Promise<InventoryItem[]> => {
    try {
      const response = await apiClient.get("/inventory");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, rawMaterialId: 1, warehouseId: 1, batchNumber: "BAT-WFL-01", lotNumber: "LOT-009A", expiryDate: "2027-06-30", quantity: 2000, costPrice: 1.15 }
      ]);
    }
  },
  addInventory: async (data: Partial<InventoryItem>): Promise<InventoryItem> => {
    const response = await apiClient.post("/inventory", data);
    return response.data;
  },
  transferInventory: async (data: { inventoryId: number, toWarehouseId: number, quantity: number }): Promise<any> => {
    const response = await apiClient.post("/inventory/transfer", data);
    return response.data;
  },
  adjustInventory: async (data: { inventoryId: number, newQuantity: number, reason: string }): Promise<InventoryItem> => {
    const response = await apiClient.post("/inventory/adjust", data);
    return response.data;
  },

  // 7. Products Module
  getProducts: async (): Promise<Product[]> => {
    try {
      const response = await apiClient.get("/products");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, name: "Premium Chocolate Cookies", sku: "FP-CC-101", barcode: "890123456001", sellingPrice: 5.50, gstPercent: 18.0, description: "Rich chocolate chip cookies", currentStock: 1200.0 },
        { id: 2, name: "Fresh Pasteurized Whole Milk 1L", sku: "FP-WM-202", barcode: "890123456002", sellingPrice: 3.20, gstPercent: 5.0, description: "100% farm-fresh pasteurized organic milk.", currentStock: 850.0 }
      ]);
    }
  },
  createProduct: async (data: Partial<Product>): Promise<Product> => {
    const response = await apiClient.post("/products", data);
    return response.data;
  },
  updateProduct: async (id: number, data: Partial<Product>): Promise<Product> => {
    const response = await apiClient.put(`/products/${id}`, data);
    return response.data;
  },
  deleteProduct: async (id: number): Promise<void> => {
    await apiClient.delete(`/products/${id}`);
  },

  // Recipe BOM
  getRecipeBOM: async (): Promise<RecipeBOM[]> => {
    try {
      const response = await apiClient.get("/recipe-bom");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, productId: 1, rawMaterialId: 1, quantityRequired: 0.4 },
        { id: 2, productId: 1, rawMaterialId: 2, quantityRequired: 0.2 }
      ]);
    }
  },
  createRecipeBOM: async (data: Partial<RecipeBOM>): Promise<RecipeBOM> => {
    const response = await apiClient.post("/recipe-bom", data);
    return response.data;
  },
  deleteRecipeBOM: async (id: number): Promise<void> => {
    await apiClient.delete(`/recipe-bom/${id}`);
  },

  // 8. Customers Module
  getCustomers: async (): Promise<Customer[]> => {
    try {
      const response = await apiClient.get("/customers");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, name: "HyperMarket Superstores", email: "purchasing@hypermarket.com", phone: "5551234567", address: "45 Retail Plaza, New York", creditLimit: 250000.0, outstanding: 45000.0, gst: "27AAAAA1111A1Z1" }
      ]);
    }
  },
  createCustomer: async (data: Partial<Customer>): Promise<Customer> => {
    const response = await apiClient.post("/customers", data);
    return response.data;
  },
  updateCustomer: async (id: number, data: Partial<Customer>): Promise<Customer> => {
    const response = await apiClient.put(`/customers/${id}`, data);
    return response.data;
  },
  deleteCustomer: async (id: number): Promise<void> => {
    await apiClient.delete(`/customers/${id}`);
  },

  // 9. Orders & Sales
  getOrders: async (): Promise<Order[]> => {
    try {
      const response = await apiClient.get("/orders");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, customerId: 1, orderNumber: "SO-2026-001", status: "Delivered", totalAmount: 13750.0, orderDate: "2026-07-10", deliveryDate: "2026-07-12" }
      ]);
    }
  },
  createOrder: async (data: any): Promise<Order> => {
    const response = await apiClient.post("/orders", data);
    return response.data;
  },
  updateOrder: async (id: number, data: Partial<Order>): Promise<Order> => {
    const response = await apiClient.put(`/orders/${id}`, data);
    return response.data;
  },

  // Invoices
  getInvoices: async (): Promise<Invoice[]> => {
    try {
      const response = await apiClient.get("/invoices");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, orderId: 1, invoiceNumber: "INV-2026-001", totalAmount: 13750.0, gstAmount: 2097.4, dueAmount: 0.0, status: "Paid", createdAt: "2026-07-10" }
      ]);
    }
  },
  updateInvoice: async (id: number, data: Partial<Invoice>): Promise<Invoice> => {
    const response = await apiClient.put(`/invoices/${id}`, data);
    return response.data;
  },

  // Payments
  getPayments: async (): Promise<Payment[]> => {
    try {
      const response = await apiClient.get("/payments");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, invoiceId: 1, orderId: 1, amount: 13750.0, paymentMethod: "Bank Transfer", paymentDate: "2026-07-13", type: "Receipt" }
      ]);
    }
  },
  createPayment: async (data: Partial<Payment>): Promise<Payment> => {
    const response = await apiClient.post("/payments", data);
    return response.data;
  },

  // 10. Production Planning & Batches
  getProductionPlans: async (): Promise<ProductionPlan[]> => {
    try {
      const response = await apiClient.get("/production-plans");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, productId: 1, planNumber: "PLN-2026-001", quantityPlanned: 5000.0, startDate: "2026-07-16", endDate: "2026-07-18", status: "Running" }
      ]);
    }
  },
  createProductionPlan: async (data: Partial<ProductionPlan>): Promise<ProductionPlan> => {
    const response = await apiClient.post("/production-plans", data);
    return response.data;
  },
  updateProductionPlan: async (id: number, data: Partial<ProductionPlan>): Promise<ProductionPlan> => {
    const response = await apiClient.put(`/production-plans/${id}`, data);
    return response.data;
  },

  getProductionBatches: async (): Promise<ProductionBatch[]> => {
    try {
      const response = await apiClient.get("/production-batches");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, planId: 1, batchCode: "BCH-CC-098", machineId: 1, operatorId: 1, quantityPlanned: 2500.0, quantityProduced: 2450.0, yieldPercent: 98.0, rejectPercent: 2.0, qcStatus: "Passed", notes: "Batch processed smoothly", createdAt: "2026-07-17" }
      ]);
    }
  },
  createProductionBatch: async (data: any): Promise<ProductionBatch> => {
    const response = await apiClient.post("/production-batches", data);
    return response.data;
  },
  updateProductionBatch: async (id: number, data: Partial<ProductionBatch>): Promise<ProductionBatch> => {
    const response = await apiClient.put(`/production-batches/${id}`, data);
    return response.data;
  },

  // Machines
  getMachines: async (): Promise<Machine[]> => {
    try {
      const response = await apiClient.get("/machines");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, name: "Industrial Batch Mixer 1000", code: "MCH-MIX-01", status: "Operational" }
      ]);
    }
  },
  createMachine: async (data: Partial<Machine>): Promise<Machine> => {
    const response = await apiClient.post("/machines", data);
    return response.data;
  },
  updateMachine: async (id: number, data: Partial<Machine>): Promise<Machine> => {
    const response = await apiClient.put(`/machines/${id}`, data);
    return response.data;
  },

  // 11. Notifications
  getNotifications: async (): Promise<Notification[]> => {
    try {
      const response = await apiClient.get("/notifications");
      return response.data;
    } catch (e) {
      return handleApiError(e, [
        { id: 1, title: "Raw Material Alert", message: "Organic Wheat Flour stock (3500.0 kg) is approaching minimum stock level.", type: "Warning", read: false, createdAt: new Date().toISOString() }
      ]);
    }
  },
  markNotificationAsRead: async (id: number): Promise<Notification> => {
    const response = await apiClient.put(`/notifications/${id}/read`);
    return response.data;
  },

  // 12. Purchase Orders
  getPurchaseOrders: async (): Promise<PurchaseOrder[]> => {
    try {
      const response = await apiClient.get("/purchase-orders");
      return response.data;
    } catch (e) {
      return handleApiError(e, []);
    }
  },
  createPurchaseOrder: async (data: Partial<PurchaseOrder>): Promise<PurchaseOrder> => {
    const response = await apiClient.post("/purchase-orders", data);
    return response.data;
  },
  updatePurchaseOrder: async (id: number, data: Partial<PurchaseOrder>): Promise<PurchaseOrder> => {
    const response = await apiClient.put(`/purchase-orders/${id}`, data);
    return response.data;
  },
  deletePurchaseOrder: async (id: number): Promise<void> => {
    await apiClient.delete(`/purchase-orders/${id}`);
  },

  // Additional Deletes
  deleteInventory: async (id: number): Promise<void> => {
    await apiClient.delete(`/inventory/${id}`);
  },
  deleteInvoice: async (id: number): Promise<void> => {
    await apiClient.delete(`/invoices/${id}`);
  },
  deletePayment: async (id: number): Promise<void> => {
    await apiClient.delete(`/payments/${id}`);
  },
  deleteMachine: async (id: number): Promise<void> => {
    await apiClient.delete(`/machines/${id}`);
  },
  deleteOrder: async (id: number): Promise<void> => {
    await apiClient.delete(`/orders/${id}`);
  },
  deleteProductionPlan: async (id: number): Promise<void> => {
    await apiClient.delete(`/production-plans/${id}`);
  },
  deleteProductionBatch: async (id: number): Promise<void> => {
    await apiClient.delete(`/production-batches/${id}`);
  }
};
