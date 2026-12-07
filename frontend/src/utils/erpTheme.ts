// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: src/utils/erpTheme.ts
// Description: Maps Unipro ERP CSS theme paths returned by sp_load_UserTheme
//              to React Native theme palettes. Fallback: ~/Theme/Theme_Yellow.css
// ==============================================================================

export interface ErpThemePalette {
  name: string;
  rawPath: string;
  primary: string;
  headerBg: string;
  headerText: string;
  accent: string;
  badgeBg: string;
  badgeText: string;
}

export const DEFAULT_ERP_THEME = "~/Theme/Theme_Yellow.css";

const THEME_MAP: Record<string, ErpThemePalette> = {
  "theme_blue": {
    name: "Blue",
    rawPath: "~/Theme/Theme_Blue.css",
    primary: "#1d4ed8",
    headerBg: "#1e3a8a",
    headerText: "#ffffff",
    accent: "#3b82f6",
    badgeBg: "#dbeafe",
    badgeText: "#1e40af",
  },
  "theme_yellow": {
    name: "Yellow",
    rawPath: "~/Theme/Theme_Yellow.css",
    primary: "#ca8a04",
    headerBg: "#854d0e",
    headerText: "#ffffff",
    accent: "#eab308",
    badgeBg: "#fef9c3",
    badgeText: "#854d0e",
  },
  "theme_red": {
    name: "Red",
    rawPath: "~/Theme/Theme_Red.css",
    primary: "#b91c1c",
    headerBg: "#7f1d1d",
    headerText: "#ffffff",
    accent: "#ef4444",
    badgeBg: "#fee2e2",
    badgeText: "#991b1b",
  },
  "theme_green": {
    name: "Green",
    rawPath: "~/Theme/Theme_Green.css",
    primary: "#15803d",
    headerBg: "#14532d",
    headerText: "#ffffff",
    accent: "#22c55e",
    badgeBg: "#dcfce7",
    badgeText: "#166534",
  },
};

export function resolveErpTheme(themePath?: string): ErpThemePalette {
  const normalized = (themePath || DEFAULT_ERP_THEME).toLowerCase();
  if (normalized.includes("blue")) return THEME_MAP.theme_blue;
  if (normalized.includes("red")) return THEME_MAP.theme_red;
  if (normalized.includes("green")) return THEME_MAP.theme_green;
  return THEME_MAP.theme_yellow;
}
