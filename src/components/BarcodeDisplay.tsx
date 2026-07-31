import React, { useState } from "react";
import {
  Box,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Chip,
  Tooltip,
  Paper,
  Divider,
} from "@mui/material";
import {
  QrCodeScanner as BarcodeIcon,
  Print as PrintIcon,
  ContentCopy as CopyIcon,
  AutoAwesome as AutoGenerateIcon,
  Close as CloseIcon,
  Check as CheckIcon,
} from "@mui/icons-material";
import { Product } from "../types.ts";

/**
 * Calculates a valid EAN-13 check digit for the first 12 digits
 */
export function calculateEAN13CheckDigit(first12: string): number {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = parseInt(first12[i] || "0", 10);
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  const rem = sum % 10;
  return rem === 0 ? 0 : 10 - rem;
}

/**
 * Generates an automatic valid EAN-13 barcode (Prefix 890 for India GS1 standard)
 * based on product SKU, ID, or current timestamp.
 */
export function generateEAN13(skuOrId?: string): string {
  const prefix = "890"; // Standard GS1 India prefix
  let seedNum = Math.floor(100000000 + Math.random() * 900000000).toString();

  if (skuOrId) {
    let hash = 0;
    for (let i = 0; i < skuOrId.length; i++) {
      hash = (hash * 31 + skuOrId.charCodeAt(i)) % 1000000000;
    }
    const hashStr = Math.abs(hash).toString().padStart(9, "0").slice(0, 9);
    seedNum = hashStr;
  }

  const first12 = prefix + seedNum;
  const checkDigit = calculateEAN13CheckDigit(first12);
  return first12 + checkDigit.toString();
}

// EAN-13 L, G, and R character encoding tables
const EAN13_L = [
  "0001101", "0011001", "0010011", "0111101", "0100011",
  "0110001", "0101111", "0111011", "0110111", "0001011"
];
const EAN13_G = [
  "0100111", "0110011", "0011011", "0100001", "0011101",
  "0111001", "0000101", "0010001", "0001001", "0010111"
];
const EAN13_R = [
  "1110010", "1100110", "1101100", "1000010", "1011100",
  "1001110", "1010000", "1000100", "1001000", "1110100"
];

// First digit parity pattern for EAN-13
const EAN13_PARITY = [
  "LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG",
  "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"
];

/**
 * Renders a crisp SVG Barcode representing EAN-13 or Code 128 binary stripes
 */
