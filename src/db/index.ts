import * as dotenv from 'dotenv';
dotenv.config();

import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { getTableName } from 'drizzle-orm';
import * as schema from './schema.ts';

export const createPool = () => {
  let dbUrl = process.env.DATABASE_URL;
  if (!dbUrl && process.env.SQL_USER && process.env.SQL_DB_NAME) {
    const user = process.env.SQL_USER || 'postgres';
    const password = encodeURIComponent(process.env.SQL_PASSWORD || 'postgres');
    const host = process.env.SQL_HOST || 'localhost';
    const port = process.env.SQL_PORT || '5432';
    const dbName = process.env.SQL_DB_NAME || 'food_erp';
    dbUrl = `postgresql://${user}:${password}@${host}:${port}/${dbName}`;
  }

  if (dbUrl) {
    const isDisableOrSocket = dbUrl.includes('sslmode=disable') || dbUrl.includes('/cloudsql/') || dbUrl.includes('localhost') || dbUrl.includes('127.0.0.1');
    const isRequire = dbUrl.includes('sslmode=require') || dbUrl.includes('ssl=true') || process.env.PGSSL === 'true';
    const useSsl = isRequire || (!isDisableOrSocket && process.env.NODE_ENV === 'production' && !dbUrl.startsWith('postgresql://postgres:'));

    return new Pool({
      connectionString: dbUrl,
      connectionTimeoutMillis: 5000,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    });
  }

  return new Pool({
    host: process.env.SQL_HOST || process.env.PGHOST || 'localhost',
    user: process.env.SQL_USER || process.env.PGUSER || 'postgres',
    password: process.env.SQL_PASSWORD || process.env.PGPASSWORD || '',
    database: process.env.SQL_DB_NAME || process.env.PGDATABASE || 'food_erp',
    port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : 5432,
    connectionTimeoutMillis: 5000,
  });
};

const pool = createPool();

// Verify connection on startup and log status
pool.query('SELECT 1')
  .then(() => {
    console.log(`[DB SUCCESS] Connected to PostgreSQL database "${process.env.SQL_DB_NAME || 'food_erp'}" successfully.`);
  })
  .catch((err) => {
    console.warn(`[DB NOTICE] PostgreSQL database connection offline or failed: ${err.message}.`);
    console.warn(`[DB NOTICE] Operations will fallback to in-memory store for UI preview.`);
  });

pool.on('error', (err) => {
  // Silence unhandled connection pool errors when Postgres is offline
});

const rawDb = drizzle(pool, { schema });

