// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: src/context/ThemeContext.tsx
// Description: Centralized Theme Color Palette & Typography (Font) Context
//              persisted across Login and Home screens via AsyncStorage & localStorage.
// ==============================================================================

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const THEME_STORAGE_KEY = "@retail_backoffice_theme_prefs_v1";

export const THEME_COLORS = {
  burgundyDark: "#57001F",
  burgundy: "#79002B",
  burgundyLight: "#9E1946",
  rosePink: "#D94B70",
  softPink: "#D94B70",
  blushPink: "#F2A6BA",
  blushBg: "#FCE4EB",
  pageBg: "#FFF4F6",
  cardBg: "#ffffff",
  border: "#F5C6D3",
  textDark: "#1e293b",
  textMuted: "#64748b",
  amber: "#f59e0b",
  violet: "#7c3aed",
  success: "#16a34a",
  danger: "#dc2626",
};

export type ThemePalette = typeof THEME_COLORS;

export interface ThemePreset {
  id: string;
  name: string;
  swatch: string;
  dots: [string, string, string];
  cardBg: string;
  cardBorder: string;
  colors: ThemePalette;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(r1 * (1 - w) + r2 * w, g1 * (1 - w) + g2 * w, b1 * (1 - w) + b2 * w);
}

function createPreset(
  id: string,
  name: string,
  primary: string,
  secondary: string,
  bg: string
): ThemePreset {
  return {
    id,
    name,
    swatch: primary,
    dots: [primary, secondary, "#ffffff"],
    cardBg: bg,
    cardBorder: mixHex(secondary, "#ffffff", 0.45),
    colors: {
      ...THEME_COLORS,
      burgundyDark: mixHex(primary, "#000000", 0.24),
      burgundy: primary,
      burgundyLight: mixHex(primary, "#ffffff", 0.16),
      rosePink: secondary,
      softPink: secondary,
      blushPink: mixHex(secondary, "#ffffff", 0.32),
      blushBg: mixHex(secondary, "#ffffff", 0.65),
      pageBg: bg,
      border: mixHex(secondary, "#ffffff", 0.52),
    },
  };
}

export const THEME_PRESETS: ThemePreset[] = [
  createPreset("burgundy", "Soft Burgundy", "#79002B", "#D94B70", "#FFF4F6"),
  createPreset("dusty_rose", "Dusty Rose", "#873B55", "#E8A1B1", "#FFF1F4"),
  createPreset("ocean_teal", "Ocean Teal", "#176B68", "#A8E6D0", "#F0FAF7"),
  createPreset("sky", "Light Sky Blue", "#315F91", "#ACD8F2", "#F1F7FD"),
  createPreset("sage_green", "Sage Green", "#526B3D", "#C7D8A5", "#F5F8EF"),
  createPreset("midnight_navy", "Midnight Navy", "#263B65", "#7898CA", "#F5F8FE"),
  createPreset("forest_sage", "Forest Sage", "#315B46", "#91B9A0", "#F4F9F5"),
  createPreset("royal_plum", "Royal Plum", "#59345F", "#A982B5", "#FAF5FC"),
  createPreset("mocha_cream", "Mocha Cream", "#70513D", "#C49B7B", "#FBF7F2"),
  createPreset("deep_emerald", "Deep Emerald", "#075B50", "#55A99A", "#F2FAF8"),
  createPreset("charcoal_blue", "Charcoal Blue", "#34465A", "#8FA8BD", "#F5F8FA"),
  createPreset("royal_lavender", "Royal Lavender", "#65519A", "#CFC2F5", "#F7F4FF"),
  createPreset("mint", "Light Mint Aqua", "#48A999", "#99F6E4", "#F4FBF8"),
  createPreset("lavender", "Light Lavender", "#8B7EC8", "#DDD6FE", "#FAF8FF"),
];

export interface FontPreset {
  id: string;
  name: string;
  webFamily: string;
  nativeFamily: string | undefined;
}

export const FONT_PRESETS: FontPreset[] = [
  {
    id: "segoe",
    name: "Segoe Clean Sans (Default)",
    webFamily: '"Segoe UI", system-ui, -apple-system, sans-serif',
    nativeFamily: undefined,
  },
  {
    id: "nunito",
    name: "Nunito Soft Rounded",
    webFamily: '"Nunito", "Trebuchet MS", sans-serif',
    nativeFamily: "sans-serif",
  },
  {
    id: "poppins",
    name: "Poppins Geometric",
    webFamily: '"Poppins", "Verdana", sans-serif',
    nativeFamily: "sans-serif-medium",
  },
  {
    id: "merriweather",
    name: "Merriweather Classic Serif",
    webFamily: '"Merriweather", "Georgia", serif',
    nativeFamily: "serif",
  },
  {
    id: "jetbrains",
    name: "JetBrains Crisp Mono",
    webFamily: '"JetBrains Mono", "Consolas", monospace',
    nativeFamily: "monospace",
  },
  {
    id: "inter",
    name: "Inter – Modern Professional",
    webFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    nativeFamily: "sans-serif",
  },
  {
    id: "manrope",
    name: "Manrope – Premium Elegant",
    webFamily: '"Manrope", "Segoe UI", sans-serif',
    nativeFamily: "sans-serif-medium",
  },
  {
    id: "plus_jakarta",
    name: "Plus Jakarta Sans – Contemporary",
    webFamily: '"Plus Jakarta Sans", "Segoe UI", sans-serif',
    nativeFamily: "sans-serif-medium",
  },
  {
    id: "nunito_sans",
    name: "Nunito Sans – Soft & Friendly",
    webFamily: '"Nunito Sans", "Segoe UI", sans-serif',
    nativeFamily: "sans-serif",
  },
  {
    id: "roboto",
    name: "Roboto – Clean & Simple",
    webFamily: '"Roboto", "Helvetica Neue", Arial, sans-serif',
    nativeFamily: "sans-serif",
  },
];