export const BarcodeSVG: React.FC<{
  value: string;
  width?: number;
  height?: number;
  showText?: boolean;
}> = ({ value, width = 240, height = 75, showText = true }) => {
  const cleanVal = (value || "8900000000000").replace(/[^0-9]/g, "").padEnd(13, "0").slice(0, 13);
  const firstDigit = parseInt(cleanVal[0], 10);
  const parityPattern = EAN13_PARITY[firstDigit] || EAN13_PARITY[0];

  let binaryPattern = "101"; // Left guard bar

  // First 6 digits (after the 1st digit)
  for (let i = 1; i <= 6; i++) {
    const digit = parseInt(cleanVal[i], 10);
    const mode = parityPattern[i - 1];
    binaryPattern += mode === "L" ? EAN13_L[digit] : EAN13_G[digit];
  }

  binaryPattern += "01010"; // Center guard bar

  // Last 6 digits
  for (let i = 7; i <= 12; i++) {
    const digit = parseInt(cleanVal[i], 10);
    binaryPattern += EAN13_R[digit];
  }

  binaryPattern += "101"; // Right guard bar

  const totalModules = binaryPattern.length; // 95 modules for standard EAN-13
  const moduleWidth = 200 / totalModules;

  return (
    <Box sx={{ display: "inline-block", textAlign: "center", width: "100%", maxWidth: width }}>
      <svg
        viewBox="0 0 220 85"
        style={{ width: "100%", height: `${height}px`, display: "block" }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="0" y="0" width="220" height="85" fill="#FFFFFF" />
        <g transform="translate(10, 5)">
          {binaryPattern.split("").map((bit, idx) => {
            if (bit !== "1") return null;
            const x = idx * moduleWidth;
            // Guard bars extend slightly downward
            const isGuard =
              idx < 3 || (idx >= 45 && idx <= 49) || idx >= totalModules - 3;
            const barHeight = isGuard ? 62 : 54;
            return (
              <rect
                key={idx}
                x={x}
                y={0}
                width={moduleWidth * 0.95}
                height={barHeight}
                fill="#000000"
              />
            );
          })}
        </g>
        {showText && (
          <>
            <text
              x="5"
              y="74"
              fontSize="12"
              fontFamily="monospace"
              fontWeight="bold"
              fill="#000000"
            >
              {cleanVal[0]}
            </text>
            <text
              x="58"
              y="74"
              fontSize="12"
              fontFamily="monospace"
              fontWeight="bold"
              fill="#000000"
              textAnchor="middle"
            >
              {cleanVal.slice(1, 7)}
            </text>
            <text
              x="155"
              y="74"
              fontSize="12"
              fontFamily="monospace"
              fontWeight="bold"
              fill="#000000"
              textAnchor="middle"
            >
              {cleanVal.slice(7, 13)}
            </text>
          </>
        )}
      </svg>
    </Box>
  );
};

/**
 * Compact interactive chip/badge for displaying barcode in tables
 */
export const BarcodeChip: React.FC<{
  barcode: string;
  onViewLabel: () => void;
}> = ({ barcode, onViewLabel }) => {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
      <Chip
        icon={<BarcodeIcon sx={{ fontSize: "16px !important" }} />}
        label={barcode || "No Barcode"}
        size="small"
        onClick={onViewLabel}
        color={barcode ? "primary" : "default"}
        variant="outlined"
        sx={{
          fontWeight: 600,
          fontFamily: "monospace",
          cursor: "pointer",
          "&:hover": {
            bgcolor: "primary.50",
            borderColor: "primary.main",
          },
        }}
      />
    </Box>
  );
};

/**
 * Dialog to view and print an authentic scannable Finished Good Barcode Label
 */