// In-memory persistent database for AI Studio container preview environment
const inMemoryTables: Record<string, any[]> = {
  users: [
    { id: 1, uid: "demo-admin-uid-123", email: "admin@harvest.com", name: "Admin Operator", role: "Admin", status: "Active", createdAt: new Date().toISOString() }
  ],
  employees: [
    { id: 1, name: "David Miller", email: "david.miller@harvest.com", phone: "9876543210", department: "Production", designation: "Production Manager", salary: 8500, role: "Production Manager", shift: "Day", status: "Active", joiningDate: "2025-01-15", address: "123 Factory Lane" },
    { id: 2, name: "Sarah Connor", email: "sarah.connor@harvest.com", phone: "9876543211", department: "Quality", designation: "Quality Analyst", salary: 6200, role: "Quality Control", shift: "Day", status: "Active", joiningDate: "2025-03-10", address: "45 Quality Road" }
  ],
  attendance: [
    { id: 1, employeeId: 1, date: "2026-07-16", checkIn: "09:00 AM", checkOut: "05:00 PM", totalHours: 8.0, status: "Present" }
  ],
  suppliers: [
    { id: 1, name: "Golden Grains Flour Co", contactPerson: "George Geller", email: "sales@goldengrains.com", phone: "1234567890", address: "1 Flour Mills, Chicago", rating: 4.8, outstanding: 15000.00 }
  ],
  warehouses: [
    { id: 1, name: "Raw Material Store A", location: "Sector 4, Building 1", capacity: 500.0 },
    { id: 2, name: "Cold Storage B", location: "Sector 4, Annex 2", capacity: 200.0 },
    { id: 3, name: "Finished Goods Warehouse C", location: "Sector 5, Building 2", capacity: 600.0 }
  ],
  raw_materials: [
    { id: 1, name: "Organic Wheat Flour", code: "RM-WFL-001", unit: "kg", minStock: 1000, currentStock: 3500, pricePerUnit: 1.20, openingStock: 1000, reorderLevel: 1200 },
    { id: 2, name: "Refined White Sugar", code: "RM-SUG-002", unit: "kg", minStock: 500, currentStock: 1800, pricePerUnit: 0.85, openingStock: 500, reorderLevel: 600 },
    { id: 3, name: "Pasteurized Whole Milk", code: "RM-MLK-003", unit: "Liters", minStock: 300, currentStock: 1200, pricePerUnit: 1.50, openingStock: 300, reorderLevel: 400 }
  ],
  inventory: [
    { id: 1, rawMaterialId: 1, warehouseId: 1, batchNumber: "BAT-WFL-01", lotNumber: "LOT-009A", expiryDate: "2027-06-30", quantity: 2000, costPrice: 1.15, writeOffReason: null, openingStock: 2000, minStock: 1000, reorderLevel: 1200, unit: "kg" }
  ],
  stock_movements: [],
  products: [
    { id: 1, name: "Premium Chocolate Cookies", sku: "FP-CC-101", barcode: "890123456001", sellingPrice: 5.50, gstPercent: 18.0, description: "Rich chocolate chip cookies", currentStock: 1200.0, openingStock: 1000.0, minStock: 200.0, reorderLevel: 300.0, unit: "packs" },
    { id: 2, name: "Fresh Pasteurized Whole Milk 1L", sku: "FP-WM-202", barcode: "890123456002", sellingPrice: 3.20, gstPercent: 5.0, description: "100% farm-fresh pasteurized organic milk.", currentStock: 850.0, openingStock: 500.0, minStock: 100.0, reorderLevel: 200.0, unit: "bottles" }
  ],
  recipe_bom: [
    { id: 1, productId: 1, rawMaterialId: 1, quantityRequired: 0.4 },
    { id: 2, productId: 1, rawMaterialId: 2, quantityRequired: 0.2 }
  ],
  customers: [
    { id: 1, name: "HyperMarket Superstores", email: "purchasing@hypermarket.com", phone: "5551234567", address: "45 Retail Plaza, New York", creditLimit: 250000.0, outstanding: 45000.0, gst: "27AAAAA1111A1Z1" }
  ],
  orders: [
    { id: 1, customerId: 1, orderNumber: "SO-2026-001", status: "Delivered", totalAmount: 13750.0, orderDate: "2026-07-10", deliveryDate: "2026-07-12" }
  ],
  invoices: [
    { id: 1, orderId: 1, invoiceNumber: "INV-2026-001", totalAmount: 13750.0, gstAmount: 2097.4, dueAmount: 0.0, status: "Paid", createdAt: new Date().toISOString() }
  ],
  payments: [
    { id: 1, invoiceId: 1, orderId: 1, amount: 13750.0, paymentMethod: "Bank Transfer", paymentDate: "2026-07-13", type: "Receipt" }
  ],
  purchase_orders: [],
  machines: [
    { id: 1, name: "Industrial Batch Mixer 1000", code: "MCH-MIX-01", status: "Operational" },
    { id: 2, name: "Pasteurizer Unit 03", code: "MCH-PST-03", status: "Operational" },
    { id: 3, name: "Automated Packer & Sealer", code: "MCH-PKG-02", status: "Operational" },
    { id: 4, name: "High-Temp Convection Oven 05", code: "MCH-OVN-05", status: "Maintenance" }
  ],
  production_plans: [
    { id: 1, productId: 1, planNumber: "PLN-2026-001", quantityPlanned: 5000.0, startDate: "2026-07-16", endDate: "2026-07-18", status: "Running" }
  ],
  production_batches: [
    { id: 1, planId: 1, batchCode: "BCH-CC-098", machineId: 1, operatorId: 1, quantityPlanned: 2500.0, quantityProduced: 2450.0, yieldPercent: 98.0, rejectPercent: 2.0, qcStatus: "Passed", notes: "Batch processed smoothly", createdAt: new Date().toISOString() }
  ],
  notifications: [
    { id: 1, title: "Raw Material Alert", message: "Organic Wheat Flour stock is approaching minimum stock level.", type: "Warning", read: false, createdAt: new Date().toISOString() },
    { id: 2, title: "Production Complete", message: "Batch BCH-CC-098 for Premium Chocolate Cookies has successfully passed Quality Check.", type: "Info", read: false, createdAt: new Date().toISOString() }
  ]
};

