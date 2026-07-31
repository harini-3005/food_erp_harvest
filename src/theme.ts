import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    primary: {
      main: "#2563EB", // Rich Executive Royal Blue
      light: "#60A5FA",
      dark: "#1D4ED8",
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: "#0F172A", // Deep Navy Slate for sidebar theme
      contrastText: "#FFFFFF",
    },
    background: {
      default: "#F8FAFC", // Off-white/slate light background
      paper: "#FFFFFF", // Clean white for cards
    },
    success: {
      main: "#10B981", // Success green
    },
    error: {
      main: "#EF4444", // Danger red
    },
    text: {
      primary: "#0F172A", // Dark Slate
      secondary: "#475569", // High-contrast medium slate gray
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: { fontSize: "1.75rem", fontWeight: 800, color: "#0F172A", letterSpacing: "-0.02em" },
    h2: { fontSize: "1.25rem", fontWeight: 700, color: "#0F172A", letterSpacing: "-0.01em" },
    h3: { fontSize: "1.0625rem", fontWeight: 700, color: "#0F172A" },
    h6: { fontSize: "0.875rem", fontWeight: 700, color: "#0F172A" },
    subtitle1: { fontSize: "0.8125rem", color: "#475569", fontWeight: 600 },
    body1: { fontSize: "0.8125rem", color: "#1E293B" },
    body2: { fontSize: "0.75rem", color: "#475569" },
    caption: { fontSize: "0.6875rem", color: "#475569", fontWeight: 500 },
    button: { textTransform: "none", fontWeight: 600, fontSize: "0.8125rem" },
  },
  components: {
    MuiButton: {
      defaultProps: {
        size: "small",
      },
      styleOverrides: {
        root: {
          borderRadius: 6,
          padding: "4px 10px",
          boxShadow: "none",
          "&:hover": {
            boxShadow: "none",
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          boxShadow: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
          border: "1px solid #E2E8F0",
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 700,
          backgroundColor: "#F1F5F9",
          color: "#475569",
          padding: "6px 10px",
          fontSize: "0.75rem",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        },
        root: {
          padding: "6px 10px",
          borderColor: "#F1F5F9",
          fontSize: "0.775rem",
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: "12px",
          "&:last-child": {
            paddingBottom: "12px",
          },
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        size: "small",
      },
    },
    MuiFormControl: {
      defaultProps: {
        size: "small",
      },
    },
    MuiSelect: {
      defaultProps: {
        size: "small",
      },
    },
    MuiIconButton: {
      defaultProps: {
        size: "small",
      },
    },
    MuiChip: {
      defaultProps: {
        size: "small",
      },
      styleOverrides: {
        root: {
          borderRadius: 4,
          fontWeight: 600,
          fontSize: "0.75rem",
        },
      },
    },
    MuiListItem: {
      styleOverrides: {
        root: {
          paddingTop: "2px",
          paddingBottom: "2px",
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          paddingTop: "4px",
          paddingBottom: "4px",
          borderRadius: "6px",
        },
      },
    },
  },
});
