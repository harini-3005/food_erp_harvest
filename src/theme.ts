import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    primary: {
      main: "#D0A51D", // Metallic Gold / Main Yellow Theme
      light: "#FAD707", // Bright Yellow
      dark: "#A38012",
      contrastText: "#1F2E6C", // Navy Blue text for crisp readability on yellow
    },
    secondary: {
      main: "#1F2E6C", // Navy Blue
      light: "#334A9C",
      dark: "#141E47",
      contrastText: "#FFFFFF",
    },
    background: {
      default: "#FAFAF9", // Off-white background
      paper: "#FFFFFF", // Clean crisp white for cards
    },
    success: {
      main: "#10B981", // Success green
    },
    error: {
      main: "#EF4444", // Danger red
    },
    text: {
      primary: "#1F2E6C", // Navy Blue text
      secondary: "#734A27", // Chocolate Brown secondary text
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: { fontSize: "1.75rem", fontWeight: 800, color: "#1F2E6C", letterSpacing: "-0.02em" },
    h2: { fontSize: "1.25rem", fontWeight: 700, color: "#1F2E6C", letterSpacing: "-0.01em" },
    h3: { fontSize: "1.0625rem", fontWeight: 700, color: "#1F2E6C" },
    h6: { fontSize: "0.875rem", fontWeight: 700, color: "#1F2E6C" },
    subtitle1: { fontSize: "0.8125rem", color: "#734A27", fontWeight: 600 },
    body1: { fontSize: "0.8125rem", color: "#1F2E6C" },
    body2: { fontSize: "0.75rem", color: "#734A27" },
    caption: { fontSize: "0.6875rem", color: "#734A27", fontWeight: 500 },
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
          boxShadow: "0 1px 3px 0 rgba(31, 46, 108, 0.08)",
          border: "1px solid #E8E6E1", // Soft off-white border
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 700,
          backgroundColor: "#FAD707", // Bright Yellow theme header
          color: "#1F2E6C", // Navy Blue text
          padding: "6px 10px",
          fontSize: "0.75rem",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        },
        root: {
          padding: "6px 10px",
          borderColor: "#EFECE3", // Clean divider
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
