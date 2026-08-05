import * as dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import { db } from "./src/db/index.ts";
import * as schema from "./src/db/schema.ts";
import { requireAuth, AuthRequest } from "./src/middleware/auth.ts";
import { eq, and, sql, desc, lte } from "drizzle-orm";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(express.json());

  // Auto-seed initial sample data into database if empty
  async function seedInitialDataIfNeeded() {
    try {
      const existingWarehouses = await db.select().from(schema.warehouses);
      if (existingWarehouses.length === 0) {
        console.log("[DB SEED] Seeding initial database tables...");
        await db.insert(schema.warehouses).values([
          { name: "Raw Material Store A", location: "Sector 4, Building 1", capacity: 500.0 },
          { name: "Cold Storage B", location: "Sector 4, Annex 2", capacity: 200.0 },
          { name: "Finished Goods Warehouse C", location: "Sector 5, Building 2", capacity: 600.0 }
        ]);

        await db.insert(schema.rawMaterials).values([
          { name: "Organic Wheat Flour", code: "RM-WFL-001", unit: "kg", minStock: 1000, currentStock: 3500, pricePerUnit: 1.20, openingStock: 1000, reorderLevel: 1200 },
          { name: "Refined White Sugar", code: "RM-SUG-002", unit: "kg", minStock: 500, currentStock: 1800, pricePerUnit: 0.85, openingStock: 500, reorderLevel: 600 },
          { name: "Pasteurized Whole Milk", code: "RM-MLK-003", unit: "Liters", minStock: 300, currentStock: 1200, pricePerUnit: 1.50, openingStock: 300, reorderLevel: 400 }
        ]);

        await db.insert(schema.products).values([
          { name: "Premium Chocolate Cookies", sku: "FP-CC-101", barcode: "890123456001", sellingPrice: 5.50, gstPercent: 18.0, description: "Rich chocolate chip cookies", currentStock: 1200.0, openingStock: 1000.0, minStock: 200.0, reorderLevel: 300.0, unit: "packs" },
          { name: "Fresh Pasteurized Whole Milk 1L", sku: "FP-WM-202", barcode: "890123456002", sellingPrice: 3.20, gstPercent: 5.0, description: "100% farm-fresh pasteurized organic milk.", currentStock: 850.0, openingStock: 500.0, minStock: 100.0, reorderLevel: 200.0, unit: "bottles" }
        ]);

        await db.insert(schema.employees).values([
          { name: "David Miller", email: "david.miller@harvest.com", phone: "9876543210", department: "Production", designation: "Production Manager", salary: 8500, role: "Production Manager", shift: "Day", status: "Active", joiningDate: "2025-01-15", address: "123 Factory Lane" },
          { name: "Sarah Connor", email: "sarah.connor@harvest.com", phone: "9876543211", department: "Quality", designation: "Quality Analyst", salary: 6200, role: "Quality Control", shift: "Day", status: "Active", joiningDate: "2025-03-10", address: "45 Quality Road" }
        ]);

        await db.insert(schema.suppliers).values([
          { name: "Golden Grains Flour Co", contactPerson: "George Geller", email: "sales@goldengrains.com", phone: "1234567890", address: "1 Flour Mills, Chicago", rating: 4.8, outstanding: 15000.00 }
        ]);

        await db.insert(schema.customers).values([
          { name: "HyperMarket Superstores", email: "purchasing@hypermarket.com", phone: "5551234567", address: "45 Retail Plaza, New York", creditLimit: 250000.0, outstanding: 45000.0, gst: "27AAAAA1111A1Z1" }
        ]);

        await db.insert(schema.machines).values([
          { name: "Industrial Batch Mixer 1000", code: "MCH-MIX-01", status: "Operational" },
          { name: "Pasteurizer Unit 03", code: "MCH-PST-03", status: "Operational" },
          { name: "Automated Packer & Sealer", code: "MCH-PKG-02", status: "Operational" },
          { name: "High-Temp Convection Oven 05", code: "MCH-OVN-05", status: "Maintenance" }
        ]);
        console.log("[DB SEED] Initial database seeding completed successfully.");
      }
    } catch (err: any) {
      console.warn("[DB SEED NOTICE] Auto-seed check finished:", err.message);
    }
  }

  seedInitialDataIfNeeded();
  // If no auth header is provided, we attach a default Admin user so that the ERP is immediately usable
  const optionalAuth = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      return requireAuth(req as AuthRequest, res, next);
    }
    
    // Auto-login as Demo Admin for development and instant preview
    const demoEmail = "admin@harvest.com";
    const demoUid = "demo-admin-uid-123";
    const demoName = "Admin Operator";

    try {
      const result = await db.insert(schema.users)
        .values({
          uid: demoUid,
          email: demoEmail,
          name: demoName,
          role: "Admin",
          status: "Active",
        })
        .onConflictDoUpdate({
          target: schema.users.uid,
          set: { email: demoEmail, name: demoName },
        })
        .returning();

      const dbUser = result[0];
      (req as AuthRequest).user = {
        id: dbUser.id,
        uid: dbUser.uid,
        email: dbUser.email,
        name: dbUser.name,
        role: dbUser.role,
        status: dbUser.status,
      };
    } catch (e) {
      console.error("Demo user setup error:", e);
    }
    next();
  };

  // -------------------------------------------------------------
  // API ENDPOINTS
  // -------------------------------------------------------------

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date() });
  });

  // 1. DASHBOARD STATS
  app.get("/api/dashboard", optionalAuth, async (req, res) => {
    try {
      // Current date
      const today = new Date().toISOString().split("T")[0];

      // Production today
      const prodTodayResult = await db
        .select({ sum: sql<number>`SUM(quantity_produced)` })
        .from(schema.productionBatches);
      const totalProductionToday = Number(prodTodayResult[0]?.sum || 0);

      // Today's Sales
      const salesTodayResult = await db
        .select({ sum: sql<number>`SUM(total_amount)` })
        .from(schema.orders)
        .where(eq(schema.orders.status, "Delivered"));
      const totalSalesToday = Number(salesTodayResult[0]?.sum || 0);

      // Inventory Value
      const invValueResult = await db
        .select({ val: sql<number>`SUM(quantity * cost_price)` })
        .from(schema.inventory);
      const totalInventoryValue = Number(invValueResult[0]?.val || 0);

      // Pending Orders
      const pendingOrdersResult = await db
        .select({ count: sql<number>`COUNT(*)` })
        .from(schema.orders)
        .where(eq(schema.orders.status, "Pending"));
      const pendingOrdersCount = Number(pendingOrdersResult[0]?.count || 0);

      // Machine Status
      const machinesList = await db.select().from(schema.machines).limit(10);

      // Low Stock Materials
      const lowStockMaterials = await db
        .select()
        .from(schema.rawMaterials)
        .where(sql`current_stock <= min_stock`)
        .limit(10);

      // Recent activities / Notifications
      const recentNotifications = await db
        .select()
        .from(schema.notifications)
        .orderBy(desc(schema.notifications.createdAt))
        .limit(10);

      // Production trend data
      const productionTrend = [
        { date: "Mon", quantity: 1800 },
        { date: "Tue", quantity: 2400 },
        { date: "Wed", quantity: 2100 },
        { date: "Thu", quantity: 2700 },
        { date: "Fri", quantity: 2500 },
        { date: "Sat", quantity: 3000 },
        { date: "Sun", quantity: totalProductionToday || 2450 },
      ];

      // Sales trend
      const salesTrend = [
        { name: "Week 1", sales: 8500 },
        { name: "Week 2", sales: 12000 },
        { name: "Week 3", sales: 9800 },
        { name: "Week 4", sales: totalSalesToday || 13750 },
      ];

      res.json({
        totalProductionToday,
        totalSalesToday,
        totalInventoryValue,
        pendingOrdersCount,
        machines: machinesList,
        lowStock: lowStockMaterials,
        notifications: recentNotifications,
        productionTrend,
        salesTrend,
      });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: "Failed to retrieve dashboard stats", details: error.message });
    }
  });

  // 2. EMPLOYEE CRUD
  app.get("/api/employees", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.employees);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/employees", optionalAuth, async (req, res) => {
    try {
      const { name, email, phone, department, designation, salary, role, shift, status, joiningDate, address } = req.body;
      if (!name || !String(name).trim()) {
        return res.status(400).json({ error: "Employee Name is required." });
      }

      // Generate fallback email if none provided or empty
      const trimmedEmail = email && String(email).trim() ? String(email).trim() : `emp_${Date.now()}@harvest.com`;

      // Check if email already exists
      const existing = await db.select().from(schema.employees).where(eq(schema.employees.email, trimmedEmail));
      if (existing.length > 0) {
        return res.status(400).json({ error: `An employee with email '${trimmedEmail}' already exists.` });
      }

      const today = new Date().toISOString().split("T")[0];

      const newItem = await db.insert(schema.employees).values({
        name: String(name).trim(),
        email: trimmedEmail,
        phone: phone ? String(phone).trim() : null,
        department: department ? String(department).trim() : "Production",
        designation: designation ? String(designation).trim() : "Operator",
        salary: salary !== undefined && salary !== null && salary !== "" ? Number(salary) : 0.0,
        role: role ? String(role).trim() : "Employee",
        shift: shift ? String(shift).trim() : "Day",
        status: status ? String(status).trim() : "Active",
        joiningDate: joiningDate ? String(joiningDate).trim() : today,
        address: address ? String(address).trim() : null,
      }).returning();

      res.json(newItem[0]);
    } catch (e: any) {
      console.error("Error creating employee:", e);
      res.status(500).json({ error: e.message || "Failed to create employee" });
    }
  });

  app.put("/api/employees/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await db.update(schema.employees).set(req.body).where(eq(schema.employees.id, id)).returning();
      res.json(updated[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/employees/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.employees).where(eq(schema.employees.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // EMPLOYEE ATTENDANCE & SHIFTS
  app.get("/api/attendance", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.attendance).orderBy(desc(schema.attendance.id));
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/attendance", optionalAuth, async (req, res) => {
    try {
      const record = await db.insert(schema.attendance).values(req.body).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/attendance/clock-in", optionalAuth, async (req, res) => {
    try {
      const { employeeId } = req.body;
      if (!employeeId) {
        return res.status(400).json({ error: "Please select an employee first." });
      }

      const empId = Number(employeeId);
      const today = new Date().toISOString().split("T")[0];

      // Check if employee exists
      const empList = await db.select().from(schema.employees).where(eq(schema.employees.id, empId));
      if (empList.length === 0) {
        return res.status(404).json({ error: "Employee record not found." });
      }

      // Check if employee is already clocked in today without a clock out
      const active = await db
        .select()
        .from(schema.attendance)
        .where(
          and(
            eq(schema.attendance.employeeId, empId),
            sql`check_out IS NULL`
          )
        );

      if (active.length > 0) {
        return res.status(400).json({ 
          error: `${empList[0].name} is already Clocked In (Active Shift). Please Clock Out before clocking in again.` 
        });
      }

      const now = new Date();
      const nowStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

      const record = await db.insert(schema.attendance).values({
        employeeId: empId,
        date: today,
        checkIn: nowStr,
        status: "Present",
        totalHours: 0,
      }).returning();

      res.json(record[0]);
    } catch (e: any) {
      console.error("Clock-in error:", e);
      res.status(500).json({ error: e.message || "Clock in failed." });
    }
  });

  app.post("/api/attendance/clock-out", optionalAuth, async (req, res) => {
    try {
      const { employeeId } = req.body;
      if (!employeeId) {
        return res.status(400).json({ error: "Please select an employee first." });
      }

      const empId = Number(employeeId);

      // Find active clock-in for this employee without check_out
      const active = await db
        .select()
        .from(schema.attendance)
        .where(
          and(
            eq(schema.attendance.employeeId, empId),
            sql`check_out IS NULL`
          )
        )
        .orderBy(desc(schema.attendance.id))
        .limit(1);

      if (active.length === 0) {
        return res.status(400).json({ 
          error: "No active Clock In found for this employee. Please Clock In first." 
        });
      }

      const record = active[0];
      const now = new Date();
      const nowStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

      // Calculate total working hours
      let hours = 8.0;
      try {
        if (record.date && record.checkIn) {
          const checkInTime = new Date(`${record.date} ${record.checkIn}`);
          if (!isNaN(checkInTime.getTime())) {
            const diffMs = now.getTime() - checkInTime.getTime();
            hours = Math.max(0.1, Number((diffMs / (1000 * 60 * 60)).toFixed(2)));
          }
        }
      } catch (err) {
        hours = 8.0;
      }

      const updated = await db
        .update(schema.attendance)
        .set({
          checkOut: nowStr,
          totalHours: hours,
        })
        .where(eq(schema.attendance.id, record.id))
        .returning();

      res.json(updated[0]);
    } catch (e: any) {
      console.error("Clock-out error:", e);
      res.status(500).json({ error: e.message || "Clock out failed." });
    }
  });

  app.delete("/api/attendance/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.attendance).where(eq(schema.attendance.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 3. SUPPLIER CRUD
  app.get("/api/suppliers", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.suppliers);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/suppliers", optionalAuth, async (req, res) => {
    try {
      const record = await db.insert(schema.suppliers).values(req.body).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/suppliers/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await db.update(schema.suppliers).set(req.body).where(eq(schema.suppliers.id, id)).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/suppliers/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.suppliers).where(eq(schema.suppliers.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 4. WAREHOUSE CRUD
  app.get("/api/warehouses", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.warehouses);
      const invList = await db.select().from(schema.inventory);

      const warehousesWithOccupancy = list.map((w) => {
        const used = invList
          .filter((inv) => inv.warehouseId === w.id)
          .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
        const capacity = Number(w.capacity) || 1;
        const available = Math.max(0, capacity - used);
        const occupancyPercent = Math.min(100, Math.round((used / capacity) * 100));
        return {
          ...w,
          usedCapacity: Number(used.toFixed(2)),
          availableCapacity: Number(available.toFixed(2)),
          occupancyPercent,
        };
      });

      res.json(warehousesWithOccupancy);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/warehouses", optionalAuth, async (req, res) => {
    try {
      const record = await db.insert(schema.warehouses).values(req.body).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/warehouses/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await db.update(schema.warehouses).set(req.body).where(eq(schema.warehouses.id, id)).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/warehouses/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.warehouses).where(eq(schema.warehouses.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 5. RAW MATERIAL CRUD
  app.get("/api/raw-materials", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.rawMaterials);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/raw-materials", optionalAuth, async (req, res) => {
    try {
      const opening = Number(req.body.openingStock || 0.0);
      const current = Number(req.body.currentStock || req.body.openingStock || 0.0);
      const data = {
        ...req.body,
        currentStock: current,
      };
      const record = await db.insert(schema.rawMaterials).values(data).returning();

      if (record[0] && opening > 0) {
        // Ensure at least one warehouse exists
        let wh = await db.select().from(schema.warehouses).limit(1);
        let whId: number;
        if (!wh.length) {
          const newWh = await db.insert(schema.warehouses).values({
            name: "Main Raw Material Store A",
            location: "Sector A",
            capacity: 1000.0
          }).returning();
          whId = newWh[0].id;
        } else {
          whId = wh[0].id;
        }

        // Create initial batch
        await db.insert(schema.inventory).values({
          rawMaterialId: record[0].id,
          warehouseId: whId,
          batchNumber: `BAT-${record[0].code}-INIT`,
          lotNumber: `LOT-INIT`,
          expiryDate: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().split("T")[0],
          quantity: opening,
          costPrice: Number(record[0].pricePerUnit || 0.0),
          openingStock: opening,
          minStock: Number(record[0].minStock || 0.0),
          reorderLevel: Number(record[0].reorderLevel || 0.0),
          unit: record[0].unit || "units",
        });

        // Log movement
        await db.insert(schema.stockMovements).values({
          rawMaterialId: record[0].id,
          type: "IN",
          quantity: opening,
          toWarehouseId: whId,
          notes: `Initial opening stock receipt`,
        });
      }

      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/raw-materials/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await db.update(schema.rawMaterials).set(req.body).where(eq(schema.rawMaterials.id, id)).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/raw-materials/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.rawMaterials).where(eq(schema.rawMaterials.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 6. INVENTORY & BATCH STORAGE
  app.get("/api/inventory", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.inventory);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/inventory", optionalAuth, async (req, res) => {
    try {
      const record = await db.insert(schema.inventory).values(req.body).returning();
      
      // Log stock movement
      if (record[0]) {
        await db.insert(schema.stockMovements).values({
          rawMaterialId: record[0].rawMaterialId,
          type: "IN",
          quantity: record[0].quantity,
          toWarehouseId: record[0].warehouseId,
          notes: `Added inventory batch ${record[0].batchNumber}`,
        });

        // Update raw material current_stock count
        await db.execute(sql`
          UPDATE raw_materials 
          SET current_stock = (SELECT COALESCE(SUM(quantity), 0) FROM inventory WHERE raw_material_id = ${record[0].rawMaterialId})
          WHERE id = ${record[0].rawMaterialId}
        `);
      }
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/inventory/transfer", optionalAuth, async (req, res) => {
    try {
      const { inventoryId, toWarehouseId, quantity } = req.body;
      const invRecord = await db.select().from(schema.inventory).where(eq(schema.inventory.id, inventoryId));
      if (!invRecord.length || invRecord[0].quantity < quantity) {
        return res.status(400).json({ error: "Invalid inventory item or insufficient stock" });
      }

      // Decrement source inventory
      const updatedSource = await db.update(schema.inventory)
        .set({ quantity: invRecord[0].quantity - quantity })
        .where(eq(schema.inventory.id, inventoryId))
        .returning();

      // Upsert/Insert target inventory
      const targetRecord = await db.insert(schema.inventory).values({
        rawMaterialId: invRecord[0].rawMaterialId,
        warehouseId: toWarehouseId,
        batchNumber: invRecord[0].batchNumber,
        lotNumber: invRecord[0].lotNumber,
        expiryDate: invRecord[0].expiryDate,
        quantity: quantity,
        costPrice: invRecord[0].costPrice,
      }).returning();

      // Log movement
      await db.insert(schema.stockMovements).values({
        rawMaterialId: invRecord[0].rawMaterialId,
        type: "TRANSFER",
        quantity: quantity,
        fromWarehouseId: invRecord[0].warehouseId,
        toWarehouseId: toWarehouseId,
        notes: `Transferred ${quantity} units from warehouse ${invRecord[0].warehouseId} to ${toWarehouseId}`,
      });

      res.json({ success: true, from: updatedSource[0], to: targetRecord[0] });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/inventory/adjust", optionalAuth, async (req, res) => {
    try {
      const { inventoryId, newQuantity, reason } = req.body;
      const invRecord = await db.select().from(schema.inventory).where(eq(schema.inventory.id, inventoryId));
      if (!invRecord.length) {
        return res.status(404).json({ error: "Inventory record not found" });
      }

      const diff = newQuantity - invRecord[0].quantity;
      const updated = await db.update(schema.inventory)
        .set({ quantity: newQuantity, writeOffReason: reason || null })
        .where(eq(schema.inventory.id, inventoryId))
        .returning();

      await db.insert(schema.stockMovements).values({
        rawMaterialId: invRecord[0].rawMaterialId,
        type: diff < 0 ? "WRITE_OFF" : "ADJUSTMENT",
        quantity: Math.abs(diff),
        fromWarehouseId: diff < 0 ? invRecord[0].warehouseId : null,
        toWarehouseId: diff > 0 ? invRecord[0].warehouseId : null,
        notes: `Adjustment: ${reason || "Quantity updated"}. Diff: ${diff}`,
      });

      // Update total raw material stock
      await db.execute(sql`
        UPDATE raw_materials 
        SET current_stock = (SELECT COALESCE(SUM(quantity), 0) FROM inventory WHERE raw_material_id = ${invRecord[0].rawMaterialId})
        WHERE id = ${invRecord[0].rawMaterialId}
      `);

      res.json(updated[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/inventory/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const existing = await db.select().from(schema.inventory).where(eq(schema.inventory.id, id));
      if (existing.length) {
        const matId = existing[0].rawMaterialId;
        await db.delete(schema.inventory).where(eq(schema.inventory.id, id));
        await db.execute(sql`
          UPDATE raw_materials 
          SET current_stock = (SELECT COALESCE(SUM(quantity), 0) FROM inventory WHERE raw_material_id = ${matId})
          WHERE id = ${matId}
        `);
      } else {
        await db.delete(schema.inventory).where(eq(schema.inventory.id, id));
      }
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 7. PRODUCT CRUD & RECIPE BOMs
  app.get("/api/products", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.products);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/products", optionalAuth, async (req, res) => {
    try {
      const current = Number(req.body.currentStock || req.body.openingStock || 0.0);
      const data = {
        ...req.body,
        currentStock: current,
      };
      const record = await db.insert(schema.products).values(data).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/products/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await db.update(schema.products).set(req.body).where(eq(schema.products.id, id)).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/products/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.products).where(eq(schema.products.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Recipe BOM sub-routes
  app.get("/api/recipe-bom", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.recipeBom);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/recipe-bom", optionalAuth, async (req, res) => {
    try {
      const record = await db.insert(schema.recipeBom).values(req.body).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/recipe-bom/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.recipeBom).where(eq(schema.recipeBom.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 8. CUSTOMER CRUD
  app.get("/api/customers", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.customers);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/customers", optionalAuth, async (req, res) => {
    try {
      const record = await db.insert(schema.customers).values(req.body).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/customers/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await db.update(schema.customers).set(req.body).where(eq(schema.customers.id, id)).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/customers/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.customers).where(eq(schema.customers.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 9. SALES ORDERS, INVOICES & PAYMENTS
  app.get("/api/orders", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.orders);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/orders", optionalAuth, async (req, res) => {
    try {
      const record = await db.insert(schema.orders).values({
        customerId: req.body.customerId,
        orderNumber: req.body.orderNumber || `SO-${Date.now()}`,
        status: req.body.status || "Pending",
        totalAmount: req.body.totalAmount || 0,
        orderDate: req.body.orderDate || new Date().toISOString().split("T")[0],
        deliveryDate: req.body.deliveryDate,
      }).returning();

      // Automatically generate invoice if desired
      if (record[0] && req.body.createInvoice) {
        const total = Number(req.body.totalAmount || 0);
        const gst = total * 0.18;
        await db.insert(schema.invoices).values({
          orderId: record[0].id,
          invoiceNumber: `INV-${Date.now()}`,
          totalAmount: total + gst,
          gstAmount: gst,
          dueAmount: total + gst,
          status: "Unpaid",
        });
      }

      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/orders/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await db.update(schema.orders).set(req.body).where(eq(schema.orders.id, id)).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/invoices", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.invoices);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/invoices/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await db.update(schema.invoices).set(req.body).where(eq(schema.invoices.id, id)).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/invoices/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.invoices).where(eq(schema.invoices.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/payments", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.payments);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/payments/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.payments).where(eq(schema.payments.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/payments", optionalAuth, async (req, res) => {
    try {
      const record = await db.insert(schema.payments).values(req.body).returning();
      
      // Update outstanding dues on the invoice/customer
      if (record[0].invoiceId) {
        const inv = await db.select().from(schema.invoices).where(eq(schema.invoices.id, record[0].invoiceId));
        if (inv.length) {
          const newDue = Math.max(0, inv[0].dueAmount - record[0].amount);
          await db.update(schema.invoices)
            .set({ 
              dueAmount: newDue, 
              status: newDue === 0 ? "Paid" : "Unpaid" 
            })
            .where(eq(schema.invoices.id, record[0].invoiceId));
        }
      }
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Purchase Orders CRUD
  app.get("/api/purchase-orders", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.purchaseOrders);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/purchase-orders", optionalAuth, async (req, res) => {
    try {
      const record = await db.insert(schema.purchaseOrders).values(req.body).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/purchase-orders/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const existing = await db.select().from(schema.purchaseOrders).where(eq(schema.purchaseOrders.id, id));
      if (!existing.length) {
        return res.status(404).json({ error: "Purchase order not found" });
      }

      const record = await db.update(schema.purchaseOrders).set(req.body).where(eq(schema.purchaseOrders.id, id)).returning();

      // If status is updated to Received and it wasn't Received before, let's add it to raw material inventory!
      if (req.body.status === "Received" && existing[0].status !== "Received" && record[0]) {
        // 1. Log stock movement
        await db.insert(schema.stockMovements).values({
          rawMaterialId: record[0].rawMaterialId,
          type: "IN",
          quantity: record[0].quantity,
          toWarehouseId: 1, // Default Raw Material Store A
          notes: `Received from Purchase Order ${record[0].poNumber}`,
        });

        // 2. Create actual inventory record
        await db.insert(schema.inventory).values({
          rawMaterialId: record[0].rawMaterialId,
          warehouseId: 1, // Default Raw Material Store A
          batchNumber: `BAT-PO-${record[0].poNumber}`,
          lotNumber: `LOT-PO-${Date.now().toString().slice(-4)}`,
          expiryDate: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().split("T")[0], // Default 1 year expiry
          quantity: record[0].quantity,
          costPrice: record[0].unitPrice,
        });

        // 3. Update raw material current stock
        await db.execute(sql`
          UPDATE raw_materials 
          SET current_stock = (SELECT COALESCE(SUM(quantity), 0) FROM inventory WHERE raw_material_id = ${record[0].rawMaterialId})
          WHERE id = ${record[0].rawMaterialId}
        `);
      }

      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/purchase-orders/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.purchaseOrders).where(eq(schema.purchaseOrders.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Additional DELETE endpoints for order / plans
  app.delete("/api/orders/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.orders).where(eq(schema.orders.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/production-plans/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.productionPlans).where(eq(schema.productionPlans.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/production-batches/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.productionBatches).where(eq(schema.productionBatches.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 10. PRODUCTION PLANNING & BATCHES
  app.get("/api/production-plans", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.productionPlans);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/production-plans", optionalAuth, async (req, res) => {
    try {
      const record = await db.insert(schema.productionPlans).values(req.body).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/production-plans/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await db.update(schema.productionPlans).set(req.body).where(eq(schema.productionPlans.id, id)).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/production-batches", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.productionBatches);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/production-batches", optionalAuth, async (req, res) => {
    try {
      const { planId, machineId, operatorId, quantityPlanned, batchCode } = req.body;
      
      // Deduct raw material ingredients based on recipe BOM before launching batch
      const plan = await db.select().from(schema.productionPlans).where(eq(schema.productionPlans.id, planId));
      if (plan.length) {
        const prodId = plan[0].productId;
        const boms = await db.select().from(schema.recipeBom).where(eq(schema.recipeBom.productId, prodId));
        
        // Ensure sufficient ingredients
        for (const item of boms) {
          const mat = await db.select().from(schema.rawMaterials).where(eq(schema.rawMaterials.id, item.rawMaterialId));
          const reqQty = item.quantityRequired * quantityPlanned;
          if (mat.length && mat[0].currentStock < reqQty) {
            return res.status(400).json({ 
              error: `Insufficient ingredients: ${mat[0].name}. Required: ${reqQty}, Available: ${mat[0].currentStock}` 
            });
          }
        }

        // Deduct from raw materials current Stock and create outgoing stock movements
        for (const item of boms) {
          const reqQty = item.quantityRequired * quantityPlanned;
          await db.execute(sql`
            UPDATE raw_materials 
            SET current_stock = current_stock - ${reqQty}
            WHERE id = ${item.rawMaterialId}
          `);

          await db.insert(schema.stockMovements).values({
            rawMaterialId: item.rawMaterialId,
            type: "OUT",
            quantity: reqQty,
            notes: `Consumed for production batch ${batchCode}`,
          });
        }
      }

      const record = await db.insert(schema.productionBatches).values({
        planId,
        machineId,
        operatorId,
        quantityPlanned,
        batchCode: batchCode || `BCH-${Date.now()}`,
        qcStatus: "Pending",
      }).returning();

      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/production-batches/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await db.update(schema.productionBatches).set(req.body).where(eq(schema.productionBatches.id, id)).returning();
      
      // If batch QC is passed, increase finished product current stock
      if (req.body.qcStatus === "Passed" && record[0]) {
        const plan = await db.select().from(schema.productionPlans).where(eq(schema.productionPlans.id, record[0].planId));
        if (plan.length) {
          await db.execute(sql`
            UPDATE products 
            SET current_stock = current_stock + ${record[0].quantityProduced}
            WHERE id = ${plan[0].productId}
          `);
        }
      }
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 11. MACHINES CRUD
  app.get("/api/machines", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.machines);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/machines", optionalAuth, async (req, res) => {
    try {
      const record = await db.insert(schema.machines).values(req.body).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/machines/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await db.update(schema.machines).set(req.body).where(eq(schema.machines.id, id)).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/machines/:id", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(schema.machines).where(eq(schema.machines.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 12. NOTIFICATIONS & ALERTS
  app.get("/api/notifications", optionalAuth, async (req, res) => {
    try {
      const list = await db.select().from(schema.notifications).orderBy(desc(schema.notifications.createdAt));
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/notifications/:id/read", optionalAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await db.update(schema.notifications).set({ read: true }).where(eq(schema.notifications.id, id)).returning();
      res.json(record[0]);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
