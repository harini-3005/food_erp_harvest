import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Typography,
  Divider,
  Tooltip,
  Chip,
} from "@mui/material";
import {
  Translate as TranslateIcon,
  ArrowDropDown as ArrowDropDownIcon,
  Check as CheckIcon,
  Language as GlobeIcon,
  RestartAlt as ResetIcon,
} from "@mui/icons-material";

declare global {
  interface Window {
    google: any;
    googleTranslateElementInit: () => void;
  }
}

export interface LanguageOption {
  code: string;
  label: string;
  native: string;
  flag?: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "en", label: "English", native: "English (Original)" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
  { code: "te", label: "Telugu", native: "తెలుగు" },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml", label: "Malayalam", native: "മലയാളം" },
  { code: "mr", label: "Marathi", native: "मराठी" },
  { code: "gu", label: "Gujarati", native: "ગુજરાતી" },
  { code: "bn", label: "Bengali", native: "বাংলা" },
  { code: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "es", label: "Spanish", native: "Español" },
  { code: "fr", label: "French", native: "Français" },
  { code: "ar", label: "Arabic", native: "العربية" },
  { code: "zh-CN", label: "Chinese", native: "中文" },
  { code: "de", label: "German", native: "Deutsch" },
  { code: "pt", label: "Portuguese", native: "Português" },
  { code: "ja", label: "Japanese", native: "日本語" },
  { code: "ru", label: "Russian", native: "Русский" },
];