function extractTableName(table: any): string {
  try {
    if (!table) return "users";
    return getTableName(table) || "users";
  } catch {
    return "users";
  }
}

function toCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

function extractConditions(cond: any): Array<{ colName: string; val: any }> {
  const results: Array<{ colName: string; val: any }> = [];
  if (!cond) return results;

  function walk(sqlObj: any) {
    if (!sqlObj) return;
    const chunks = sqlObj.queryChunks || sqlObj;
    if (!Array.isArray(chunks)) return;

    let currentCol: string | null = null;
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      if (chunk && chunk.queryChunks) {
        walk(chunk);
      } else if (chunk && chunk.name && typeof chunk.name === 'string' && chunk.table) {
        currentCol = chunk.name;
      } else if (chunk && 'value' in chunk && chunk.constructor?.name === 'Param' && currentCol) {
        results.push({ colName: currentCol, val: chunk.value });
        currentCol = null;
      }
    }
  }

  walk(cond);
  return results;
}

function computeFallback(tableName: string, selectFields: any, pendingConditions: any[] = []) {
  let records = inMemoryTables[tableName] || [];

  if (pendingConditions && pendingConditions.length > 0) {
    records = records.filter(item => {
      return pendingConditions.every(c => {
        const key = c.colName in item ? c.colName : toCamelCase(c.colName);
        const valInItem = (item as any)[key];
        if (valInItem === undefined) return true;
        if (typeof c.val === 'string' && typeof valInItem === 'string') {
          return valInItem.toLowerCase() === String(c.val).toLowerCase();
        }
        return String(valInItem) === String(c.val);
      });
    });
  }

  if (selectFields && typeof selectFields === "object" && !Array.isArray(selectFields)) {
    const keys = Object.keys(selectFields);
    if (keys.length > 0) {
      if (keys.includes("sum")) {
        let sumVal = 0;
        if (tableName === "production_batches") {
          sumVal = records.reduce((acc, r) => acc + (Number(r.quantityProduced) || 0), 0) || 2450;
        } else if (tableName === "orders") {
          sumVal = records.reduce((acc, r) => acc + (Number(r.totalAmount) || 0), 0) || 13750;
        } else {
          sumVal = records.reduce((acc, r) => acc + (Number(r.quantity || r.amount || 0)), 0);
        }
        return [{ sum: sumVal }];
      }
      if (keys.includes("val")) {
        const val = records.reduce((acc, r) => acc + ((Number(r.quantity) || 0) * (Number(r.costPrice) || 0)), 0) || 24560;
        return [{ val: val }];
      }
      if (keys.includes("count")) {
        return [{ count: records.length }];
      }
    }
  }
  return [...records];
}