export const FinishedGoodBarcodeModal: React.FC<{
  open: boolean;
  onClose: () => void;
  product: Product | null;
  onRegenerate?: (newBarcode: string) => void;
}> = ({ open, onClose, product, onRegenerate }) => {
  const [copied, setCopied] = useState(false);

  if (!product) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(product.barcode || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrintLabel = () => {
    const printContent = document.getElementById("barcode-label-print-area");
    if (!printContent) {
      window.print();
      return;
    }

    const newWin = window.open("", "_blank", "width=600,height=450");
    if (newWin) {
      newWin.document.write(`
        <html>
          <head>
            <title>Barcode Label - ${product.name}</title>
            <style>
              body {
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                margin: 0;
                padding: 20px;
                display: flex;
                justify-content: center;
                align-items: center;
                background: #fff;
              }
              .label-card {
                border: 2px solid #000;
                border-radius: 8px;
                padding: 16px;
                width: 340px;
                text-align: center;
                box-sizing: border-box;
              }
              .company-title {
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 1px;
                color: #555;
                text-transform: uppercase;
                margin-bottom: 6px;
              }
              .product-name {
                font-size: 18px;
                font-weight: 800;
                color: #111;
                margin-bottom: 4px;
                line-height: 1.2;
              }
              .product-sku {
                font-size: 12px;
                color: #444;
                margin-bottom: 12px;
              }
              .price-row {
                display: flex;
                justify-content: space-between;
                border-top: 1px dashed #ccc;
                border-bottom: 1px dashed #ccc;
                padding: 8px 12px;
                margin: 12px 0;
                font-size: 13px;
                font-weight: 700;
              }
              .price-val {
                font-size: 16px;
                color: #000;
              }
              @media print {
                body { padding: 0; }
                .label-card { border: 1px solid #000; width: 100%; }
              }
            </style>
          </head>
          <body>
            <div class="label-card">
              <div class="company-title">DAIRY & FOOD ENTERPRISE - GS1 TRACEABILITY</div>
              <div class="product-name">${product.name}</div>
              <div class="product-sku">SKU Code: <strong>${product.sku}</strong></div>
              ${printContent.innerHTML}
              <div class="price-row">
                <span>MRP / SELLING PRICE:</span>
                <span class="price-val">₹${Number(product.sellingPrice || 0).toFixed(2)}</span>
              </div>
              <div style="font-size: 10px; color: #666;">
                GST: ${product.gstPercent}% | Unit: ${product.unit || "units"}
              </div>
            </div>
          </body>
        </html>
      `);
      newWin.document.close();
      newWin.focus();
      setTimeout(() => {
        newWin.print();
        newWin.close();
      }, 300);
    } else {
      window.print();
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <BarcodeIcon color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Finished Good GS1 Barcode Label
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", py: 2 }}>
          {/* Printable Label Card */}
          <Paper
            elevation={3}
            sx={{
              p: 3,
              borderRadius: 2,
              border: "2px solid",
              borderColor: "divider",
              width: "100%",
              maxWidth: 360,
              bgcolor: "background.paper",
              textAlign: "center",
            }}
          >
            <Typography
              variant="caption"
              sx={{
                fontWeight: 800,
                letterSpacing: 1,
                color: "text.secondary",
                textTransform: "uppercase",
                display: "block",
                mb: 0.5,
              }}
            >
              DAIRY & FOOD ENTERPRISE • GS1 LABEL
            </Typography>

            <Typography variant="h6" sx={{ fontWeight: 800, color: "text.primary", mb: 0.5 }}>
              {product.name}
            </Typography>

            <Typography variant="body2" sx={{ color: "text.secondary", mb: 2, fontWeight: 600 }}>
              SKU: <Box component="span" sx={{ color: "text.primary" }}>{product.sku}</Box>
            </Typography>

            {/* SVG Barcode rendered area */}
            <Box id="barcode-label-print-area" sx={{ my: 1.5 }}>
              <BarcodeSVG value={product.barcode || "8900000000000"} width={260} height={80} />
            </Box>

            <Divider sx={{ my: 1.5, borderStyle: "dashed" }} />

            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", px: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: "text.secondary" }}>
                SELLING PRICE:
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 800, color: "primary.main" }}>
                ₹{Number(product.sellingPrice || 0).toFixed(2)}
              </Typography>
            </Box>

            <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mt: 0.5 }}>
              GST Included ({product.gstPercent}%) • Unit: {product.unit || "units"}
            </Typography>
          </Paper>

          {/* Quick Actions below card */}
          <Box sx={{ display: "flex", gap: 1.5, mt: 3, flexWrap: "wrap", justifyContent: "center" }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={copied ? <CheckIcon color="success" /> : <CopyIcon />}
              onClick={handleCopy}
            >
              {copied ? "Copied!" : "Copy Barcode Number"}
            </Button>

            {onRegenerate && (
              <Button
                variant="outlined"
                color="secondary"
                size="small"
                startIcon={<AutoGenerateIcon />}
                onClick={() => {
                  const newCode = generateEAN13(product.sku + Date.now().toString());
                  onRegenerate(newCode);
                }}
              >
                Regenerate New Barcode
              </Button>
            )}
          </Box>
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose} color="inherit" sx={{ fontWeight: 600 }}>
          Close
        </Button>
        <Button
          variant="contained"
          color="primary"
          startIcon={<PrintIcon />}
          onClick={handlePrintLabel}
          sx={{ fontWeight: 700 }}
        >
          Print Barcode Label
        </Button>
      </DialogActions>
    </Dialog>
  );
};