export const GoogleTranslateToggle: React.FC = () => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [currentLang, setCurrentLang] = useState<string>("en");
  const open = Boolean(anchorEl);

  // Detect initial language from googtrans cookie
  useEffect(() => {
    const getInitialLang = () => {
      const match = document.cookie.match(/(?:^|; )googtrans=([^;]*)/);
      if (match && match[1]) {
        const parts = match[1].split("/");
        const lang = parts[parts.length - 1];
        if (lang && SUPPORTED_LANGUAGES.some((l) => l.code === lang)) {
          return lang;
        }
      }
      return "en";
    };

    setCurrentLang(getInitialLang());
  }, []);

  // Initialize Google Translate Script and hide intrusive Google banners
  useEffect(() => {
    // Add custom CSS styles to hide the Google Translate top frame and tooltips
    if (!document.getElementById("google-translate-custom-styles")) {
      const styleEl = document.createElement("style");
      styleEl.id = "google-translate-custom-styles";
      styleEl.innerHTML = `
        /* Hide Google Translate top banner frame */
        .skiptranslate.goog-te-banner-frame {
          display: none !important;
        }
        body {
          top: 0px !important;
        }
        /* Hide Google tooltip popups on hover */
        #goog-gt-tt, .goog-te-balloon-frame {
          display: none !important;
        }
        .goog-text-highlight {
          background: none !important;
          box-shadow: none !important;
        }
        /* Hide the default google translate dropdown widget container */
        #google_translate_element {
          display: none !important;
        }
      `;
      document.head.appendChild(styleEl);
    }

    // Prepare container for Google Translate widget
    if (!document.getElementById("google_translate_element")) {
      const div = document.createElement("div");
      div.id = "google_translate_element";
      div.style.display = "none";
      document.body.appendChild(div);
    }

    // Set up window callback
    window.googleTranslateElementInit = () => {
      if (window.google && window.google.translate && window.google.translate.TranslateElement) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: "en",
            includedLanguages: SUPPORTED_LANGUAGES.map((l) => l.code).join(","),
            autoDisplay: false,
          },
          "google_translate_element"
        );
      }
    };

    // Load Google Translate script if not present
    if (!document.getElementById("google-translate-script")) {
      const script = document.createElement("script");
      script.id = "google-translate-script";
      script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const changeLanguage = (langCode: string) => {
    handleClose();
    setCurrentLang(langCode);

    // Helper to set googtrans cookie
    const setCookie = (code: string) => {
      const cookieVal = code === "en" ? "" : `/en/${code}`;
      const hostname = window.location.hostname;
      // Set for path=/
      document.cookie = `googtrans=${cookieVal}; path=/;`;
      // Set for domain
      if (hostname && hostname !== "localhost" && hostname !== "127.0.0.1") {
        document.cookie = `googtrans=${cookieVal}; domain=${hostname}; path=/;`;
        document.cookie = `googtrans=${cookieVal}; domain=.${hostname}; path=/;`;
      }
    };

    // 1. Try triggering the Google Translate select dropdown directly
    const triggerTranslateSelect = (code: string): boolean => {
      const selectElement = document.querySelector(
        "#google_translate_element select.goog-te-combo"
      ) as HTMLSelectElement | null;

      if (selectElement) {
        selectElement.value = code;
        selectElement.dispatchEvent(new Event("change"));
        return true;
      }
      return false;
    };

    if (langCode === "en") {
      // Clear translation / restore original
      setCookie("en");
      document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      if (window.location.hostname && window.location.hostname !== "localhost") {
        document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=${window.location.hostname}; path=/;`;
      }
      if (triggerTranslateSelect("en")) {
        return;
      }
      window.location.reload();
      return;
    }

    // For non-English languages
    setCookie(langCode);
    const success = triggerTranslateSelect(langCode);

    if (!success) {
      // Try polling briefly in case the script is initializing
      let attempts = 0;
      const interval = setInterval(() => {
        attempts++;
        if (triggerTranslateSelect(langCode)) {
          clearInterval(interval);
        } else if (attempts >= 10) {
          clearInterval(interval);
          // Fallback: reload page so Google Translate picks up the googtrans cookie
          window.location.reload();
        }
      }, 200);
    }
  };

  const currentOption =
    SUPPORTED_LANGUAGES.find((l) => l.code === currentLang) || SUPPORTED_LANGUAGES[0];

  return (
    <Box sx={{ display: "inline-flex", alignItems: "center" }}>
      <Tooltip title="Translate Page Language (Google Translate)">
        <Button
          size="small"
          variant="outlined"
          color="primary"
          startIcon={<TranslateIcon sx={{ fontSize: "18px !important" }} />}
          endIcon={<ArrowDropDownIcon />}
          onClick={handleClick}
          id="google-translate-toggle-btn"
          aria-controls={open ? "google-translate-menu" : undefined}
          aria-haspopup="true"
          aria-expanded={open ? "true" : undefined}
          sx={{
            fontWeight: 600,
            textTransform: "none",
            borderColor: currentLang !== "en" ? "primary.main" : "divider",
            bgcolor: currentLang !== "en" ? "primary.50" : "transparent",
            "&:hover": {
              bgcolor: currentLang !== "en" ? "primary.100" : "action.hover",
            },
            px: 1.5,
            py: 0.5,
            height: 36,
            borderRadius: 1.5,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {currentOption.label}
            </Typography>
            {currentLang !== "en" && (
              <Chip
                label={currentOption.native}
                size="small"
                color="primary"
                sx={{
                  height: 20,
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  px: 0.5,
                }}
              />
            )}
          </Box>
        </Button>
      </Tooltip>

      <Menu
        id="google-translate-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        slotProps={{
          list: {
            "aria-labelledby": "google-translate-toggle-btn",
            sx: { py: 0.5, minWidth: 240, maxHeight: 420 },
          },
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
        <Box sx={{ px: 2, py: 1, display: "flex", alignItems: "center", gap: 1 }}>
          <GlobeIcon sx={{ fontSize: 18, color: "text.secondary" }} />
          <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", textTransform: "uppercase" }}>
            Select Page Language
          </Typography>
        </Box>
        <Divider sx={{ mb: 0.5 }} />

        {/* Reset / English Option */}
        <MenuItem
          onClick={() => changeLanguage("en")}
          selected={currentLang === "en"}
          sx={{ py: 1, px: 2 }}
        >
          <ListItemIcon sx={{ minWidth: 32 }}>
            {currentLang === "en" ? (
              <CheckIcon fontSize="small" color="primary" />
            ) : (
              <ResetIcon fontSize="small" color="action" />
            )}
          </ListItemIcon>
          <ListItemText
            primary="English"
            secondary="Original Language"
            slotProps={{
              primary: {
                variant: "body2",
                sx: { fontWeight: currentLang === "en" ? 700 : 600 },
              },
              secondary: { variant: "caption" },
            }}
          />
        </MenuItem>

        <Divider sx={{ my: 0.5 }} />

        {/* Indian & International Languages */}
        {SUPPORTED_LANGUAGES.filter((l) => l.code !== "en").map((lang) => {
          const isSelected = currentLang === lang.code;
          return (
            <MenuItem
              key={lang.code}
              onClick={() => changeLanguage(lang.code)}
              selected={isSelected}
              sx={{ py: 0.85, px: 2 }}
            >
              <ListItemIcon sx={{ minWidth: 32 }}>
                {isSelected ? <CheckIcon fontSize="small" color="primary" /> : null}
              </ListItemIcon>
              <ListItemText
                primary={
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <Typography variant="body2" sx={{ fontWeight: isSelected ? 700 : 500 }}>
                      {lang.label}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 700,
                        color: isSelected ? "primary.main" : "text.secondary",
                        fontSize: "0.8rem",
                      }}
                    >
                      {lang.native}
                    </Typography>
                  </Box>
                }
              />
            </MenuItem>
          );
        })}
      </Menu>
    </Box>
  );
};