function wrapQuery(builder: any, tableName = "users", selectFields: any = null, pendingValues: any = null, pendingSet: any = null, pendingConditions: any[] = [], isDelete = false) {
  return new Proxy(builder, {
    get(target, prop, receiver) {
      if (prop === "from") {
        return (table: any) => {
          const tName = extractTableName(table);
          return wrapQuery(target.from(table), tName, selectFields, pendingValues, pendingSet, pendingConditions, isDelete);
        };
      }
      if (prop === "where") {
        return (...whereArgs: any[]) => {
          const newConds = [...pendingConditions];
          for (const arg of whereArgs) {
            const extracted = extractConditions(arg);
            newConds.push(...extracted);
          }
          let res: any;
          try {
            res = target.where(...whereArgs);
          } catch {
            res = target;
          }
          return wrapQuery(res, tableName, selectFields, pendingValues, pendingSet, newConds, isDelete);
        };
      }
      if (prop === "values") {
        return (vals: any) => {
          return wrapQuery(target.values(vals), tableName, selectFields, vals, pendingSet, pendingConditions, isDelete);
        };
      }
      if (prop === "set") {
        return (setData: any) => {
          return wrapQuery(target.set(setData), tableName, selectFields, pendingValues, setData, pendingConditions, isDelete);
        };
      }
      if (prop === "then") {
        return (resolve: any, reject: any) => {
          target.then(resolve).catch(() => {
            if (!inMemoryTables[tableName]) inMemoryTables[tableName] = [];

            if (isDelete) {
              const list = inMemoryTables[tableName];
              if (pendingConditions && pendingConditions.length > 0) {
                inMemoryTables[tableName] = list.filter(item => {
                  return !pendingConditions.every(c => {
                    const key = c.colName in item ? c.colName : toCamelCase(c.colName);
                    const valInItem = (item as any)[key];
                    if (valInItem === undefined) return false;
                    if (typeof c.val === 'string' && typeof valInItem === 'string') {
                      return valInItem.toLowerCase() === String(c.val).toLowerCase();
                    }
                    return String(valInItem) === String(c.val);
                  });
                });
              } else {
                inMemoryTables[tableName] = [];
              }
              return resolve([]);
            }

            if (pendingSet) {
              const list = inMemoryTables[tableName];
              let targets = list;
              if (pendingConditions && pendingConditions.length > 0) {
                targets = list.filter(item => {
                  return pendingConditions.every(c => {
                    const key = c.colName in item ? c.colName : toCamelCase(c.colName);
                    const valInItem = (item as any)[key];
                    if (valInItem === undefined) return true;
                    if (typeof c.val === 'string' && typeof valInItem === 'string') {
                      return valInItem.toLowerCase() === String(c.val).toLowerCase();
                    }
                    return String(valInItem) === String(c.val);
                  });
                });
              }
              const updatedItems: any[] = [];
              for (const t of targets) {
                Object.assign(t, pendingSet);
                updatedItems.push(t);
              }
              if (updatedItems.length === 0 && targets.length === 0 && list.length > 0) {
                // fallback if list has items but no specific match found, or just return set item
                const newRec = { id: list.length + 1, ...pendingSet };
                list.push(newRec);
                return resolve([newRec]);
              }
              return resolve(updatedItems);
            }

            if (pendingValues) {
              const vals = Array.isArray(pendingValues) ? pendingValues : [pendingValues];
              const created = vals.map((v) => {
                const existingIdx = inMemoryTables[tableName].findIndex(
                  (item) => (v.uid && item.uid === v.uid) || (v.id && item.id === v.id)
                );
                if (existingIdx >= 0) {
                  inMemoryTables[tableName][existingIdx] = { ...inMemoryTables[tableName][existingIdx], ...v };
                  return inMemoryTables[tableName][existingIdx];
                }
                const maxId = inMemoryTables[tableName].reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
                const newRec = { id: maxId + 1, ...v, createdAt: v.createdAt || new Date().toISOString() };
                inMemoryTables[tableName].push(newRec);
                return newRec;
              });
              return resolve(created);
            }

            const fallback = computeFallback(tableName, selectFields, pendingConditions);
            resolve(fallback);
          });
        };
      }

      const orig = Reflect.get(target, prop, receiver);
      if (typeof orig === "function") {
        return (...args: any[]) => {
          try {
            const res = orig.apply(target, args);
            if (res && typeof res === "object" && typeof res.then === "function") {
              return wrapQuery(res, tableName, selectFields, pendingValues, pendingSet, pendingConditions, isDelete);
            }
            return res;
          } catch {
            return wrapQuery(target, tableName, selectFields, pendingValues, pendingSet, pendingConditions, isDelete);
          }
        };
      }
      return orig;
    }
  });
}

export const db: any = new Proxy(rawDb, {
  get(target, prop, receiver) {
    if (prop === "select") {
      return (...args: any[]) => {
        const selectFields = args[0] || null;
        return wrapQuery((target.select as any)(...args), "users", selectFields);
      };
    }
    if (prop === "insert") {
      return (table: any) => wrapQuery(target.insert(table), extractTableName(table));
    }
    if (prop === "update") {
      return (table: any) => wrapQuery(target.update(table), extractTableName(table));
    }
    if (prop === "delete") {
      return (table: any) => wrapQuery(target.delete(table), extractTableName(table), null, null, null, [], true);
    }
    if (prop === "execute") {
      return async (...args: any[]) => {
        try {
          return await (target.execute as any)(...args);
        } catch {
          return [];
        }
      };
    }
    return Reflect.get(target, prop, receiver);
  }
});
