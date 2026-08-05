import React, { useState, useEffect } from "react";
import { 
  ThemeProvider, CssBaseline, Box, Drawer, AppBar, Toolbar, Typography, 
  List, ListItem, ListItemButton, ListItemIcon, ListItemText, Divider, 
  Container, Card, CardContent, Button, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Paper, TextField, MenuItem, Select, Menu,
  FormControl, InputLabel, Dialog, DialogTitle, DialogContent, DialogActions, 
  IconButton, Chip, Tabs, Tab, Alert, CircularProgress, Tooltip, LinearProgress,
  Snackbar
} from "@mui/material";

// Custom resilient Grid component for full compatibility across MUI versions
interface GridProps {
  container?: boolean;
  item?: boolean;
  spacing?: number;
  xs?: number;
  sm?: number;
  md?: number;
  lg?: number;
  children: React.ReactNode;
  sx?: any;
  [key: string]: any;
}

const Grid = ({ container, item, spacing, xs, sm, md, lg, children, sx = {}, ...props }: GridProps) => {
  if (container) {
    return (
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(12, 1fr)",
          gap: spacing ? `${spacing * 8}px` : "24px",
          width: "100%",
          ...sx
        }}
        {...props}
      >
        {children}
      </Box>
    );
  }
  if (item) {
    const getSpan = (val: any) => (val ? `span ${val}` : undefined);
    return (
      <Box
        sx={{
          gridColumn: {
            xs: getSpan(xs || 12),
            sm: getSpan(sm || xs),
            md: getSpan(md || sm || xs),
            lg: getSpan(lg || md || sm || xs),
          },
          ...sx
        }}
        {...props}
      >
        {children}
      </Box>
    );
  }
  return <Box sx={sx} {...props}>{children}</Box>;
};

import { 
  Dashboard as DashboardIcon, People as PeopleIcon, LocalShipping as SupplierIcon, 
  Store as MaterialIcon, Business as WarehouseIcon, Assignment as OrderIcon, 
  PrecisionManufacturing as ProductionIcon, MonetizationOn as BillingIcon, 
  Settings as SettingsIcon, Notifications as NotificationsIcon, Add as AddIcon, 
  SwapHoriz as TransferIcon, TrendingUp as TrendIcon, CheckCircle as SuccessIcon, 
  Warning as WarningIcon, Error as DangerIcon, ExitToApp as LogoutIcon, 
  Layers as ProductIcon, BarChart as ReportIcon, CancelOutlined, 
  CloudDownload, CheckCircle, SyncLock, Save as SaveIcon,
  Badge as BadgeIcon, AccessTime as ClockIcon, Delete as DeleteIcon,
  Print as PrintIcon, PictureAsPdf as PdfIcon, Search as SearchIcon,
  TableChart as ExcelIcon, Description as CsvIcon, FileDownload as ExportIcon, ArrowDropDown as ArrowDropDownIcon,
  QrCodeScanner as BarcodeIcon
} from "@mui/icons-material";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, BarChart, Bar, Legend } from "recharts";
import { theme } from "./theme.ts";
import { api } from "./services/api.ts";
import { 
  Employee, Attendance, Supplier, Warehouse, RawMaterial, InventoryItem, 
  Product, RecipeBOM, Customer, Order, Invoice, Payment, Machine, 
  ProductionPlan, ProductionBatch, Notification, PurchaseOrder 
} from "./types.ts";
import { exportTableToPDF, exportExecutivePDFReport } from "./utils/pdfExport.ts";
import { GoogleTranslateToggle } from "./components/GoogleTranslateToggle.tsx";
import { generateEAN13, BarcodeChip, FinishedGoodBarcodeModal } from "./components/BarcodeDisplay.tsx";

