import React, { Component, ErrorInfo, ReactNode } from "react";
import { Box, Paper, Typography, Button, Container } from "@mui/material";
import { Refresh as RefreshIcon, Warning as WarningIcon } from "@mui/icons-material";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error in React component tree:", error, errorInfo);
    this.setState({ errorInfo });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <Container maxWidth="md" sx={{ mt: 8, mb: 4 }}>
          <Paper
            elevation={3}
            sx={{
              p: 4,
              borderRadius: 3,
              border: "1px solid #fecaca",
              backgroundColor: "#fff5f5",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
              <WarningIcon color="error" sx={{ fontSize: 40 }} />
              <Typography variant="h5" color="error" sx={{ fontWeight: 700 }}>
                Something went wrong in the application
              </Typography>
            </Box>
            <Typography variant="body1" sx={{ mb: 2, color: "#374151" }}>
              An uncaught rendering exception occurred. You can reload the page or click below to refresh the application state.
            </Typography>

            {this.state.error && (
              <Box
                sx={{
                  p: 2,
                  mb: 3,
                  backgroundColor: "#1e293b",
                  color: "#f8fafc",
                  borderRadius: 2,
                  fontFamily: "monospace",
                  fontSize: "0.85rem",
                  overflowX: "auto",
                  maxHeight: "300px",
                }}
              >
                <Typography variant="subtitle2" sx={{ color: "#f87171", mb: 1, fontFamily: "monospace" }}>
                  {this.state.error.toString()}
                </Typography>
                {this.state.errorInfo?.componentStack && (
                  <pre style={{ margin: 0, whiteSpace: "pre-wrap", fontSize: "0.75rem", color: "#cbd5e1" }}>
                    {this.state.errorInfo.componentStack}
                  </pre>
                )}
              </Box>
            )}

            <Button
              variant="contained"
              color="error"
              startIcon={<RefreshIcon />}
              onClick={() => window.location.reload()}
              sx={{ fontWeight: 600, px: 3, py: 1 }}
            >
              Reload Page
            </Button>
          </Paper>
        </Container>
      );
    }

    return this.props.children;
  }
}