function readInitialWebPrefs(): { themeId: string; fontId: string } {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const t = THEME_PRESETS.some((p) => p.id === parsed?.themeId) ? parsed.themeId : "burgundy";
        const f = FONT_PRESETS.some((p) => p.id === parsed?.fontId) ? parsed.fontId : "segoe";
        return { themeId: t, fontId: f };
      }
    } catch {
      // ignore storage errors
    }
  }
  return { themeId: "burgundy", fontId: "segoe" };
}

const THEME_FILTERS: Record<string, string | undefined> = {
  burgundy: undefined,
  dusty_rose: "hue-rotate(-8deg) saturate(0.72) brightness(1.08)",
  ocean_teal: "hue-rotate(175deg) saturate(0.85) brightness(1.02)",
  sky: "hue-rotate(210deg) saturate(0.8) brightness(1.1)",
  sage_green: "hue-rotate(105deg) saturate(0.6) brightness(1.06)",
  midnight_navy: "hue-rotate(225deg) saturate(0.85) brightness(0.96)",
  forest_sage: "hue-rotate(140deg) saturate(0.68) brightness(1.02)",
  royal_plum: "hue-rotate(290deg) saturate(0.78) brightness(1.04)",
  mocha_cream: "hue-rotate(32deg) saturate(0.65) brightness(1.08)",
  deep_emerald: "hue-rotate(165deg) saturate(0.95) brightness(0.98)",
  charcoal_blue: "hue-rotate(215deg) saturate(0.42) brightness(1.05)",
  royal_lavender: "hue-rotate(265deg) saturate(0.75) brightness(1.08)",
  mint: "hue-rotate(170deg) saturate(0.75) brightness(1.12)",
  lavender: "hue-rotate(270deg) saturate(0.65) brightness(1.12)",
};

interface ThemeContextValue {
  themeId: string;
  fontId: string;
  theme: ThemePalette;
  font: FontPreset;
  fontFamily: string | undefined;
  imageFilter: string | undefined;
  setThemeAndFont: (nextThemeId: string, nextFontId: string) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue>({
  themeId: "burgundy",
  fontId: "segoe",
  theme: THEME_COLORS,
  font: FONT_PRESETS[0],
  fontFamily: Platform.select({ web: FONT_PRESETS[0].webFamily, default: undefined }),
  imageFilter: undefined,
  setThemeAndFont: async () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => readInitialWebPrefs(), []);
  const [themeId, setThemeId] = useState<string>(initial.themeId);
  const [fontId, setFontId] = useState<string>(initial.fontId);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw);
        if (parsed?.themeId && THEME_PRESETS.some((t) => t.id === parsed.themeId)) {
          setThemeId(parsed.themeId);
        }
        if (parsed?.fontId && FONT_PRESETS.some((f) => f.id === parsed.fontId)) {
          setFontId(parsed.fontId);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const theme = useMemo(
    () => THEME_PRESETS.find((t) => t.id === themeId)?.colors || THEME_COLORS,
    [themeId]
  );

  const font = useMemo(
    () => FONT_PRESETS.find((f) => f.id === fontId) || FONT_PRESETS[0],
    [fontId]
  );

  const fontFamily = Platform.OS === "web" ? font.webFamily : font.nativeFamily;

  useEffect(() => {
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const linkId = "backoffice-google-fonts";
      if (!document.getElementById(linkId)) {
        const link = document.createElement("link");
        link.id = linkId;
        link.rel = "stylesheet";
        link.href =
          "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&family=Merriweather:wght@400;700;900&family=Nunito+Sans:wght@400;500;600;700;800&family=Nunito:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Poppins:wght@400;500;600;700;800&family=Roboto:wght@400;500;700&display=swap";
        document.head.appendChild(link);
      }
      const root = document.documentElement;
      root.style.setProperty("--theme-primary", theme.burgundy);
      root.style.setProperty("--theme-primary-dark", theme.burgundyDark);
      root.style.setProperty("--theme-primary-light", theme.burgundyLight);
      root.style.setProperty("--theme-secondary", theme.softPink);
      root.style.setProperty("--theme-blush", theme.blushBg);
      root.style.setProperty("--theme-bg", theme.pageBg);
      root.style.setProperty("--theme-border", theme.border);
      root.style.setProperty("--app-font", font.webFamily);
      document.body.style.fontFamily = font.webFamily;
      document.body.style.backgroundColor = theme.pageBg;
    }
  }, [theme, font.webFamily]);

  const setThemeAndFont = async (nextThemeId: string, nextFontId: string) => {
    setThemeId(nextThemeId);
    setFontId(nextFontId);
    const serialized = JSON.stringify({ themeId: nextThemeId, fontId: nextFontId });
    try {
      if (Platform.OS === "web" && typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(THEME_STORAGE_KEY, serialized);
      }
      await AsyncStorage.setItem(THEME_STORAGE_KEY, serialized);
    } catch {
      // ignore storage errors
    }
  };

  const imageFilter = THEME_FILTERS[themeId];

  const value = useMemo(
    () => ({
      themeId,
      fontId,
      theme,
      font,
      fontFamily,
      imageFilter,
      setThemeAndFont,
    }),
    [themeId, fontId, theme, font, fontFamily, imageFilter]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