export default function App() {
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [loading, setLoading] = useState<boolean>(true);
  const [stats, setStats] = useState<any>(null);
  
  // RBAC active role
  const [userRole, setUserRole] = useState<string>("Admin");

  // Data lists
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [recipeBoms, setRecipeBoms] = useState<RecipeBOM[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [productionPlans, setProductionPlans] = useState<ProductionPlan[]>([]);
  const [productionBatches, setProductionBatches] = useState<ProductionBatch[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);

  // Search & Filter parameters
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Attendance Clock-in State
  const [selectedEmpForClock, setSelectedEmpForClock] = useState<number | "">("");

  // Toast Notifications
  const [toast, setToast] = useState<{ open: boolean; message: string; severity: "success" | "error" | "info" | "warning" }>({
    open: false,
    message: "",
    severity: "success",
  });

  const showToast = (message: string, severity: "success" | "error" | "info" | "warning" = "success") => {
    setToast({ open: true, message, severity });
  };

  // Confirmation Dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    content: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: "",
    content: "",
    onConfirm: () => {},
  });

  // Create Modals visibility & Forms
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalType, setModalType] = useState<string>("");
  const [formData, setFormData] = useState<any>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [selectedBarcodeProduct, setSelectedBarcodeProduct] = useState<Product | null>(null);

  // Trigger data reload
  const [trigger, setTrigger] = useState<number>(0);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [
          dashStats, empList, attList, supList, whList, rmList, invList, prodList, 
          bomList, custList, ordList, invsList, payList, machList, plansList, 
          batchesList, notesList, poList
        ] = await Promise.all([
          api.getDashboardStats(),
          api.getEmployees(),
          api.getAttendance(),
          api.getSuppliers(),
          api.getWarehouses(),
          api.getRawMaterials(),
          api.getInventory(),
          api.getProducts(),
          api.getRecipeBOM(),
          api.getCustomers(),
          api.getOrders(),
          api.getInvoices(),
          api.getPayments(),
          api.getMachines(),
          api.getProductionPlans(),
          api.getProductionBatches(),
          api.getNotifications(),
          api.getPurchaseOrders()
        ]);

        setStats(dashStats);
        setEmployees(empList);
        setAttendance(attList);
        setSuppliers(supList);
        setWarehouses(whList);
        setMaterials(rmList);
        setInventory(invList);
        setProducts(prodList);
        setRecipeBoms(bomList);
        setCustomers(custList);
        setOrders(ordList);
        setInvoices(invsList);
        setPayments(payList);
        setMachines(machList);
        setProductionPlans(plansList);
        setProductionBatches(batchesList);
        setNotifications(notesList);
        setPurchaseOrders(poList);
      } catch (err) {
        console.error("Data load failed", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [trigger]);

  useEffect(() => {
    const allowedQC = ["dashboard", "materials", "warehouses", "inventory", "products", "production", "reports"];
    const allowedPM = ["dashboard", "suppliers", "materials", "warehouses", "inventory", "products", "production", "customers", "sales", "reports", "attendance"];
    if (userRole === "Quality Control" && !allowedQC.includes(activeTab)) {
      setActiveTab("dashboard");
    } else if (userRole === "Production Manager" && !allowedPM.includes(activeTab)) {
      setActiveTab("dashboard");
    }
  }, [userRole]);

  const refreshAll = () => setTrigger(p => p + 1);

  const handleDelete = (type: string, id: number) => {
    const titles: Record<string, string> = {
      employee: "Delete Employee",
      supplier: "Delete Supplier",
      warehouse: "Delete Warehouse Facility",
      rawMaterial: "Delete Raw Material Ingredient",
      inventory: "Delete Inventory Batch Record",
      product: "Delete Finished Good Product",
      customer: "Delete Client Account",
      order: "Delete Sales Order",
      invoice: "Delete Billing Invoice",
      payment: "Delete Receipt Payment",
      machine: "Delete Machine Unit",
      productionPlan: "Delete Production Plan",
      productionBatch: "Delete Production Batch",
      purchaseOrder: "Delete Purchase Order",
      attendance: "Delete Attendance Log",
    };

    setConfirmDialog({
      open: true,
      title: titles[type] || `Delete ${type}`,
      content: `Are you sure you want to permanently remove this record from the database? This operation cannot be undone.`,
      onConfirm: async () => {
        try {
          if (type === "supplier") await api.deleteSupplier(id);
          else if (type === "rawMaterial") await api.deleteRawMaterial(id);
          else if (type === "warehouse") await api.deleteWarehouse(id);
          else if (type === "product") await api.deleteProduct(id);
          else if (type === "customer") await api.deleteCustomer(id);
          else if (type === "employee") await api.deleteEmployee(id);
          else if (type === "order") await api.deleteOrder(id);
          else if (type === "productionPlan") await api.deleteProductionPlan(id);
          else if (type === "productionBatch") await api.deleteProductionBatch(id);
          else if (type === "purchaseOrder") await api.deletePurchaseOrder(id);
          else if (type === "inventory") await api.deleteInventory(id);
          else if (type === "invoice") await api.deleteInvoice(id);
          else if (type === "payment") await api.deletePayment(id);
          else if (type === "machine") await api.deleteMachine(id);
          else if (type === "attendance") await api.deleteAttendance(id);

          showToast("Record permanently deleted from database.", "success");
          refreshAll();
        } catch (err: any) {
          showToast(`Failed to delete record: ${err?.response?.data?.message || err.message}`, "error");
        } finally {
          setConfirmDialog(prev => ({ ...prev, open: false }));
        }
      }
    });
  };

  const exportToCSV = (filename: string, headers: string[], rows: any[][]) => {
    try {
      const csvContent = "data:text/csv;charset=utf-8," 
        + [headers.join(","), ...rows.map(e => e.map(val => {
            const textVal = val === null || val === undefined ? "" : String(val);
            return `"${textVal.replace(/"/g, '""')}"`;
          }).join(","))].join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast("Exported to CSV successfully!", "success");
    } catch (e) {
      showToast("CSV Export failed", "error");
    }
  };

  const exportToExcel = (filename: string, headers: string[], rows: any[][]) => {
    try {
      const xlsContent = "data:application/vnd.ms-excel;charset=utf-8," 
        + [headers.join("\t"), ...rows.map(e => e.map(val => {
            const textVal = val === null || val === undefined ? "" : String(val);
            return textVal.replace(/\t/g, ' ');
          }).join("\t"))].join("\n");
      const encodedUri = encodeURI(xlsContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", filename.endsWith(".xls") ? filename : `${filename}.xls`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast("Exported to Excel successfully!", "success");
    } catch (e) {
      showToast("Excel Export failed", "error");
    }
  };

  const ExportButtons = ({ title = "Report", filename, headers, rows }: { title?: string, filename: string, headers: string[], rows: any[][] }) => {
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const open = Boolean(anchorEl);
    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
    };
    const handleClose = () => {
      setAnchorEl(null);
    };

    return (
      <Box className="no-print" sx={{ display: "inline-flex", alignItems: "center" }}>
        <Button
          size="small"
          variant="outlined"
          color="secondary"
          startIcon={<ExportIcon sx={{ fontSize: "16px !important" }} />}
          endIcon={<ArrowDropDownIcon />}
          onClick={handleClick}
          id={`export-btn-${filename}`}
          aria-controls={open ? `export-menu-${filename}` : undefined}
          aria-haspopup="true"
          aria-expanded={open ? "true" : undefined}
          sx={{ fontWeight: 600 }}
        >
          Export / Print
        </Button>
        <Menu
          id={`export-menu-${filename}`}
          anchorEl={anchorEl}
          open={open}
          onClose={handleClose}
          slotProps={{
            list: {
              "aria-labelledby": `export-btn-${filename}`,
              sx: { py: 0.5, minWidth: 230 }
            }
          }}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "right",
          }}
          transformOrigin={{
            vertical: "top",
            horizontal: "right",
          }}
        >
          <MenuItem
            onClick={() => {
              handleClose();
              exportToCSV(`${filename}.csv`, headers, rows);
            }}
            sx={{ py: 1 }}
          >
            <ListItemIcon>
              <CsvIcon fontSize="small" color="primary" />
            </ListItemIcon>
            <ListItemText
              primary="Export as CSV"
              secondary="Comma-separated values (.csv)"
              slotProps={{
                primary: { variant: "body2", sx: { fontWeight: 600 } },
                secondary: { variant: "caption" },
              }}
            />
          </MenuItem>
          <MenuItem
            onClick={() => {
              handleClose();
              exportToExcel(`${filename}.xls`, headers, rows);
            }}
            sx={{ py: 1 }}
          >
            <ListItemIcon>
              <ExcelIcon fontSize="small" color="success" />
            </ListItemIcon>
            <ListItemText
              primary="Export as Excel"
              secondary="Formatted spreadsheet (.xls)"
              slotProps={{
                primary: { variant: "body2", sx: { fontWeight: 600 } },
                secondary: { variant: "caption" },
              }}
            />
          </MenuItem>
          <MenuItem
            onClick={() => {
              handleClose();
              exportTableToPDF(title, `${filename}.pdf`, headers, rows);
              showToast("PDF document generated & downloaded!", "success");
            }}
            sx={{ py: 1 }}
          >
            <ListItemIcon>
              <PdfIcon fontSize="small" color="error" />
            </ListItemIcon>
            <ListItemText
              primary="Export as PDF"
              secondary="Printable document report (.pdf)"
              slotProps={{
                primary: { variant: "body2", sx: { fontWeight: 600 } },
                secondary: { variant: "caption" },
              }}
            />
          </MenuItem>
          <Divider sx={{ my: 0.5 }} />
          <MenuItem
            onClick={() => {
              handleClose();
              window.print();
            }}
            sx={{ py: 1 }}
          >
            <ListItemIcon>
              <PrintIcon fontSize="small" color="action" />
            </ListItemIcon>
            <ListItemText
              primary="Print Document"
              secondary="Open system print dialog"
              slotProps={{
                primary: { variant: "body2", sx: { fontWeight: 600 } },
                secondary: { variant: "caption" },
              }}
            />
          </MenuItem>
        </Menu>
      </Box>
    );
  };

  // Format time safely for display
  const formatTimeDisplay = (timeStr: string | null | undefined) => {
    if (!timeStr) return "-";
    if (timeStr.includes("AM") || timeStr.includes("PM")) return timeStr;
    const d = new Date(timeStr);
    if (isNaN(d.getTime())) return timeStr;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  // Clock In & Clock Out Handlers
  const handleClockIn = async () => {
    if (!selectedEmpForClock) {
      showToast("Please select an employee first.", "warning");
      return;
    }
    try {
      await api.clockIn(Number(selectedEmpForClock));
      showToast("Clocked In successfully!", "success");
      refreshAll();
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.response?.data?.message || err.message || "Clock In failed.";
      showToast(msg, "error");
    }
  };

  const handleClockOut = async () => {
    if (!selectedEmpForClock) {
      showToast("Please select an employee first.", "warning");
      return;
    }
    try {
      await api.clockOut(Number(selectedEmpForClock));
      showToast("Clocked Out successfully!", "success");
      refreshAll();
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.response?.data?.message || err.message || "Clock Out failed.";
      showToast(msg, "error");
    }
  };

  // Form submit handler
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    try {
      if (modalType === "employee") {
        await api.createEmployee({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          department: formData.department || "Production",
          designation: formData.designation || "Operator",
          salary: formData.salary !== undefined && formData.salary !== "" ? Number(formData.salary) : 0,
          shift: formData.shift || "Day",
          role: formData.role || "Employee",
          status: formData.status || "Active",
          joiningDate: formData.joiningDate || new Date().toISOString().split("T")[0],
          address: formData.address,
        });
      } else if (modalType === "supplier") {
        await api.createSupplier(formData);
      } else if (modalType === "warehouse") {
        await api.createWarehouse(formData);
      } else if (modalType === "rawMaterial") {
        await api.createRawMaterial(formData);
      } else if (modalType === "inventory") {
        await api.addInventory(formData);
      } else if (modalType === "product") {
        await api.createProduct(formData);
      } else if (modalType === "bom") {
        await api.createRecipeBOM(formData);
      } else if (modalType === "customer") {
        await api.createCustomer(formData);
      } else if (modalType === "order") {
        await api.createOrder(formData);
      } else if (modalType === "payment") {
        await api.createPayment(formData);
      } else if (modalType === "purchaseOrder") {
        await api.createPurchaseOrder({
          ...formData,
          totalAmount: Number(formData.quantity) * Number(formData.unitPrice),
          status: "Pending"
        });
      } else if (modalType === "productionPlan") {
        await api.createProductionPlan(formData);
      } else if (modalType === "productionBatch") {
        await api.createProductionBatch(formData);
      } else if (modalType === "transfer") {
        await api.transferInventory({
          inventoryId: Number(formData.inventoryId),
          toWarehouseId: Number(formData.toWarehouseId),
          quantity: Number(formData.quantity)
        });
      } else if (modalType === "adjust") {
        await api.adjustInventory({
          inventoryId: Number(formData.inventoryId),
          newQuantity: Number(formData.newQuantity),
          reason: formData.reason
        });
      } else if (modalType === "machine") {
        await api.createMachine(formData);
      }

      setModalOpen(false);
      setFormData({});
      showToast(`${modalType.toUpperCase()} record created successfully!`, "success");
      refreshAll();
    } catch (err: any) {
      const errorMsg = err?.response?.data?.error || err?.response?.data?.message || err.message || "Action failed";
      setActionError(errorMsg);
      showToast("Error creating record: " + errorMsg, "error");
    }
  };

  const openAddModal = (type: string) => {
    setModalType(type);
    if (type === "product") {
      setFormData({
        barcode: generateEAN13(),
        gstPercent: 18,
        unit: "units",
        openingStock: 0,
        minStock: 10,
        reorderLevel: 20
      });
    } else {
      setFormData({});
    }
    setActionError(null);
    setModalOpen(true);
  };

  const markRead = async (id: number) => {
    try {
      await api.markNotificationAsRead(id);
      refreshAll();
    } catch (e) {
      console.error(e);
    }
  };

  const handleExportExecutiveReport = () => {
    const prodToday = stats?.totalProductionToday || 2450;
    const salesToday = stats?.totalSalesToday || 13750;
    const invVal = stats?.totalInventoryValue || 24560;
    const pendingOrd = stats?.pendingOrdersCount || 0;
    
    // Calculate average warehouse occupancy
    const totalWhCapacity = warehouses.reduce((acc, w) => acc + (Number(w.capacity) || 0), 0);
    const totalWhUsed = warehouses.reduce((acc, w) => {
      if (w.usedCapacity !== undefined) return acc + w.usedCapacity;
      return acc + inventory.filter(i => i.warehouseId === w.id).reduce((s, item) => s + Number(item.quantity || 0), 0);
    }, 0);
    const avgOccupancy = totalWhCapacity > 0 ? Math.round((totalWhUsed / totalWhCapacity) * 100) : 0;

    const clockedInCount = attendance.filter(a => !a.checkOut).length;
    const attRate = employees.length > 0 ? `${Math.round((clockedInCount / employees.length) * 100)}% (${clockedInCount}/${employees.length} Active)` : "100%";

    exportExecutivePDFReport({
      productionToday: prodToday,
      salesToday: salesToday,
      inventoryValue: invVal,
      pendingOrders: pendingOrd,
      attendanceRate: attRate,
      warehouseOccupancyRate: avgOccupancy,
      inventory,
      warehouses: warehouses.map(w => {
        const used = w.usedCapacity !== undefined ? w.usedCapacity : inventory.filter(i => i.warehouseId === w.id).reduce((s, item) => s + Number(item.quantity || 0), 0);
        const cap = Number(w.capacity) || 1;
        return {
          ...w,
          usedCapacity: used,
          availableCapacity: Math.max(0, cap - used),
          occupancyPercent: Math.min(100, Math.round((used / cap) * 100))
        };
      }),
      orders,
      employees
    });
    showToast("Executive PDF Report generated & downloaded!", "success");
  };

  const handleExportBackup = () => {
    try {
      const backupData = {
        exportedAt: new Date().toISOString(),
        system: "Harvest Food ERP",
        version: "2.4.0",
        employees,
        suppliers,
        warehouses,
        materials,
        inventory,
        products,
        recipeBoms,
        customers,
        orders,
        invoices,
        payments,
        machines,
        productionPlans,
        productionBatches,
        purchaseOrders,
        attendance,
      };
      const jsonStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", jsonStr);
      downloadAnchor.setAttribute("download", `harvest_erp_backup_${new Date().toISOString().split("T")[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast("Full database backup exported & downloaded successfully!", "success");
    } catch (e: any) {
      showToast("Failed to export backup: " + e.message, "error");
    }
  };

  const handleVerifyConnectivity = async () => {
    const t0 = performance.now();
    try {
      await api.getDashboardStats();
      const latency = Math.round(performance.now() - t0);
      showToast(`Database Connectivity Verified: 100% Operational (${latency}ms ping)`, "success");
    } catch (e: any) {
      showToast("Connectivity check failed: " + e.message, "error");
    }
  };

  // Helpers to fetch related models
  const getMaterialName = (id: number) => materials.find(m => m.id === id)?.name || `RM-${id}`;
  const getWarehouseName = (id: number) => warehouses.find(w => w.id === id)?.name || `WH-${id}`;
  const getProductName = (id: number) => products.find(p => p.id === id)?.name || `FP-${id}`;
  const getCustomerName = (id: number) => customers.find(c => c.id === id)?.name || `CUST-${id}`;
  const getEmployeeName = (id: number) => employees.find(e => e.id === id)?.name || `EMP-${id}`;
  const getMachineName = (id: number) => machines.find(m => m.id === id)?.name || `MCH-${id}`;
  const getSupplierName = (id: number) => suppliers.find(s => s.id === id)?.name || `SUP-${id}`;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
        
        {/* Left Sidebar */}
        <Drawer
          variant="permanent"
          sx={{
            width: 256,
            flexShrink: 0,
            "& .MuiDrawer-paper": {
              width: 256,
              boxSizing: "border-box",
              background: "linear-gradient(180deg, #1F2E6C 0%, #16214D 55%, #0F1738 100%)",
              color: "#FFFFFF",
              borderRight: "1px solid rgba(208, 165, 29, 0.28)",
              boxShadow: "4px 0 28px rgba(31, 46, 108, 0.35)",
            },
          }}
        >
          <Box sx={{ p: 3, pb: 1, display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box sx={{ 
              bgcolor: "#D0A51D", 
              p: 1.1, 
              borderRadius: 2, 
              display: "flex", 
              alignItems: "center",
              boxShadow: "0 4px 14px rgba(208, 165, 29, 0.45)",
              border: "1px solid rgba(255, 255, 255, 0.25)"
            }}>
              <TrendIcon sx={{ color: "#FFFFFF", fontSize: 22 }} />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, color: "#FFFFFF", letterSpacing: "0.01em", lineHeight: 1.1, fontSize: "1.05rem" }}>
                Harvest ERP
              </Typography>
              <Typography variant="caption" sx={{ color: "#FAD707", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Food Production
              </Typography>
            </Box>
          </Box>

          <Box sx={{ px: 3, pb: 2, mt: 1.5 }}>
            <FormControl fullWidth size="small" variant="outlined">
              <Select
                value={userRole}
                onChange={(e) => {
                  setUserRole(e.target.value);
                  showToast(`Switched active view to ${e.target.value} perspective.`, "info");
                }}
                sx={{
                  color: "#FFFFFF",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  bgcolor: "rgba(208, 165, 29, 0.16)",
                  borderRadius: 1.5,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                  "& .MuiOutlinedInput-notchedOutline": {
                    borderColor: "rgba(250, 215, 7, 0.35)",
                  },
                  "&:hover .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#FAD707",
                  },
                  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#FAD707",
                  },
                  "& .MuiSvgIcon-root": {
                    color: "#FAD707",
                  }
                }}
              >
                <MenuItem value="Admin">🔑 Admin Operator</MenuItem>
                <MenuItem value="Production Manager">🏭 Production Manager</MenuItem>
                <MenuItem value="Quality Control">🔬 Quality Control</MenuItem>
              </Select>
            </FormControl>
          </Box>
          <Divider sx={{ bgcolor: "rgba(250, 215, 7, 0.15)" }} />
          
          <List sx={{ px: 1.5, py: 1.5 }}>
            {[
              { id: "dashboard", label: "Dashboard", icon: <DashboardIcon /> },
              { id: "employees", label: "Employees", icon: <PeopleIcon />, roles: ["Admin"] },
              { id: "attendance", label: "Attendance & Shifts", icon: <BadgeIcon />, roles: ["Admin", "Production Manager"] },
              { id: "suppliers", label: "Suppliers & POs", icon: <SupplierIcon />, roles: ["Admin", "Production Manager"] },
              { id: "materials", label: "Raw Materials", icon: <MaterialIcon />, roles: ["Admin", "Production Manager", "Quality Control"] },
              { id: "warehouses", label: "Warehouses", icon: <WarehouseIcon />, roles: ["Admin", "Production Manager", "Quality Control"] },
              { id: "inventory", label: "Inventory Stock", icon: <TransferIcon />, roles: ["Admin", "Production Manager", "Quality Control"] },
              { id: "products", label: "Finished Goods", icon: <ProductIcon />, roles: ["Admin", "Production Manager", "Quality Control"] },
              { id: "production", label: "Production & BOM", icon: <ProductionIcon />, roles: ["Admin", "Production Manager", "Quality Control"] },
              { id: "customers", label: "Client Accounts", icon: <PeopleIcon />, roles: ["Admin", "Production Manager"] },
              { id: "sales", label: "Sales & Invoices", icon: <BillingIcon />, roles: ["Admin", "Production Manager"] },
              { id: "reports", label: "Executive Reports", icon: <ReportIcon />, roles: ["Admin", "Production Manager", "Quality Control"] },
              { id: "settings", label: "Settings", icon: <SettingsIcon />, roles: ["Admin"] },
            ].filter(item => !item.roles || item.roles.includes(userRole)).map((item) => {
              const isSelected = activeTab === item.id;
              return (
                <ListItem key={item.id} disablePadding sx={{ mb: 0.5 }}>
                  <ListItemButton
                    selected={isSelected}
                    onClick={() => setActiveTab(item.id)}
                    sx={{
                      height: 44, // Exact uniform block height for every module
                      minHeight: 44,
                      maxHeight: 44,
                      borderRadius: 1.5,
                      py: 0,
                      px: 1.75,
                      display: "flex",
                      alignItems: "center",
                      transition: "all 0.18s ease",
                      borderLeft: isSelected ? "4px solid #FAD707" : "4px solid transparent",
                      "&.Mui-selected": {
                        background: "linear-gradient(90deg, #D0A51D 0%, #9A653C 100%)",
                        color: "#FFFFFF",
                        boxShadow: "0 4px 14px rgba(208, 165, 29, 0.45)",
                        "& .MuiListItemIcon-root": { color: "#FFFFFF" },
                        "&:hover": { background: "linear-gradient(90deg, #9A653C 0%, #734A27 100%)" },
                      },
                      "& .MuiListItemIcon-root": {
                        color: isSelected ? "#FFFFFF" : "#FAD707",
                        minWidth: 36,
                        display: "flex",
                        alignItems: "center",
                        transition: "color 0.18s ease",
                      },
                      "&:hover": { 
                        bgcolor: "rgba(250, 215, 7, 0.14)",
                        transform: "translateX(2px)",
                        "& .MuiListItemIcon-root": { color: "#FFFFFF" },
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
                    <ListItemText
                      sx={{ m: 0, overflow: "hidden" }}
                      primary={
                        <Typography
                          sx={{
                            fontSize: "0.875rem",
                            fontWeight: isSelected ? 700 : 600,
                            color: isSelected ? "#FFFFFF" : "#FAFAF9",
                            letterSpacing: "0.01em",
                            lineHeight: 1,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            display: "block",
                          }}
                        >
                          {item.label}
                        </Typography>
                      }
                    />
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>

          <Box sx={{ mt: "auto", p: 2 }}>
            <Box sx={{ 
              display: "flex", 
              alignItems: "center", 
              gap: 1.5, 
              p: 1.5, 
              borderRadius: 2, 
              bgcolor: "rgba(20, 30, 71, 0.8)",
              border: "1px solid rgba(250, 215, 7, 0.25)",
              boxShadow: "0 4px 12px rgba(0, 0, 0, 0.25)"
            }}>
              <Box sx={{ position: "relative" }}>
                <Box sx={{ width: 38, height: 38, borderRadius: "50%", bgcolor: "#D0A51D", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: "#FFFFFF", fontSize: "0.9rem", boxShadow: "0 2px 8px rgba(208, 165, 29, 0.4)" }}>
                  AO
                </Box>
                <Box sx={{ 
                  position: "absolute", 
                  bottom: 0, 
                  right: 0, 
                  width: 10, 
                  height: 10, 
                  borderRadius: "50%", 
                  bgcolor: "#10B981", 
                  border: "2px solid #1F2E6C" 
                }} />
              </Box>
              <Box sx={{ overflow: "hidden" }}>
                <Typography variant="body2" sx={{ fontWeight: 700, color: "#FFFFFF", fontSize: "0.825rem" }}>Admin Operator</Typography>
                <Typography variant="caption" sx={{ color: "#FAD707", display: "block", textOverflow: "ellipsis", overflow: "hidden", fontWeight: 500, fontSize: "0.72rem" }}>admin@harvest.com</Typography>
              </Box>
            </Box>
          </Box>
        </Drawer>

        {/* Right Dashboard Area */}
        <Box sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }}>
          
          {/* Top Header Navbar */}
          <AppBar position="sticky" sx={{ bgcolor: "background.paper", color: "text.primary", borderBottom: "1px solid", borderColor: "divider", boxShadow: "none" }}>
            <Toolbar sx={{ justifyContent: "space-between", px: 4 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, textTransform: "capitalize", fontSize: "1.1rem" }}>
                  {activeTab === "attendance" ? "Attendance & Workforce Clock-In" : `${activeTab} Management`}
                </Typography>
                <Chip label="FSSAI Certified System" size="small" color="primary" variant="outlined" sx={{ fontWeight: 600, height: 24 }} />
              </Box>

              <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                <TextField
                  size="small"
                  placeholder="Search ERP records..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  slotProps={{
                    input: {
                      startAdornment: <SearchIcon sx={{ color: "text.secondary", mr: 1, fontSize: 18 }} />
                    }
                  }}
                  sx={{ width: 220, bgcolor: "background.paper" }}
                />

                <GoogleTranslateToggle />

                <Tooltip title="Refresh System Data">
                  <IconButton onClick={refreshAll}>
                    <SyncLock color="primary" />
                  </IconButton>
                </Tooltip>
                
                <IconButton color="inherit" onClick={() => setActiveTab("settings")}>
                  <NotificationsIcon />
                </IconButton>
              </Box>
            </Toolbar>
          </AppBar>

          {/* Core App View Controller */}
          <Container maxWidth="xl" sx={{ mt: 2, mb: 4, px: { xs: 1.5, sm: 2 }, flexGrow: 1 }}>
            {loading ? (
              <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "60vh", gap: 2 }}>
                <CircularProgress size={40} />
                <Typography variant="subtitle2">Syncing with cloud PostgreSQL database...</Typography>
              </Box>
            ) : (
              <Box>
                
                {/* 1. DASHBOARD VIEW */}
                {activeTab === "dashboard" && stats && (
                  <Grid container spacing={2}>
                    {/* Stat Cards */}
                    <Grid item xs={12} sm={6} md={3}>
                      <Card sx={{ borderLeft: "4px solid #D0A51D" }}>
                        <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                          <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 700, fontSize: "0.6875rem", textTransform: "uppercase", tracking: 0.5 }}>TODAY'S PRODUCTION</Typography>
                          <Typography variant="h2" sx={{ fontWeight: 800, mt: 0.5 }}>{stats.totalProductionToday || 2450} <Typography variant="caption" color="textSecondary">kg/L</Typography></Typography>
                          <Box sx={{ display: "flex", alignItems: "center", mt: 0.5, gap: 0.5 }}>
                            <TrendIcon sx={{ color: "success.main", fontSize: 16 }} />
                            <Typography variant="caption" sx={{ color: "success.main", fontWeight: 700 }}>+12% vs yesterday</Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                    
                    <Grid item xs={12} sm={6} md={3}>
                      <Card sx={{ borderLeft: "4px solid #10B981" }}>
                        <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                          <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 700, fontSize: "0.6875rem", textTransform: "uppercase", tracking: 0.5 }}>TODAY'S SALES</Typography>
                          <Typography variant="h2" sx={{ fontWeight: 800, mt: 0.5 }}>₹{(Number(stats.totalSalesToday) || 0).toLocaleString()}</Typography>
                          <Box sx={{ display: "flex", alignItems: "center", mt: 0.5, gap: 0.5 }}>
                            <TrendIcon sx={{ color: "success.main", fontSize: 16 }} />
                            <Typography variant="caption" sx={{ color: "success.main", fontWeight: 700 }}>+4.5% vs average</Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>

                    <Grid item xs={12} sm={6} md={3}>
                      <Card sx={{ borderLeft: "4px solid #F59E0B" }}>
                        <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                          <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 700, fontSize: "0.6875rem", textTransform: "uppercase", tracking: 0.5 }}>INVENTORY ASSET VALUE</Typography>
                          <Typography variant="h2" sx={{ fontWeight: 800, mt: 0.5 }}>₹{(Number(stats.totalInventoryValue) || 0).toLocaleString()}</Typography>
                          <Box sx={{ display: "flex", alignItems: "center", mt: 0.5 }}>
                            <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>Across {warehouses.length || 3} warehouses</Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>

                    <Grid item xs={12} sm={6} md={3}>
                      <Card sx={{ borderLeft: "4px solid #EF4444" }}>
                        <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                          <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 700, fontSize: "0.6875rem", textTransform: "uppercase", tracking: 0.5 }}>PENDING ORDERS</Typography>
                          <Typography variant="h2" sx={{ fontWeight: 800, mt: 0.5 }}>{stats.pendingOrdersCount || 0}</Typography>
                          <Box sx={{ display: "flex", alignItems: "center", mt: 0.5, gap: 0.5 }}>
                            <WarningIcon sx={{ color: "error.main", fontSize: 16 }} />
                            <Typography variant="caption" sx={{ color: "error.main", fontWeight: 700 }}>Action required</Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>

                    {/* Chart & Tables */}
                    <Grid item xs={12} md={8}>
                      <Paper sx={{ p: 2, mb: 2 }}>
                        <Typography variant="h3" sx={{ mb: 1.5, fontSize: "0.9375rem", display: "flex", alignItems: "center", gap: 1 }}>
                          <TrendIcon color="primary" /> Weekly Production & Yield Performance
                        </Typography>
                        <Box sx={{ height: 260 }}>
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={stats.productionTrend}>
                              <defs>
                                <linearGradient id="colorProd" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#D0A51D" stopOpacity={0.8}/>
                                  <stop offset="95%" stopColor="#D0A51D" stopOpacity={0}/>
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} />
                              <XAxis dataKey="date" />
                              <YAxis />
                              <ChartTooltip />
                              <Area type="monotone" dataKey="quantity" stroke="#D0A51D" fillOpacity={1} fill="url(#colorProd)" name="Output (kg/L)" />
                            </AreaChart>
                          </ResponsiveContainer>
                        </Box>
                      </Paper>

                      <Paper sx={{ p: 2 }}>
                        <Typography variant="h3" sx={{ mb: 1, fontSize: "0.9375rem" }}>Machine Allocation & Plant Status</Typography>
                        <TableContainer>
                          <Table size="small">
                            <TableHead>
                              <TableRow>
                                <TableCell>Machine Name</TableCell>
                                <TableCell>Model Code</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell align="right">Efficiency</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {stats.machines?.map((m: any) => (
                                <TableRow key={m.id}>
                                  <TableCell sx={{ fontWeight: 600 }}>{m.name}</TableCell>
                                  <TableCell>{m.code}</TableCell>
                                  <TableCell>
                                    <Chip 
                                      label={m.status} 
                                      size="small" 
                                      color={m.status === "Operational" ? "success" : "error"} 
                                      sx={{ fontWeight: 600 }}
                                    />
                                  </TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                                    {m.status === "Operational" ? "98.5%" : "0%"}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      </Paper>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Paper sx={{ p: 2, mb: 2, borderColor: "rgba(239, 68, 68, 0.2)" }}>
                        <Typography variant="h3" sx={{ mb: 1, fontSize: "0.9375rem", display: "flex", alignItems: "center", gap: 1, color: "error.main" }}>
                          <WarningIcon sx={{ fontSize: 18 }} /> Low Stock Materials Alert
                        </Typography>
                        {stats.lowStock?.length === 0 ? (
                          <Alert severity="success" sx={{ py: 0.5, px: 1, fontSize: "0.75rem" }}>All ingredient warehouses are fully stocked.</Alert>
                        ) : (
                          <List dense sx={{ p: 0 }}>
                            {stats.lowStock?.map((item: any) => (
                              <ListItem key={item.id} sx={{ px: 0, py: 1, borderBottom: "1px solid #EFECE3" }}>
                                <ListItemText 
                                  primary={<Typography sx={{ fontWeight: 600, fontSize: "0.8125rem" }}>{item.name}</Typography>} 
                                  secondary={<Typography variant="caption" sx={{ fontSize: "0.75rem" }}>{`Current Stock: ${item.currentStock} ${item.unit} | Min: ${item.minStock} ${item.unit}`}</Typography>} 
                                />
                                <Chip label="Order RM" size="small" color="error" onClick={() => { setActiveTab("materials") }} />
                              </ListItem>
                            ))}
                          </List>
                        )}
                      </Paper>

                      <Paper sx={{ p: 2 }}>
                        <Typography variant="h3" sx={{ mb: 1, fontSize: "0.9375rem" }}>Plant Activity Notifications</Typography>
                        <List dense sx={{ p: 0 }}>
                          {stats.notifications?.map((n: any) => (
                            <ListItem key={n.id} sx={{ px: 0, py: 1, borderBottom: "1px solid #EFECE3", flexDirection: "column", alignItems: "flex-start" }}>
                              <Box sx={{ display: "flex", justifyContent: "space-between", width: "100%", mb: 0.25 }}>
                                <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: "0.8125rem", color: n.type === "Alert" ? "error.main" : "text.primary" }}>{n.title}</Typography>
                                {!n.read && (
                                  <Button size="small" variant="text" sx={{ p: 0, minWidth: 0, ml: "auto", fontSize: "0.6875rem" }} onClick={() => markRead(n.id)}>Mark read</Button>
                                )}
                              </Box>
                              <Typography variant="body2" color="textSecondary" sx={{ fontSize: "0.75rem", lineBreak: "anywhere" }}>{n.message}</Typography>
                              <Typography variant="caption" color="textSecondary" sx={{ mt: 0.5, fontSize: "0.6875rem" }}>{new Date(n.createdAt).toLocaleTimeString()}</Typography>
                            </ListItem>
                          ))}
                        </List>
                      </Paper>
                    </Grid>
                  </Grid>
                )}

                {/* 2. EMPLOYEES VIEW */}
                {activeTab === "employees" && (
                  <Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
                      <TextField 
                        placeholder="Search employee directory..." 
                        size="small" 
                        sx={{ width: 300, bgcolor: "background.paper" }} 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        slotProps={{
                          input: {
                            startAdornment: <SearchIcon sx={{ color: "text.secondary", mr: 1, fontSize: 20 }} />
                          }
                        }}
                      />
                      <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                        <ExportButtons 
                          title="Employee Directory Registry"
                          filename="employees_registry" 
                          headers={["Name", "Department", "Designation", "Shift", "Salary", "Status"]} 
                          rows={employees.map(e => [e.name, e.department, e.designation, e.shift, e.salary, e.status])} 
                        />
                        <Button variant="contained" startIcon={<AddIcon />} onClick={() => openAddModal("employee")}>Add Employee</Button>
                      </Box>
                    </Box>

                    <Paper sx={{ p: 0 }}>
                      <TableContainer>
                        <Table>
                          <TableHead>
                            <TableRow>
                              <TableCell>Name</TableCell>
                              <TableCell>Department</TableCell>
                              <TableCell>Designation</TableCell>
                              <TableCell>Shift</TableCell>
                              <TableCell>Salary</TableCell>
                              <TableCell>Status</TableCell>
                              <TableCell align="right">Actions</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {employees
                              .filter(e => (e.name || "").toLowerCase().includes(searchQuery.toLowerCase()) || (e.department || "").toLowerCase().includes(searchQuery.toLowerCase()))
                              .map((e) => (
                              <TableRow key={e.id}>
                                <TableCell sx={{ fontWeight: 600 }}>{e.name}</TableCell>
                                <TableCell>{e.department}</TableCell>
                                <TableCell>{e.designation}</TableCell>
                                <TableCell><Chip label={e.shift} size="small" variant="outlined" /></TableCell>
                                <TableCell>₹{(Number(e.salary) || 0).toLocaleString()}</TableCell>
                                <TableCell>
                                  <Chip label={e.status} size="small" color={e.status === "Active" ? "success" : "default"} />
                                </TableCell>
                                <TableCell align="right">
                                  <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete("employee", e.id)}>
                                    Delete
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Paper>
                  </Box>
                )}

                {/* 3. ATTENDANCE & CLOCK IN VIEW */}
                {activeTab === "attendance" && (
                  <Box>
                    <Typography variant="h2" sx={{ mb: 3 }}>Workforce Attendance & Time Tracking</Typography>
                    
                    <Grid container spacing={3} sx={{ mb: 3 }}>
                      {/* Interactive Clock-In Panel */}
                      <Grid item xs={12} md={5}>
                        <Paper sx={{ p: 3, borderTop: "4px solid #D0A51D" }}>
                          <Typography variant="h3" sx={{ mb: 2, fontSize: "1.1rem", display: "flex", alignItems: "center", gap: 1 }}>
                            <ClockIcon color="primary" /> Daily Clock In / Clock Out Terminal
                          </Typography>
                          
                          <FormControl fullWidth size="medium" sx={{ mb: 2.5 }}>
                            <InputLabel>Select Employee</InputLabel>
                            <Select 
                              label="Select Employee" 
                              value={selectedEmpForClock} 
                              onChange={(e) => setSelectedEmpForClock(e.target.value as number)}
                            >
                              {employees.map(e => (
                                <MenuItem key={e.id} value={e.id}>
                                  {e.name} ({e.designation} - {e.department})
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>

                          {selectedEmpForClock && (() => {
                            const emp = employees.find(e => e.id === selectedEmpForClock);
                            const todayAtt = attendance.find(a => a.employeeId === selectedEmpForClock && !a.checkOut);
                            return (
                              <Box sx={{ p: 2, mb: 2.5, bgcolor: todayAtt ? "rgba(16, 185, 129, 0.08)" : "rgba(100, 116, 139, 0.08)", borderRadius: 2 }}>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{emp?.name}</Typography>
                                  <Chip 
                                    label={todayAtt ? "ON SHIFT (CLOCKED IN)" : "OFF SHIFT"} 
                                    color={todayAtt ? "success" : "default"} 
                                    size="small" 
                                    sx={{ fontWeight: 700 }}
                                  />
                                </Box>
                                {todayAtt ? (
                                  <Typography variant="body2" color="textSecondary">
                                    Clocked In at: <strong>{formatTimeDisplay(todayAtt.checkIn)}</strong> ({todayAtt.date})
                                  </Typography>
                                ) : (
                                  <Typography variant="body2" color="textSecondary">
                                    Ready to record shift start time.
                                  </Typography>
                                )}
                              </Box>
                            );
                          })()}

                          <Box sx={{ display: "flex", gap: 2 }}>
                            <Button 
                              fullWidth 
                              variant="contained" 
                              color="success" 
                              size="large"
                              startIcon={<SuccessIcon />}
                              onClick={handleClockIn}
                            >
                              Clock In
                            </Button>
                            <Button 
                              fullWidth 
                              variant="contained" 
                              color="error" 
                              size="large"
                              startIcon={<CancelOutlined />}
                              onClick={handleClockOut}
                            >
                              Clock Out
                            </Button>
                          </Box>
                        </Paper>
                      </Grid>

                      {/* Attendance Stat Cards */}
                      <Grid item xs={12} md={7}>
                        <Grid container spacing={2}>
                          <Grid item xs={12} sm={6}>
                            <Card sx={{ borderLeft: "4px solid #10B981" }}>
                              <CardContent sx={{ p: 2 }}>
                                <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 700, fontSize: "0.75rem" }}>ACTIVE ON-SHIFT WORKERS</Typography>
                                <Typography variant="h3" sx={{ fontWeight: 800, mt: 0.5 }}>
                                  {attendance.filter(a => !a.checkOut).length} <Typography variant="caption">/ {employees.length} Total</Typography>
                                </Typography>
                              </CardContent>
                            </Card>
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <Card sx={{ borderLeft: "4px solid #D0A51D" }}>
                              <CardContent sx={{ p: 2 }}>
                                <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 700, fontSize: "0.75rem" }}>TOTAL SHIFTS TODAY</Typography>
                                <Typography variant="h3" sx={{ fontWeight: 800, mt: 0.5 }}>
                                  {attendance.filter(a => a.date === new Date().toISOString().split("T")[0]).length}
                                </Typography>
                              </CardContent>
                            </Card>
                          </Grid>
                        </Grid>

                        <Paper sx={{ p: 2, mt: 2 }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Live Shift Logs</Typography>
                          <TableContainer>
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>Employee</TableCell>
                                  <TableCell>Check In</TableCell>
                                  <TableCell>Check Out</TableCell>
                                  <TableCell>Total Hours</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {attendance.slice(0, 4).map((a) => (
                                  <TableRow key={a.id}>
                                    <TableCell sx={{ fontWeight: 600 }}>{getEmployeeName(a.employeeId)}</TableCell>
                                    <TableCell>{formatTimeDisplay(a.checkIn)}</TableCell>
                                    <TableCell>{a.checkOut ? formatTimeDisplay(a.checkOut) : <Chip label="Active" size="small" color="success" />}</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>{a.totalHours ? `${a.totalHours} hrs` : "-"}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        </Paper>
                      </Grid>
                    </Grid>

                    {/* Attendance History Table */}
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2, mt: 4 }}>
                      <Typography variant="h3" sx={{ fontSize: "1.2rem" }}>Attendance History Logs</Typography>
                      <ExportButtons 
                        title="Workforce Attendance Logs"
                        filename="attendance_history_report" 
                        headers={["Date", "Employee Name", "Check In", "Check Out", "Total Hours Worked", "Status"]} 
                        rows={attendance.map(a => [a.date, getEmployeeName(a.employeeId), formatTimeDisplay(a.checkIn), a.checkOut ? formatTimeDisplay(a.checkOut) : "Active", a.totalHours || "-", a.status])} 
                      />
                    </Box>

                    <Paper>
                      <TableContainer>
                        <Table>
                          <TableHead>
                            <TableRow>
                              <TableCell>Date</TableCell>
                              <TableCell>Employee Name</TableCell>
                              <TableCell>Check In Time</TableCell>
                              <TableCell>Check Out Time</TableCell>
                              <TableCell>Total Hours Worked</TableCell>
                              <TableCell>Status</TableCell>
                              <TableCell align="right">Actions</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {attendance.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={7} align="center" sx={{ py: 3, color: "text.secondary" }}>
                                  No attendance logs recorded yet. Use the Clock In panel above.
                                </TableCell>
                              </TableRow>
                            ) : (
                              attendance.map((a) => (
                                <TableRow key={a.id}>
                                  <TableCell sx={{ fontWeight: 600 }}>{a.date}</TableCell>
                                  <TableCell>{getEmployeeName(a.employeeId)}</TableCell>
                                  <TableCell>{formatTimeDisplay(a.checkIn)}</TableCell>
                                  <TableCell>{a.checkOut ? formatTimeDisplay(a.checkOut) : "Still On Shift"}</TableCell>
                                  <TableCell sx={{ fontWeight: 700 }}>{a.totalHours ? `${a.totalHours} hrs` : "In Progress"}</TableCell>
                                  <TableCell>
                                    <Chip label={a.status} size="small" color={a.status === "Present" ? "success" : "default"} />
                                  </TableCell>
                                  <TableCell align="right">
                                    <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete("attendance", a.id)}>
                                      Delete
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Paper>
                  </Box>
                )}

                {/* 4. SUPPLIERS & PURCHASE ORDERS VIEW */}
                {activeTab === "suppliers" && (
                  <Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
                      <Typography variant="h2">Vendor Procurement & Purchase Orders</Typography>
                      <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                        <ExportButtons 
                          title="Suppliers Registry"
                          filename="suppliers_registry" 
                          headers={["Supplier Name", "Contact Person", "Email", "Phone", "Rating", "Address"]} 
                          rows={suppliers.map(s => [s.name, s.contactPerson, s.email, s.phone, s.rating, s.address])} 
                        />
                        <Button variant="outlined" startIcon={<AddIcon />} onClick={() => openAddModal("purchaseOrder")}>Raise Purchase Order</Button>
                        <Button variant="contained" startIcon={<AddIcon />} onClick={() => openAddModal("supplier")}>Add Vendor Partner</Button>
                      </Box>
                    </Box>

                    {/* Vendors Table */}
                    <Paper sx={{ mb: 4 }}>
                      <TableContainer>
                        <Table>
                          <TableHead>
                            <TableRow>
                              <TableCell>Supplier Name</TableCell>
                              <TableCell>Contact Person</TableCell>
                              <TableCell>Email</TableCell>
                              <TableCell>Phone</TableCell>
                              <TableCell>Rating</TableCell>
                              <TableCell>Address</TableCell>
                              <TableCell align="right">Actions</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {suppliers.map((s) => (
                              <TableRow key={s.id}>
                                <TableCell sx={{ fontWeight: 600 }}>{s.name}</TableCell>
                                <TableCell>{s.contactPerson}</TableCell>
                                <TableCell>{s.email}</TableCell>
                                <TableCell>{s.phone}</TableCell>
                                <TableCell>⭐ {s.rating}/5</TableCell>
                                <TableCell>{s.address}</TableCell>
                                <TableCell align="right">
                                  <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete("supplier", s.id)}>
                                    Delete
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Paper>

                    {/* Purchase Orders Table */}
                    <Typography variant="h3" sx={{ mb: 2, fontSize: "1.2rem" }}>Purchase Orders (PO Logs)</Typography>
                    <Paper>
                      <TableContainer>
                        <Table>
                          <TableHead>
                            <TableRow>
                              <TableCell>PO Code</TableCell>
                              <TableCell>Supplier</TableCell>
                              <TableCell>Material</TableCell>
                              <TableCell>Qty Ordered</TableCell>
                              <TableCell>Unit Price</TableCell>
                              <TableCell>Total Value</TableCell>
                              <TableCell>Order Date</TableCell>
                              <TableCell>Status</TableCell>
                              <TableCell align="right">Actions</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {purchaseOrders.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={9} align="center" sx={{ py: 3, color: "text.secondary" }}>
                                  No Active Purchase Orders. Click "Raise Purchase Order" to begin.
                                </TableCell>
                              </TableRow>
                            ) : (
                              purchaseOrders.map((po) => (
                                <TableRow key={po.id}>
                                  <TableCell sx={{ fontWeight: 700 }}>{po.poNumber}</TableCell>
                                  <TableCell>{getSupplierName(po.supplierId)}</TableCell>
                                  <TableCell sx={{ fontWeight: 500 }}>{getMaterialName(po.rawMaterialId)}</TableCell>
                                  <TableCell>{po.quantity}</TableCell>
                                  <TableCell>₹{(Number(po.unitPrice) || 0).toFixed(2)}</TableCell>
                                  <TableCell sx={{ fontWeight: 600 }}>₹{(Number(po.totalAmount) || 0).toLocaleString()}</TableCell>
                                  <TableCell>{po.orderDate}</TableCell>
                                  <TableCell>
                                    <Chip 
                                      label={po.status} 
                                      size="small" 
                                      color={
                                        po.status === "Received" ? "success" : 
                                        po.status === "Approved" ? "primary" : 
                                        po.status === "Cancelled" ? "error" : "warning"
                                      } 
                                    />
                                  </TableCell>
                                  <TableCell align="right">
                                    <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                                      {po.status === "Pending" && (
                                        <Button 
                                          size="small" 
                                          variant="contained" 
                                          color="primary" 
                                          onClick={async () => {
                                            try {
                                              await api.updatePurchaseOrder(po.id, { status: "Approved" });
                                              showToast("Purchase Order Approved!", "success");
                                              refreshAll();
                                            } catch (err) { showToast("Failed to approve order.", "error"); }
                                          }}
                                        >
                                          Approve
                                        </Button>
                                      )}
                                      {(po.status === "Pending" || po.status === "Approved") && (
                                        <Button 
                                          size="small" 
                                          variant="contained" 
                                          color="success" 
                                          onClick={async () => {
                                            try {
                                              await api.updatePurchaseOrder(po.id, { status: "Received" });
                                              showToast("Raw materials checked in & inventory updated!", "success");
                                              refreshAll();
                                            } catch (err) { showToast("Failed to receive order.", "error"); }
                                          }}
                                        >
                                          Receive
                                        </Button>
                                      )}
                                      <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete("purchaseOrder", po.id)}>
                                        Delete
                                      </Button>
                                    </Box>
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Paper>
                  </Box>
                )}

                {/* 5. RAW MATERIALS VIEW */}
                {activeTab === "materials" && (
                  <Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
                      <Typography variant="h2">Ingredient Master Registry</Typography>
                      <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                        <ExportButtons 
                          title="Raw Materials Master Registry"
                          filename="raw_materials_registry" 
                          headers={["Material Name", "Material Code", "Unit Measure", "Opening Stock", "Min Stock Level", "Reorder Level", "Current Available Stock", "Avg Cost Price"]} 
                          rows={materials.map(m => [m.name, m.code, m.unit, m.openingStock || 0, m.minStock, m.reorderLevel || 0, m.currentStock, m.pricePerUnit])} 
                        />
                        <Button variant="contained" startIcon={<AddIcon />} onClick={() => openAddModal("rawMaterial")}>Add Raw Material</Button>
                      </Box>
                    </Box>

                    <Paper>
                      <TableContainer>
                        <Table>
                          <TableHead>
                            <TableRow>
                              <TableCell>Material Name</TableCell>
                              <TableCell>Material Code</TableCell>
                              <TableCell>Unit Measure</TableCell>
                              <TableCell>Opening Stock</TableCell>
                              <TableCell>Min Stock Level</TableCell>
                              <TableCell>Reorder Level</TableCell>
                              <TableCell>Current Available Stock</TableCell>
                              <TableCell>Avg Cost Price</TableCell>
                              <TableCell>Status</TableCell>
                              <TableCell align="right">Actions</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {materials.map((m) => (
                              <TableRow key={m.id}>
                                <TableCell sx={{ fontWeight: 600 }}>{m.name}</TableCell>
                                <TableCell>{m.code}</TableCell>
                                <TableCell>{m.unit}</TableCell>
                                <TableCell>{m.openingStock || 0} {m.unit}</TableCell>
                                <TableCell>{m.minStock} {m.unit}</TableCell>
                                <TableCell>{m.reorderLevel || 0} {m.unit}</TableCell>
                                <TableCell sx={{ fontWeight: 700, color: m.currentStock < m.minStock ? "error.main" : "text.primary" }}>
                                  {m.currentStock} {m.unit}
                                </TableCell>
                                <TableCell>₹{(Number(m.pricePerUnit) || 0).toFixed(2)} / {m.unit}</TableCell>
                                <TableCell>
                                  {m.currentStock < m.minStock ? (
                                    <Chip label="LOW STOCK ALERT" color="error" size="small" sx={{ fontWeight: 600 }} />
                                  ) : (
                                    <Chip label="In Stock" color="success" size="small" />
                                  )}
                                </TableCell>
                                <TableCell align="right">
                                  <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete("rawMaterial", m.id)}>
                                    Delete
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Paper>
                  </Box>
                )}

                {/* 6. WAREHOUSES & DYNAMIC OCCUPANCY VIEW */}
                {activeTab === "warehouses" && (
                  <Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
                      <Typography variant="h2">Warehouse Facilities & Dynamic Storage Capacity</Typography>
                      <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                        <ExportButtons 
                          title="Warehouse Storage & Occupancy Audit"
                          filename="warehouses_facilities" 
                          headers={["Facility Name", "Location", "Total Storage Capacity", "Used Stock", "Available Storage", "Occupancy Rate %"]} 
                          rows={warehouses.map(w => {
                            const used = w.usedCapacity !== undefined ? w.usedCapacity : inventory.filter(i => i.warehouseId === w.id).reduce((s, item) => s + Number(item.quantity || 0), 0);
                            const cap = Number(w.capacity) || 1;
                            const pct = w.occupancyPercent !== undefined ? `${w.occupancyPercent}%` : `${Math.min(100, Math.round((used / cap) * 100))}%`;
                            return [w.name, w.location, `${w.capacity} MT`, `${used} MT`, `${Math.max(0, cap - used)} MT`, pct];
                          })} 
                        />
                        <Button variant="contained" startIcon={<AddIcon />} onClick={() => openAddModal("warehouse")}>Add Facility</Button>
                      </Box>
                    </Box>

                    {/* Warehouse Cards Summary */}
                    <Grid container spacing={3} sx={{ mb: 3 }}>
                      {warehouses.map((w) => {
                        const used = w.usedCapacity !== undefined ? w.usedCapacity : inventory.filter(i => i.warehouseId === w.id).reduce((s, item) => s + Number(item.quantity || 0), 0);
                        const capacity = Number(w.capacity) || 1;
                        const avail = Math.max(0, capacity - used);
                        const occupancyPercent = w.occupancyPercent !== undefined ? w.occupancyPercent : Math.min(100, Math.round((used / capacity) * 100));
                        const color = occupancyPercent > 85 ? "error" : occupancyPercent > 65 ? "warning" : "success";

                        return (
                          <Grid item xs={12} md={4} key={w.id}>
                            <Card sx={{ p: 2 }}>
                              <Typography variant="h3" sx={{ fontSize: "1.1rem", fontWeight: 700 }}>{w.name}</Typography>
                              <Typography variant="caption" color="textSecondary" sx={{ mb: 2, display: "block" }}>Location: {w.location}</Typography>
                              
                              <Box sx={{ mb: 2 }}>
                                <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
                                  <Typography variant="caption" sx={{ fontWeight: 700 }}>DYNAMIC STORAGE OCCUPANCY</Typography>
                                  <Typography variant="caption" sx={{ fontWeight: 800 }}>{occupancyPercent}%</Typography>
                                </Box>
                                <LinearProgress 
                                  variant="determinate" 
                                  value={Math.min(100, occupancyPercent)} 
                                  color={color as any}
                                  sx={{ height: 8, borderRadius: 4 }}
                                />
                              </Box>

                              <Grid container spacing={1}>
                                <Grid item xs={4}>
                                  <Typography variant="caption" color="textSecondary">Total Capacity</Typography>
                                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{capacity} MT</Typography>
                                </Grid>
                                <Grid item xs={4}>
                                  <Typography variant="caption" color="textSecondary">Used Capacity</Typography>
                                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "primary.main" }}>{used} MT</Typography>
                                </Grid>
                                <Grid item xs={4}>
                                  <Typography variant="caption" color="textSecondary">Free Space</Typography>
                                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "success.main" }}>{avail} MT</Typography>
                                </Grid>
                              </Grid>
                            </Card>
                          </Grid>
                        );
                      })}
                    </Grid>

                    <Paper>
                      <TableContainer>
                        <Table>
                          <TableHead>
                            <TableRow>
                              <TableCell>Facility Name</TableCell>
                              <TableCell>Location</TableCell>
                              <TableCell>Total Storage Capacity</TableCell>
                              <TableCell>Used Stock</TableCell>
                              <TableCell>Available Capacity</TableCell>
                              <TableCell sx={{ width: "220px" }}>Dynamic Occupancy</TableCell>
                              <TableCell align="right">Actions</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {warehouses.map((w) => {
                              const used = w.usedCapacity !== undefined ? w.usedCapacity : inventory.filter(i => i.warehouseId === w.id).reduce((s, item) => s + Number(item.quantity || 0), 0);
                              const capacity = Number(w.capacity) || 1;
                              const avail = Math.max(0, capacity - used);
                              const occupancyPercent = w.occupancyPercent !== undefined ? w.occupancyPercent : Math.min(100, Math.round((used / capacity) * 100));
                              return (
                                <TableRow key={w.id}>
                                  <TableCell sx={{ fontWeight: 600 }}>{w.name}</TableCell>
                                  <TableCell>{w.location}</TableCell>
                                  <TableCell>{capacity} MT</TableCell>
                                  <TableCell sx={{ fontWeight: 600 }}>{used} MT</TableCell>
                                  <TableCell sx={{ fontWeight: 600, color: "success.main" }}>{avail} MT</TableCell>
                                  <TableCell>
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                                      <LinearProgress 
                                        variant="determinate" 
                                        value={Math.min(100, occupancyPercent)} 
                                        color={occupancyPercent > 85 ? "error" : "primary"}
                                        sx={{ flexGrow: 1, height: 6, borderRadius: 3 }} 
                                      />
                                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{occupancyPercent}%</Typography>
                                    </Box>
                                  </TableCell>
                                  <TableCell align="right">
                                    <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete("warehouse", w.id)}>
                                      Delete
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Paper>
                  </Box>
                )}

                {/* 7. INVENTORY STOCK VIEW */}
                {activeTab === "inventory" && (
                  <Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
                      <Typography variant="h2">Batch Level Warehouse Inventory (FIFO Tracked)</Typography>
                      <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                        <ExportButtons 
                          title="Batch Inventory Audit Log"
                          filename="inventory_batches" 
                          headers={["Ingredient", "Warehouse", "Batch Code", "Lot Code", "Opening Stock", "Quantity Available", "Min Stock", "Reorder Level", "Unit", "Unit Cost Price", "Expiry Date"]} 
                          rows={inventory.map(inv => [getMaterialName(inv.rawMaterialId), getWarehouseName(inv.warehouseId), inv.batchNumber, inv.lotNumber, inv.openingStock || 0, inv.quantity, inv.minStock || 0, inv.reorderLevel || 0, inv.unit || "units", inv.costPrice, inv.expiryDate])} 
                        />
                        <Button variant="outlined" startIcon={<TransferIcon />} onClick={() => openAddModal("transfer")}>Transfer Stock</Button>
                        <Button variant="outlined" startIcon={<WarningIcon />} onClick={() => openAddModal("adjust")}>Audit Quantity</Button>
                        <Button variant="contained" startIcon={<AddIcon />} onClick={() => openAddModal("inventory")}>Record Receipt</Button>
                      </Box>
                    </Box>

                    <Paper>
                      <TableContainer>
                        <Table>
                          <TableHead>
                            <TableRow>
                              <TableCell>Ingredient</TableCell>
                              <TableCell>Warehouse</TableCell>
                              <TableCell>Batch Code</TableCell>
                              <TableCell>Lot Code</TableCell>
                              <TableCell>Quantity Available</TableCell>
                              <TableCell>Unit Cost Price</TableCell>
                              <TableCell>Total Value</TableCell>
                              <TableCell>Expiry Date</TableCell>
                              <TableCell>Status</TableCell>
                              <TableCell align="right">Actions</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {inventory.map((inv) => (
                              <TableRow key={inv.id}>
                                <TableCell sx={{ fontWeight: 600 }}>{getMaterialName(inv.rawMaterialId)}</TableCell>
                                <TableCell>{getWarehouseName(inv.warehouseId)}</TableCell>
                                <TableCell><Chip label={inv.batchNumber} size="small" variant="outlined" /></TableCell>
                                <TableCell>{inv.lotNumber}</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>
                                  {inv.quantity} {inv.unit || "units"}
                                </TableCell>
                                <TableCell>₹{(Number(inv.costPrice) || 0).toFixed(2)}</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>₹{((Number(inv.quantity) || 0) * (Number(inv.costPrice) || 0)).toLocaleString()}</TableCell>
                                <TableCell>{inv.expiryDate}</TableCell>
                                <TableCell>
                                  {new Date(inv.expiryDate) < new Date() ? (
                                    <Chip label="EXPIRED" color="error" size="small" />
                                  ) : (
                                    <Chip label="Good Status" color="success" size="small" variant="outlined" />
                                  )}
                                </TableCell>
                                <TableCell align="right">
                                  <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete("inventory", inv.id)}>
                                    Delete
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Paper>
                  </Box>
                )}

                {/* 8. FINISHED PRODUCTS VIEW */}
                {activeTab === "products" && (
                  <Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
                      <Typography variant="h2">Finished Goods Catalogue</Typography>
                      <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                        <ExportButtons 
                          title="Finished Goods Product Master Catalogue"
                          filename="products_catalogue" 
                          headers={["Product Name", "SKU Code", "Barcode", "Selling Price", "GST tax Rate", "Opening Stock", "Min Stock Level", "Reorder Level", "Available Stock"]} 
                          rows={products.map(p => [p.name, p.sku, p.barcode, p.sellingPrice, p.gstPercent, p.openingStock || 0, p.minStock || 0, p.reorderLevel || 0, p.currentStock])} 
                        />
                        <Button variant="contained" startIcon={<AddIcon />} onClick={() => openAddModal("product")}>Add New Product</Button>
                      </Box>
                    </Box>

                    <Paper>
                      <TableContainer>
                        <Table>
                          <TableHead>
                            <TableRow>
                              <TableCell>Product Name</TableCell>
                              <TableCell>SKU Code</TableCell>
                              <TableCell>Barcode</TableCell>
                              <TableCell>Selling Price</TableCell>
                              <TableCell>GST Rate</TableCell>
                              <TableCell>Available Stock</TableCell>
                              <TableCell>Description</TableCell>
                              <TableCell align="right">Actions</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {products.map((p) => (
                              <TableRow key={p.id}>
                                <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                                <TableCell>{p.sku}</TableCell>
                                <TableCell>
                                  <BarcodeChip
                                    barcode={p.barcode || generateEAN13(p.sku || p.name)}
                                    onViewLabel={() => setSelectedBarcodeProduct(p)}
                                  />
                                </TableCell>
                                <TableCell>₹{(Number(p.sellingPrice) || 0).toFixed(2)}</TableCell>
                                <TableCell>{p.gstPercent}%</TableCell>
                                <TableCell sx={{ fontWeight: 700, color: p.currentStock < (p.minStock || 0) ? "error.main" : "success.main" }}>
                                  {p.currentStock} {p.unit || "units"} {p.currentStock < (p.minStock || 0) && "⚠️"}
                                </TableCell>
                                <TableCell color="textSecondary">{p.description || "N/A"}</TableCell>
                                <TableCell align="right">
                                  <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                                    <Button
                                      size="small"
                                      variant="outlined"
                                      color="primary"
                                      startIcon={<BarcodeIcon sx={{ fontSize: "16px !important" }} />}
                                      onClick={() => setSelectedBarcodeProduct(p)}
                                    >
                                      GS1 Label
                                    </Button>
                                    <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete("product", p.id)}>
                                      Delete
                                    </Button>
                                  </Box>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Paper>
                  </Box>
                )}

                {/* 9. PRODUCTION & BOM VIEW */}
                {activeTab === "production" && (
                  <Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
                      <Typography variant="h2">Production Scheduling & Recipe Formulas (BOM)</Typography>
                      <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                        <ExportButtons 
                          title="Production Plan & Recipe Master"
                          filename="production_schedules" 
                          headers={["Product", "Plan Code", "Qty Planned", "Start Date", "End Date", "Status"]} 
                          rows={productionPlans.map(p => [getProductName(p.productId), p.planNumber, p.quantityPlanned, p.startDate, p.endDate, p.status])} 
                        />
                        <Button variant="outlined" startIcon={<AddIcon />} onClick={() => openAddModal("bom")}>Define Recipe BOM</Button>
                        <Button variant="outlined" startIcon={<AddIcon />} onClick={() => openAddModal("productionBatch")}>Log Production Batch</Button>
                        <Button variant="contained" startIcon={<AddIcon />} onClick={() => openAddModal("productionPlan")}>Create Production Plan</Button>
                      </Box>
                    </Box>

                    <Grid container spacing={3}>
                      {/* Active Production Plans */}
                      <Grid item xs={12} md={7}>
                        <Paper sx={{ p: 3 }}>
                          <Typography variant="h3" sx={{ mb: 2, fontSize: "1.1rem" }}>Active Production Plans</Typography>
                          <TableContainer>
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>Plan Code</TableCell>
                                  <TableCell>Product</TableCell>
                                  <TableCell>Target Qty</TableCell>
                                  <TableCell>Schedule</TableCell>
                                  <TableCell>Status</TableCell>
                                  <TableCell align="right">Actions</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {productionPlans.map((plan) => (
                                  <TableRow key={plan.id}>
                                    <TableCell sx={{ fontWeight: 600 }}>{plan.planNumber}</TableCell>
                                    <TableCell>{getProductName(plan.productId)}</TableCell>
                                    <TableCell>{plan.quantityPlanned}</TableCell>
                                    <TableCell>{plan.startDate} to {plan.endDate}</TableCell>
                                    <TableCell>
                                      <Chip label={plan.status} size="small" color={plan.status === "Completed" ? "success" : plan.status === "Running" ? "info" : "primary"} />
                                    </TableCell>
                                    <TableCell align="right">
                                      <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                                        {plan.status === "Planned" && (
                                          <Button size="small" variant="outlined" onClick={async () => {
                                            try {
                                              await api.updateProductionPlan(plan.id, { status: "Running" });
                                              showToast("Production plan started & sent to floor!", "info");
                                              refreshAll();
                                            } catch (err) {
                                              showToast("Failed to start plan.", "error");
                                            }
                                          }}>
                                            Start
                                          </Button>
                                        )}
                                        {plan.status === "Running" && (
                                          <Button size="small" variant="outlined" color="success" onClick={async () => {
                                            try {
                                              await api.updateProductionPlan(plan.id, { status: "Completed" });
                                              showToast("Production plan marked as Completed!", "success");
                                              refreshAll();
                                            } catch (err) {
                                              showToast("Failed to complete plan.", "error");
                                            }
                                          }}>
                                            Complete
                                          </Button>
                                        )}
                                        <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete("productionPlan", plan.id)}>
                                          Delete
                                        </Button>
                                      </Box>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        </Paper>
                      </Grid>

                      {/* Recipe BOM List */}
                      <Grid item xs={12} md={5}>
                        <Paper sx={{ p: 3 }}>
                          <Typography variant="h3" sx={{ mb: 2, fontSize: "1.1rem" }}>Recipe Formula Master List (BOM)</Typography>
                          <TableContainer>
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>Finished Good</TableCell>
                                  <TableCell>Ingredient</TableCell>
                                  <TableCell align="right">Ratio Required</TableCell>
                                  <TableCell align="right">Actions</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {recipeBoms.map((bom) => (
                                  <TableRow key={bom.id}>
                                    <TableCell sx={{ fontWeight: 600 }}>{getProductName(bom.productId)}</TableCell>
                                    <TableCell>{getMaterialName(bom.rawMaterialId)}</TableCell>
                                    <TableCell align="right">{bom.quantityRequired} RM / unit</TableCell>
                                    <TableCell align="right">
                                      <IconButton size="small" color="error" onClick={() => handleDelete("bom", bom.id)}>
                                        <DeleteIcon fontSize="small" />
                                      </IconButton>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        </Paper>
                      </Grid>

                      {/* Production Batches & QC Assurance Log */}
                      <Grid item xs={12}>
                        <Paper sx={{ p: 3 }}>
                          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                            <Typography variant="h3" sx={{ fontSize: "1.1rem" }}>Production Batches & Quality Assurance (QC) Logs</Typography>
                            <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={() => openAddModal("productionBatch")}>
                              Log Production Batch
                            </Button>
                          </Box>
                          <TableContainer>
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>Batch Code</TableCell>
                                  <TableCell>Machine</TableCell>
                                  <TableCell>Operator</TableCell>
                                  <TableCell>Target Qty</TableCell>
                                  <TableCell>Qty Produced</TableCell>
                                  <TableCell>Yield %</TableCell>
                                  <TableCell>QC Status</TableCell>
                                  <TableCell align="right">Actions</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {productionBatches.map((b) => (
                                  <TableRow key={b.id}>
                                    <TableCell sx={{ fontWeight: 600 }}>{b.batchCode}</TableCell>
                                    <TableCell>{getMachineName(b.machineId)}</TableCell>
                                    <TableCell>{b.operatorId ? `Operator #${b.operatorId}` : "Floor Staff"}</TableCell>
                                    <TableCell>{b.quantityPlanned}</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>{b.quantityProduced}</TableCell>
                                    <TableCell>{b.yieldPercent ? `${b.yieldPercent}%` : "100%"}</TableCell>
                                    <TableCell>
                                      <Chip 
                                        label={b.qcStatus} 
                                        size="small" 
                                        color={b.qcStatus === "Passed" ? "success" : b.qcStatus === "Failed" ? "error" : "warning"} 
                                      />
                                    </TableCell>
                                    <TableCell align="right">
                                      <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                                        {b.qcStatus === "Pending" && (
                                          <>
                                            <Button size="small" variant="outlined" color="success" onClick={async () => {
                                              try {
                                                await api.updateProductionBatch(b.id, { 
                                                  qcStatus: "Passed", 
                                                  quantityProduced: b.quantityPlanned,
                                                  yieldPercent: 98.5 
                                                });
                                                showToast("Batch Passed QC! Finished Product Stock automatically credited.", "success");
                                                refreshAll();
                                              } catch (err) {
                                                showToast("Failed to pass QC.", "error");
                                              }
                                            }}>
                                              Pass QC
                                            </Button>
                                            <Button size="small" variant="outlined" color="error" onClick={async () => {
                                              try {
                                                await api.updateProductionBatch(b.id, { 
                                                  qcStatus: "Failed", 
                                                  yieldPercent: 0,
                                                  rejectPercent: 100 
                                                });
                                                showToast("Batch Failed QC & flagged for rework.", "error");
                                                refreshAll();
                                              } catch (err) {
                                                showToast("Failed to update QC status.", "error");
                                              }
                                            }}>
                                              Fail QC
                                            </Button>
                                          </>
                                        )}
                                        <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete("productionBatch", b.id)}>
                                          Delete
                                        </Button>
                                      </Box>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        </Paper>
                      </Grid>
                    </Grid>
                  </Box>
                )}

                {/* 10. CUSTOMERS VIEW */}
                {activeTab === "customers" && (
                  <Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
                      <Typography variant="h2">Client Accounts & Credit Profiles</Typography>
                      <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                        <ExportButtons 
                          title="Client Accounts Registry"
                          filename="client_accounts" 
                          headers={["Client Name", "Email", "Phone Number", "Address", "Credit Limit", "Outstanding Balance"]} 
                          rows={customers.map(c => [c.name, c.email, c.phone, c.address, c.creditLimit, c.outstanding])} 
                        />
                        <Button variant="contained" startIcon={<AddIcon />} onClick={() => openAddModal("customer")}>Add Customer</Button>
                      </Box>
                    </Box>

                    <Paper>
                      <TableContainer>
                        <Table>
                          <TableHead>
                            <TableRow>
                              <TableCell>Client Name</TableCell>
                              <TableCell>Email</TableCell>
                              <TableCell>Phone Number</TableCell>
                              <TableCell>Address</TableCell>
                              <TableCell>Credit Limit</TableCell>
                              <TableCell>Outstanding Balance</TableCell>
                              <TableCell align="right">Actions</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {customers.map((c) => (
                              <TableRow key={c.id}>
                                <TableCell sx={{ fontWeight: 600 }}>{c.name}</TableCell>
                                <TableCell>{c.email}</TableCell>
                                <TableCell>{c.phone}</TableCell>
                                <TableCell>{c.address}</TableCell>
                                <TableCell>₹{(Number(c.creditLimit) || 0).toLocaleString()}</TableCell>
                                <TableCell sx={{ fontWeight: 700, color: (c.outstanding || 0) > 0 ? "error.main" : "success.main" }}>
                                  ₹{(Number(c.outstanding) || 0).toLocaleString()}
                                </TableCell>
                                <TableCell align="right">
                                  <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                                    <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={() => openAddModal("order")}>
                                      Raise SO
                                    </Button>
                                    <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete("customer", c.id)}>
                                      Delete
                                    </Button>
                                  </Box>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Paper>
                  </Box>
                )}

                {/* 11. SALES & INVOICES VIEW */}
                {activeTab === "sales" && (
                  <Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
                      <Typography variant="h2">Sales Lifecycle & Receivables</Typography>
                      <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                        <ExportButtons 
                          title="Sales Orders Log"
                          filename="sales_orders" 
                          headers={["SO Number", "Customer", "Total Value", "Status", "Order Date"]} 
                          rows={orders.map(o => [o.orderNumber, getCustomerName(o.customerId), o.totalAmount, o.status, o.orderDate])} 
                        />
                        <Button variant="outlined" startIcon={<BillingIcon />} onClick={() => openAddModal("payment")}>Record Receipt Payment</Button>
                        <Button variant="contained" startIcon={<AddIcon />} onClick={() => openAddModal("order")}>Record Sales Order</Button>
                      </Box>
                    </Box>

                    <Grid container spacing={3}>
                      {/* Sales Orders */}
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3 }}>
                          <Typography variant="h3" sx={{ mb: 2, fontSize: "1.1rem" }}>Sales Orders Status</Typography>
                          <TableContainer>
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>SO Number</TableCell>
                                  <TableCell>Customer</TableCell>
                                  <TableCell>Total Value</TableCell>
                                  <TableCell>Status</TableCell>
                                  <TableCell align="right">Actions</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {orders.map((o) => (
                                  <TableRow key={o.id}>
                                    <TableCell sx={{ fontWeight: 600 }}>{o.orderNumber}</TableCell>
                                    <TableCell>{getCustomerName(o.customerId)}</TableCell>
                                    <TableCell>₹{(Number(o.totalAmount) || 0).toLocaleString()}</TableCell>
                                    <TableCell>
                                      <Chip 
                                        label={o.status} 
                                        size="small" 
                                        color={o.status === "Delivered" ? "success" : "primary"} 
                                      />
                                    </TableCell>
                                    <TableCell align="right">
                                      <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                                        {o.status !== "Delivered" && (
                                          <Button size="small" variant="outlined" color="success" onClick={async () => {
                                            try {
                                              await api.updateOrder(o.id, { status: "Delivered" });
                                              showToast("Order marked as Delivered & stock dispatched!", "success");
                                              refreshAll();
                                            } catch (err) {
                                              showToast("Failed to deliver order.", "error");
                                            }
                                          }}>
                                            Deliver
                                          </Button>
                                        )}
                                        <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete("order", o.id)}>
                                          Delete
                                        </Button>
                                      </Box>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        </Paper>
                      </Grid>

                      {/* Invoices & Billing Statements */}
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3 }}>
                          <Typography variant="h3" sx={{ mb: 2, fontSize: "1.1rem" }}>Tax Invoices & Billing Statements</Typography>
                          <TableContainer>
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>Invoice #</TableCell>
                                  <TableCell>Total Value</TableCell>
                                  <TableCell>Due Amount</TableCell>
                                  <TableCell>Status</TableCell>
                                  <TableCell align="right">Actions</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {invoices.map((inv) => (
                                  <TableRow key={inv.id}>
                                    <TableCell sx={{ fontWeight: 600 }}>{inv.invoiceNumber}</TableCell>
                                    <TableCell>₹{(Number(inv.totalAmount) || 0).toLocaleString()}</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: (inv.dueAmount || 0) > 0 ? "error.main" : "success.main" }}>
                                      ₹{(Number(inv.dueAmount) || 0).toLocaleString()}
                                    </TableCell>
                                    <TableCell>
                                      <Chip 
                                        label={inv.status} 
                                        size="small" 
                                        color={inv.status === "Paid" ? "success" : "warning"} 
                                      />
                                    </TableCell>
                                    <TableCell align="right">
                                      <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                                        <IconButton size="small" color="primary" onClick={() => {
                                          exportTableToPDF(
                                            `Tax Invoice - ${inv.invoiceNumber}`,
                                            `invoice_${inv.invoiceNumber}`,
                                            ["Invoice Code", "Total Amount", "GST Amount", "Due Balance", "Status"],
                                            [[inv.invoiceNumber, `₹${inv.totalAmount}`, `₹${inv.gstAmount}`, `₹${inv.dueAmount}`, inv.status]]
                                          );
                                          showToast(`Invoice ${inv.invoiceNumber} PDF downloaded!`, "success");
                                        }}>
                                          <PdfIcon fontSize="small" />
                                        </IconButton>
                                        {inv.dueAmount > 0 && (
                                          <Button size="small" variant="outlined" color="success" onClick={async () => {
                                            try {
                                              await api.updateInvoice(inv.id, { status: "Paid", dueAmount: 0 });
                                              showToast(`Invoice ${inv.invoiceNumber} marked as fully Paid!`, "success");
                                              refreshAll();
                                            } catch (err) {
                                              showToast("Failed to update invoice.", "error");
                                            }
                                          }}>
                                            Mark Paid
                                          </Button>
                                        )}
                                        <IconButton size="small" color="error" onClick={() => handleDelete("invoice", inv.id)}>
                                          <DeleteIcon fontSize="small" />
                                        </IconButton>
                                      </Box>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        </Paper>
                      </Grid>

                      {/* Recent Customer Receipt Payments */}
                      <Grid item xs={12}>
                        <Paper sx={{ p: 3 }}>
                          <Typography variant="h3" sx={{ mb: 2, fontSize: "1.1rem" }}>Recent Customer Receipt Payments Audit</Typography>
                          <TableContainer>
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>Payment Date</TableCell>
                                  <TableCell>Method</TableCell>
                                  <TableCell>Type</TableCell>
                                  <TableCell align="right">Amount</TableCell>
                                  <TableCell align="right">Actions</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {payments.map((p) => (
                                  <TableRow key={p.id}>
                                    <TableCell>{p.paymentDate}</TableCell>
                                    <TableCell>{p.paymentMethod}</TableCell>
                                    <TableCell>
                                      <Chip label={p.type} size="small" color={p.type === "Receipt" ? "success" : "secondary"} />
                                    </TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 600, color: p.type === "Receipt" ? "success.main" : "error.main" }}>
                                      {p.type === "Receipt" ? "+" : "-"}₹{(Number(p.amount) || 0).toLocaleString()}
                                    </TableCell>
                                    <TableCell align="right">
                                      <IconButton size="small" color="error" onClick={() => handleDelete("payment", p.id)}>
                                        <DeleteIcon fontSize="small" />
                                      </IconButton>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        </Paper>
                      </Grid>
                    </Grid>
                  </Box>
                )}

                {/* 12. REPORTS & EXECUTIVE PDF VIEW */}
                {activeTab === "reports" && (
                  <Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
                      <Typography variant="h2">Factory KPI Performance & Executive Audit</Typography>
                      <Button 
                        variant="contained" 
                        color="primary" 
                        size="large"
                        startIcon={<PdfIcon />} 
                        onClick={handleExportExecutiveReport}
                      >
                        Export Executive PDF Report
                      </Button>
                    </Box>

                    <Grid container spacing={3}>
                      {/* Waste chart */}
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3 }}>
                          <Typography variant="h3" sx={{ mb: 2, fontSize: "1.1rem" }}>Ingredient Waste & Reject % Analysis</Typography>
                          <Box sx={{ height: 300 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={[
                                { name: "Mixer Output", Reject: 2.0, Allowed: 1.5 },
                                { name: "Oven Convection", Reject: 1.2, Allowed: 1.0 },
                                { name: "Packer Unit", Reject: 0.5, Allowed: 0.5 },
                              ]}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <ChartTooltip />
                                <Legend />
                                <Bar dataKey="Reject" fill="#EF4444" name="Actual Reject %" />
                                <Bar dataKey="Allowed" fill="#10B981" name="Allowed Reject Limit %" />
                              </BarChart>
                            </ResponsiveContainer>
                          </Box>
                        </Paper>
                      </Grid>

                      {/* Revenue analysis */}
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3 }}>
                          <Typography variant="h3" sx={{ mb: 2, fontSize: "1.1rem" }}>Factory Profitability Analysis (Revenues vs Costs)</Typography>
                          <Box sx={{ height: 300 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart data={[
                                { week: "Wk 1", Revenue: 8500, Costs: 4200 },
                                { week: "Wk 2", Revenue: 12000, Costs: 6100 },
                                { week: "Wk 3", Revenue: 9800, Costs: 4900 },
                                { week: "Wk 4", Revenue: 13750, Costs: 7100 },
                              ]}>
                                <XAxis dataKey="week" />
                                <YAxis />
                                <ChartTooltip />
                                <Area type="monotone" dataKey="Revenue" stroke="#10B981" fill="#10B981" fillOpacity={0.2} name="Revenues" />
                                <Area type="monotone" dataKey="Costs" stroke="#EF4444" fill="#EF4444" fillOpacity={0.1} name="Manufacturing Cost" />
                              </AreaChart>
                            </ResponsiveContainer>
                          </Box>
                        </Paper>
                      </Grid>

                      {/* Executive KPIs Table */}
                      <Grid item xs={12}>
                        <Paper sx={{ p: 3 }}>
                          <Typography variant="h3" sx={{ mb: 2, fontSize: "1.1rem" }}>Factory Operational Efficiency Scores</Typography>
                          <TableContainer>
                            <Table>
                              <TableHead>
                                <TableRow>
                                  <TableCell>Operational Metric</TableCell>
                                  <TableCell>Baseline Target</TableCell>
                                  <TableCell>Current Achieved</TableCell>
                                  <TableCell align="right">Performance Score</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {[
                                  { metric: "Batch Yield Efficiency", target: "98.0%", achieved: "99.2%", status: "Exceeded" },
                                  { metric: "Machine OEE Score", target: "85.0%", achieved: "88.6%", status: "Good" },
                                  { metric: "On-Time-Delivery Rate (OTD)", target: "95.0%", achieved: "96.5%", status: "Good" },
                                  { metric: "Ingredient Waste Percentage", target: "<1.5%", achieved: "1.23%", status: "Excellent" },
                                ].map((row, idx) => (
                                  <TableRow key={idx}>
                                    <TableCell sx={{ fontWeight: 600 }}>{row.metric}</TableCell>
                                    <TableCell>{row.target}</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: "success.main" }}>{row.achieved}</TableCell>
                                    <TableCell align="right">
                                      <Chip label={row.status} size="small" color="success" />
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        </Paper>
                      </Grid>
                    </Grid>
                  </Box>
                )}

                {/* 13. SETTINGS VIEW */}
                {activeTab === "settings" && (
                  <Box>
                    <Typography variant="h2" sx={{ mb: 3 }}>Enterprise Control Panel</Typography>
                    <Grid container spacing={3}>
                      {/* Factory Profile */}
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3, mb: 3 }}>
                          <Typography variant="h3" sx={{ mb: 2, fontSize: "1.1rem" }}>Company Profile Details</Typography>
                          <Grid container spacing={2}>
                            <Grid item xs={12} sm={6}>
                              <TextField fullWidth label="Factory Name" value="Harvest Foods Manufacturing" variant="outlined" size="small" />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                              <TextField fullWidth label="Primary GSTIN" value="27AAAAA1111A1Z1" variant="outlined" size="small" />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                              <TextField fullWidth label="FSSAI Registration License" value="FSSAI-12224999000124" variant="outlined" size="small" />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                              <TextField fullWidth label="Address" value="Sector 4, Building A, Foodtech Zone" variant="outlined" size="small" />
                            </Grid>
                          </Grid>
                          <Button variant="contained" sx={{ mt: 3 }} startIcon={<SaveIcon />} onClick={() => showToast("Company profile updated successfully!", "success")}>
                            Save Company Profile
                          </Button>
                        </Paper>

                        <Paper sx={{ p: 3 }}>
                          <Typography variant="h3" sx={{ mb: 2, fontSize: "1.1rem" }}>Active Machine List Manager</Typography>
                          <Button variant="contained" color="secondary" size="small" startIcon={<AddIcon />} onClick={() => openAddModal("machine")}>Add Machine Unit</Button>
                          <List sx={{ mt: 2 }}>
                            {machines.map(m => (
                              <ListItem key={m.id} sx={{ borderBottom: "1px solid #EFECE3" }}>
                                <ListItemText primary={m.name} secondary={`Code: ${m.code}`} />
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mr: 1 }}>
                                  <Button 
                                    size="small" 
                                    variant={m.status === "Operational" ? "contained" : "outlined"} 
                                    color="success" 
                                    sx={{ py: 0.2, px: 1, fontSize: "0.7rem" }}
                                    onClick={async () => {
                                      try {
                                        await api.updateMachine(m.id, { status: "Operational" });
                                        showToast(`${m.name} set to Operational!`, "success");
                                        refreshAll();
                                      } catch (e) {
                                        showToast("Failed to update status", "error");
                                      }
                                    }}
                                  >
                                    Operational
                                  </Button>
                                  <Button 
                                    size="small" 
                                    variant={m.status === "Maintenance" ? "contained" : "outlined"} 
                                    color="warning" 
                                    sx={{ py: 0.2, px: 1, fontSize: "0.7rem" }}
                                    onClick={async () => {
                                      try {
                                        await api.updateMachine(m.id, { status: "Maintenance" });
                                        showToast(`${m.name} flagged for Maintenance!`, "warning");
                                        refreshAll();
                                      } catch (e) {
                                        showToast("Failed to update status", "error");
                                      }
                                    }}
                                  >
                                    Maintenance
                                  </Button>
                                </Box>
                                <IconButton size="small" color="error" onClick={() => handleDelete("machine", m.id)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </ListItem>
                            ))}
                          </List>
                        </Paper>
                      </Grid>

                      {/* Security details */}
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3, mb: 3 }}>
                          <Typography variant="h3" sx={{ mb: 2, fontSize: "1.1rem" }}>Authorized Users & System Roles</Typography>
                          <List>
                            <ListItem sx={{ borderBottom: "1px solid #EFECE3" }}>
                              <ListItemText primary="Admin Operator" secondary="admin@harvest.com" />
                              <Chip label="Admin" size="small" color="primary" />
                            </ListItem>
                            <ListItem sx={{ borderBottom: "1px solid #EFECE3" }}>
                              <ListItemText primary="David Miller" secondary="david.miller@harvest.com" />
                              <Chip label="Production Manager" size="small" color="secondary" />
                            </ListItem>
                            <ListItem sx={{ borderBottom: "1px solid #EFECE3" }}>
                              <ListItemText primary="Sarah Connor" secondary="sarah.connor@harvest.com" />
                              <Chip label="Quality Control" size="small" color="info" />
                            </ListItem>
                          </List>
                        </Paper>

                        <Paper sx={{ p: 3, bgcolor: "rgba(2, 132, 199, 0.05)" }}>
                          <Typography variant="h3" sx={{ mb: 1, fontSize: "1.1rem" }}>Database Backups & System Health</Typography>
                          <Typography variant="body2" sx={{ mb: 2 }} color="textSecondary">
                            Your database schema is monitored by Drizzle Kit and managed via Cloud SQL.
                          </Typography>
                          <Box sx={{ display: "flex", gap: 2 }}>
                            <Button variant="contained" color="primary" startIcon={<CloudDownload />} onClick={handleExportBackup}>
                              Export Schema Backup
                            </Button>
                            <Button variant="outlined" color="primary" onClick={handleVerifyConnectivity}>
                              Verify Connectivity
                            </Button>
                          </Box>
                        </Paper>
                      </Grid>
                    </Grid>
                  </Box>
                )}

              </Box>
            )}
          </Container>
        </Box>

        {/* Global Confirmation Dialog */}
        <Dialog open={confirmDialog.open} onClose={() => setConfirmDialog(prev => ({ ...prev, open: false }))}>
          <DialogTitle sx={{ fontWeight: 700 }}>{confirmDialog.title}</DialogTitle>
          <DialogContent>
            <Typography>{confirmDialog.content}</Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setConfirmDialog(prev => ({ ...prev, open: false }))}>Cancel</Button>
            <Button variant="contained" color="error" onClick={confirmDialog.onConfirm}>Confirm Delete</Button>
          </DialogActions>
        </Dialog>

        {/* Toast Notifications Snackbar */}
        <Snackbar 
          open={toast.open} 
          autoHideDuration={4000} 
          onClose={() => setToast(prev => ({ ...prev, open: false }))}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        >
          <Alert severity={toast.severity} onClose={() => setToast(prev => ({ ...prev, open: false }))} variant="filled">
            {toast.message}
          </Alert>
        </Snackbar>

        {/* Global Dialog Modal */}
        <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ fontWeight: 700, textTransform: "capitalize" }}>Add New {modalType}</DialogTitle>
          <form onSubmit={handleFormSubmit}>
            <DialogContent>
              {actionError && <Alert severity="error" sx={{ mb: 2 }}>{actionError}</Alert>}

              {modalType === "employee" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}><TextField label="Employee Name" value={formData.name || ""} fullWidth required onChange={e => setFormData({...formData, name: e.target.value})} /></Grid>
                  <Grid item xs={12}><TextField label="Email Address" type="email" value={formData.email || ""} fullWidth required onChange={e => setFormData({...formData, email: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Phone Number" value={formData.phone || ""} fullWidth onChange={e => setFormData({...formData, phone: e.target.value})} /></Grid>
                  <Grid item xs={6}>
                    <FormControl fullWidth required>
                      <InputLabel>Department</InputLabel>
                      <Select label="Department" value={formData.department || "Production"} onChange={e => setFormData({...formData, department: e.target.value})}>
                        <MenuItem value="Production">Production</MenuItem>
                        <MenuItem value="Quality">Quality</MenuItem>
                        <MenuItem value="Logistics">Logistics</MenuItem>
                        <MenuItem value="Sales">Sales</MenuItem>
                        <MenuItem value="HR">HR</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={6}><TextField label="Designation" value={formData.designation || ""} fullWidth required onChange={e => setFormData({...formData, designation: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Salary (Monthly)" type="number" value={formData.salary ?? ""} fullWidth required onChange={e => setFormData({...formData, salary: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}>
                    <FormControl fullWidth required>
                      <InputLabel>Shift</InputLabel>
                      <Select label="Shift" value={formData.shift || "Day"} onChange={e => setFormData({...formData, shift: e.target.value})}>
                        <MenuItem value="Day">Day</MenuItem>
                        <MenuItem value="Evening">Evening</MenuItem>
                        <MenuItem value="Night">Night</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={6}><TextField label="Joining Date" type="date" value={formData.joiningDate || ""} slotProps={{ inputLabel: { shrink: true } }} fullWidth required onChange={e => setFormData({...formData, joiningDate: e.target.value})} /></Grid>
                </Grid>
              )}

              {modalType === "supplier" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}><TextField label="Supplier Name" value={formData.name || ""} fullWidth required onChange={e => setFormData({...formData, name: e.target.value})} /></Grid>
                  <Grid item xs={12}><TextField label="Contact Person" value={formData.contactPerson || ""} fullWidth onChange={e => setFormData({...formData, contactPerson: e.target.value})} /></Grid>
                  <Grid item xs={12}><TextField label="Email" type="email" value={formData.email || ""} fullWidth required onChange={e => setFormData({...formData, email: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Phone" value={formData.phone || ""} fullWidth required onChange={e => setFormData({...formData, phone: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Rating (1-5)" type="number" value={formData.rating ?? ""} slotProps={{ htmlInput: { min: 1, max: 5, step: 0.1 } }} fullWidth onChange={e => setFormData({...formData, rating: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={12}><TextField label="Business Address" value={formData.address || ""} fullWidth required onChange={e => setFormData({...formData, address: e.target.value})} /></Grid>
                </Grid>
              )}

              {modalType === "purchaseOrder" && (
                <Grid container spacing={2}>
                  <Grid item xs={6}><TextField label="PO Code" placeholder="PO-xxxx" value={formData.poNumber || ""} fullWidth required onChange={e => setFormData({...formData, poNumber: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Order Date" type="date" value={formData.orderDate || ""} slotProps={{ inputLabel: { shrink: true } }} fullWidth required onChange={e => setFormData({...formData, orderDate: e.target.value})} /></Grid>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Supplier Partner</InputLabel>
                      <Select label="Supplier Partner" value={formData.supplierId ?? ""} onChange={e => setFormData({...formData, supplierId: parseInt(e.target.value as string)})}>
                        {suppliers.map(s => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Raw Material / Ingredient</InputLabel>
                      <Select label="Raw Material / Ingredient" value={formData.rawMaterialId ?? ""} onChange={e => setFormData({...formData, rawMaterialId: parseInt(e.target.value as string)})}>
                        {materials.map(m => <MenuItem key={m.id} value={m.id}>{m.name} ({m.unit})</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={6}><TextField label="Ordered Quantity" type="number" value={formData.quantity ?? ""} fullWidth required onChange={e => setFormData({...formData, quantity: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Negotiated Unit Price (₹)" type="number" value={formData.unitPrice ?? ""} fullWidth required onChange={e => setFormData({...formData, unitPrice: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                </Grid>
              )}

              {modalType === "warehouse" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}><TextField label="Facility Name" value={formData.name || ""} fullWidth required onChange={e => setFormData({...formData, name: e.target.value})} /></Grid>
                  <Grid item xs={12}><TextField label="Location Sector" value={formData.location || ""} fullWidth required onChange={e => setFormData({...formData, location: e.target.value})} /></Grid>
                  <Grid item xs={12}><TextField label="Storage Capacity (Metric Tons)" type="number" value={formData.capacity ?? ""} fullWidth required onChange={e => setFormData({...formData, capacity: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                </Grid>
              )}

              {modalType === "rawMaterial" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}><TextField label="Ingredient Name" value={formData.name || ""} fullWidth required onChange={e => setFormData({...formData, name: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Material Code" value={formData.code || ""} fullWidth required onChange={e => setFormData({...formData, code: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Unit of Measure" placeholder="kg, Liters, Bags, Units" value={formData.unit || ""} fullWidth required onChange={e => setFormData({...formData, unit: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Opening Stock" type="number" value={formData.openingStock ?? 0} fullWidth onChange={e => setFormData({...formData, openingStock: e.target.value === "" ? 0 : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Minimum Stock Alert" type="number" value={formData.minStock ?? 0} fullWidth required onChange={e => setFormData({...formData, minStock: e.target.value === "" ? 0 : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Reorder Level" type="number" value={formData.reorderLevel ?? 0} fullWidth onChange={e => setFormData({...formData, reorderLevel: e.target.value === "" ? 0 : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Initial Cost Price (₹)" type="number" value={formData.pricePerUnit ?? ""} fullWidth required onChange={e => setFormData({...formData, pricePerUnit: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                </Grid>
              )}

              {modalType === "inventory" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Raw Material</InputLabel>
                      <Select label="Raw Material" value={formData.rawMaterialId ?? ""} onChange={e => setFormData({...formData, rawMaterialId: parseInt(e.target.value as string)})}>
                        {materials.map(m => <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Warehouse</InputLabel>
                      <Select label="Warehouse" value={formData.warehouseId ?? ""} onChange={e => setFormData({...formData, warehouseId: parseInt(e.target.value as string)})}>
                        {warehouses.map(w => <MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={6}><TextField label="Batch Code" value={formData.batchNumber || ""} fullWidth required onChange={e => setFormData({...formData, batchNumber: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Lot Number" value={formData.lotNumber || ""} fullWidth required onChange={e => setFormData({...formData, lotNumber: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Quantity Received" type="number" value={formData.quantity ?? ""} fullWidth required onChange={e => setFormData({...formData, quantity: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Unit Cost Price" type="number" value={formData.costPrice ?? ""} fullWidth required onChange={e => setFormData({...formData, costPrice: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Opening Stock" type="number" value={formData.openingStock ?? 0} fullWidth onChange={e => setFormData({...formData, openingStock: e.target.value === "" ? 0 : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Minimum Stock Level" type="number" value={formData.minStock ?? 0} fullWidth onChange={e => setFormData({...formData, minStock: e.target.value === "" ? 0 : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Reorder Level" type="number" value={formData.reorderLevel ?? 0} fullWidth onChange={e => setFormData({...formData, reorderLevel: e.target.value === "" ? 0 : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Unit of Measure" placeholder="kg, Liters, Bags, Units" value={formData.unit || ""} fullWidth onChange={e => setFormData({...formData, unit: e.target.value})} /></Grid>
                  <Grid item xs={12}><TextField label="Expiry Date" type="date" value={formData.expiryDate || ""} slotProps={{ inputLabel: { shrink: true } }} fullWidth required onChange={e => setFormData({...formData, expiryDate: e.target.value})} /></Grid>
                </Grid>
              )}

              {modalType === "product" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}><TextField label="Finished Product Name" value={formData.name || ""} fullWidth required onChange={e => setFormData({...formData, name: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="SKU Code" value={formData.sku || ""} fullWidth required onChange={e => setFormData({...formData, sku: e.target.value})} /></Grid>
                  <Grid item xs={6}>
                    <Box sx={{ display: "flex", gap: 1 }}>
                      <TextField label="Barcode (GS1 EAN-13)" value={formData.barcode || ""} fullWidth required onChange={e => setFormData({...formData, barcode: e.target.value})} />
                      <Tooltip title="Generate Automatic GS1 EAN-13 Barcode">
                        <Button
                          variant="outlined"
                          color="secondary"
                          onClick={() => setFormData({...formData, barcode: generateEAN13(formData.sku || formData.name || Date.now().toString())})}
                          sx={{ whiteSpace: "nowrap", fontWeight: 700, px: 2 }}
                        >
                          Auto Generate
                        </Button>
                      </Tooltip>
                    </Box>
                  </Grid>
                  <Grid item xs={6}><TextField label="Selling Price" type="number" value={formData.sellingPrice ?? ""} fullWidth required onChange={e => setFormData({...formData, sellingPrice: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="GST Rate %" type="number" value={formData.gstPercent ?? 18} fullWidth required onChange={e => setFormData({...formData, gstPercent: e.target.value === "" ? 18 : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Opening Stock" type="number" value={formData.openingStock ?? 0} fullWidth onChange={e => setFormData({...formData, openingStock: e.target.value === "" ? 0 : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Minimum Stock" type="number" value={formData.minStock ?? 0} fullWidth onChange={e => setFormData({...formData, minStock: e.target.value === "" ? 0 : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Reorder Level" type="number" value={formData.reorderLevel ?? 0} fullWidth onChange={e => setFormData({...formData, reorderLevel: e.target.value === "" ? 0 : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Unit of Measure" placeholder="units, boxes, kg" value={formData.unit || "units"} fullWidth required onChange={e => setFormData({...formData, unit: e.target.value})} /></Grid>
                  <Grid item xs={12}><TextField label="Description" value={formData.description || ""} multiline rows={2} fullWidth onChange={e => setFormData({...formData, description: e.target.value})} /></Grid>
                </Grid>
              )}

              {modalType === "bom" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Finished Good</InputLabel>
                      <Select label="Finished Good" value={formData.productId ?? ""} onChange={e => setFormData({...formData, productId: parseInt(e.target.value as string)})}>
                        {products.map(p => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Required Raw Material</InputLabel>
                      <Select label="Required Raw Material" value={formData.rawMaterialId ?? ""} onChange={e => setFormData({...formData, rawMaterialId: parseInt(e.target.value as string)})}>
                        {materials.map(m => <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}><TextField label="Quantity Required per Unit Product" type="number" value={formData.quantityRequired ?? ""} slotProps={{ htmlInput: { step: "any" } }} fullWidth required onChange={e => setFormData({...formData, quantityRequired: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                </Grid>
              )}

              {modalType === "customer" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}><TextField label="Customer Name" value={formData.name || ""} fullWidth required onChange={e => setFormData({...formData, name: e.target.value})} /></Grid>
                  <Grid item xs={12}><TextField label="Email" type="email" value={formData.email || ""} fullWidth required onChange={e => setFormData({...formData, email: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Phone" value={formData.phone || ""} fullWidth required onChange={e => setFormData({...formData, phone: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="GSTIN Number" value={formData.gst || ""} fullWidth onChange={e => setFormData({...formData, gst: e.target.value})} /></Grid>
                  <Grid item xs={12}><TextField label="Credit Limit (₹)" type="number" value={formData.creditLimit ?? 100000} fullWidth required onChange={e => setFormData({...formData, creditLimit: e.target.value === "" ? 0 : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={12}><TextField label="Delivery Address" value={formData.address || ""} fullWidth required onChange={e => setFormData({...formData, address: e.target.value})} /></Grid>
                </Grid>
              )}

              {modalType === "order" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Customer</InputLabel>
                      <Select label="Customer" value={formData.customerId ?? ""} onChange={e => setFormData({...formData, customerId: parseInt(e.target.value as string)})}>
                        {customers.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={6}><TextField label="Order Number" placeholder="SO-xxx" value={formData.orderNumber || ""} fullWidth onChange={e => setFormData({...formData, orderNumber: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Total Sale Amount (₹)" type="number" value={formData.totalAmount ?? ""} fullWidth required onChange={e => setFormData({...formData, totalAmount: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={12}>
                    <FormControl fullWidth>
                      <InputLabel>Status</InputLabel>
                      <Select label="Status" value={formData.status || "Pending"} onChange={e => setFormData({...formData, status: e.target.value})}>
                        <MenuItem value="Pending">Pending</MenuItem>
                        <MenuItem value="Processing">Processing</MenuItem>
                        <MenuItem value="Delivered">Delivered</MenuItem>
                        <MenuItem value="Cancelled">Cancelled</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}>
                    <FormControl fullWidth>
                      <InputLabel>Auto-Generate Billing Invoice?</InputLabel>
                      <Select label="Auto-Generate Billing Invoice?" value={formData.createInvoice !== undefined ? String(formData.createInvoice) : "true"} onChange={e => setFormData({...formData, createInvoice: e.target.value === "true"})}>
                        <MenuItem value="true">Yes, Generate invoice automatically</MenuItem>
                        <MenuItem value="false">No, Invoice manually later</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>
              )}

              {modalType === "payment" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Invoice Reference</InputLabel>
                      <Select label="Invoice Reference" value={formData.invoiceId ?? ""} onChange={e => setFormData({...formData, invoiceId: parseInt(e.target.value as string)})}>
                        {invoices.map(i => <MenuItem key={i.id} value={i.id}>{i.invoiceNumber} (₹{i.dueAmount} due)</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={6}><TextField label="Amount Paid (₹)" type="number" value={formData.amount ?? ""} fullWidth required onChange={e => setFormData({...formData, amount: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}>
                    <FormControl fullWidth required>
                      <InputLabel>Payment Method</InputLabel>
                      <Select label="Payment Method" value={formData.paymentMethod || "Bank Transfer"} onChange={e => setFormData({...formData, paymentMethod: e.target.value})}>
                        <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
                        <MenuItem value="UPI">UPI</MenuItem>
                        <MenuItem value="Cash">Cash</MenuItem>
                        <MenuItem value="Credit Card">Credit Card</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}><TextField label="Payment Date" type="date" value={formData.paymentDate || ""} slotProps={{ inputLabel: { shrink: true } }} fullWidth required onChange={e => setFormData({...formData, paymentDate: e.target.value, type: "Receipt"})} /></Grid>
                </Grid>
              )}

              {modalType === "productionPlan" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Product to Produce</InputLabel>
                      <Select label="Product to Produce" value={formData.productId ?? ""} onChange={e => setFormData({...formData, productId: parseInt(e.target.value as string)})}>
                        {products.map(p => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={6}><TextField label="Plan Code" placeholder="PLN-xxx" value={formData.planNumber || ""} fullWidth required onChange={e => setFormData({...formData, planNumber: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Quantity to Produce (units)" type="number" value={formData.quantityPlanned ?? ""} fullWidth required onChange={e => setFormData({...formData, quantityPlanned: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={6}><TextField label="Start Date" type="date" value={formData.startDate || ""} slotProps={{ inputLabel: { shrink: true } }} fullWidth required onChange={e => setFormData({...formData, startDate: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="End Date" type="date" value={formData.endDate || ""} slotProps={{ inputLabel: { shrink: true } }} fullWidth required onChange={e => setFormData({...formData, endDate: e.target.value})} /></Grid>
                </Grid>
              )}

              {modalType === "productionBatch" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Active Production Plan</InputLabel>
                      <Select label="Active Production Plan" value={formData.planId ?? ""} onChange={e => setFormData({...formData, planId: parseInt(e.target.value as string)})}>
                        {productionPlans.filter(p => p.status !== "Completed").map(p => <MenuItem key={p.id} value={p.id}>{p.planNumber} ({getProductName(p.productId)})</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Allocated Plant Machine</InputLabel>
                      <Select label="Allocated Plant Machine" value={formData.machineId ?? ""} onChange={e => setFormData({...formData, machineId: parseInt(e.target.value as string)})}>
                        {machines.filter(m => m.status === "Operational").map(m => <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Line Operator In-Charge</InputLabel>
                      <Select label="Line Operator In-Charge" value={formData.operatorId ?? ""} onChange={e => setFormData({...formData, operatorId: parseInt(e.target.value as string)})}>
                        {employees.map(e => <MenuItem key={e.id} value={e.id}>{e.name} ({e.designation})</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={6}><TextField label="Batch Tracking Code" placeholder="BCH-xxx" value={formData.batchCode || ""} fullWidth required onChange={e => setFormData({...formData, batchCode: e.target.value})} /></Grid>
                  <Grid item xs={6}><TextField label="Batch Target Quantity" type="number" value={formData.quantityPlanned ?? ""} fullWidth required onChange={e => setFormData({...formData, quantityPlanned: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                </Grid>
              )}

              {modalType === "transfer" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Select Batch Storage Item</InputLabel>
                      <Select label="Select Batch Storage Item" value={formData.inventoryId ?? ""} onChange={e => setFormData({...formData, inventoryId: parseInt(e.target.value as string)})}>
                        {inventory.map(i => <MenuItem key={i.id} value={i.id}>{getMaterialName(i.rawMaterialId)} ({i.batchNumber}) - {i.quantity} units in {getWarehouseName(i.warehouseId)}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Destination Facility</InputLabel>
                      <Select label="Destination Facility" value={formData.toWarehouseId ?? ""} onChange={e => setFormData({...formData, toWarehouseId: parseInt(e.target.value as string)})}>
                        {warehouses.map(w => <MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}><TextField label="Transfer Quantity" type="number" value={formData.quantity ?? ""} fullWidth required onChange={e => setFormData({...formData, quantity: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                </Grid>
              )}

              {modalType === "adjust" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Select Batch Storage Item</InputLabel>
                      <Select label="Select Batch Storage Item" value={formData.inventoryId ?? ""} onChange={e => setFormData({...formData, inventoryId: parseInt(e.target.value as string)})}>
                        {inventory.map(i => <MenuItem key={i.id} value={i.id}>{getMaterialName(i.rawMaterialId)} ({i.batchNumber}) - {i.quantity} units</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}><TextField label="Audited/New Physical Quantity" type="number" value={formData.newQuantity ?? ""} fullWidth required onChange={e => setFormData({...formData, newQuantity: e.target.value === "" ? "" : parseFloat(e.target.value)})} /></Grid>
                  <Grid item xs={12}><TextField label="Audit Reason / Damaged Write-off details" value={formData.reason || ""} placeholder="E.g. Damaged during logistics, physical stock count mismatch" fullWidth required onChange={e => setFormData({...formData, reason: e.target.value})} /></Grid>
                </Grid>
              )}

              {modalType === "machine" && (
                <Grid container spacing={2}>
                  <Grid item xs={12}><TextField label="Machine Unit Name" value={formData.name || ""} fullWidth required onChange={e => setFormData({...formData, name: e.target.value})} /></Grid>
                  <Grid item xs={12}><TextField label="Model Code" value={formData.code || ""} fullWidth required onChange={e => setFormData({...formData, code: e.target.value})} /></Grid>
                  <Grid item xs={12}>
                    <FormControl fullWidth required>
                      <InputLabel>Status</InputLabel>
                      <Select label="Status" value={formData.status || "Operational"} onChange={e => setFormData({...formData, status: e.target.value})}>
                        <MenuItem value="Operational">Operational</MenuItem>
                        <MenuItem value="Maintenance">Maintenance</MenuItem>
                        <MenuItem value="Downtime">Downtime</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>
              )}

            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 3 }}>
              <Button onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" variant="contained">Save Entry</Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Finished Goods GS1 Barcode Printable Label Modal */}
        <FinishedGoodBarcodeModal
          open={Boolean(selectedBarcodeProduct)}
          onClose={() => setSelectedBarcodeProduct(null)}
          product={selectedBarcodeProduct}
          onRegenerate={(newBarcode) => {
            if (selectedBarcodeProduct) {
              const updated = { ...selectedBarcodeProduct, barcode: newBarcode };
              setSelectedBarcodeProduct(updated);
              setProducts(prev => prev.map(p => p.id === updated.id ? updated : p));
              showToast("Barcode regenerated to " + newBarcode, "success");
            }
          }}
        />

      </Box>
    </ThemeProvider>
  );
}
