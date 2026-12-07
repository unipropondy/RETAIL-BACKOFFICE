// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: src/components/ThemeAndConfigModals.tsx
// Description: Shared Theme & Typography Picker Modal and Config Modal
//              used on both Login and Backoffice Home screens.
// ==============================================================================

import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  FONT_PRESETS,
  THEME_PRESETS,
  useAppTheme,
} from "../context/ThemeContext";
import { getBackendBaseUrl, SERVER_URL_STORAGE_KEY } from "../config/appConfig";
import { useAppConfig } from "../config/ConfigContext";
import {
  BackofficeCompanyInfo,
  BackofficeLicenseInfo,
  BackofficeServerInfo,
  BackofficeWebConfig,
} from "../config/configTypes";
import { AnimatedModalCard, ShimmerPulseBox } from "./AnimatedLoader";

interface ThemeTypographyModalProps {
  visible: boolean;
  onClose: () => void;
  previewCompany?: string;
}

export function ThemeTypographyModal({
  visible,
  onClose,
  previewCompany = "KALAI'S MINI MART",
}: ThemeTypographyModalProps) {
  const { themeId, fontId, theme, fontFamily, setThemeAndFont } = useAppTheme();
  const [draftThemeId, setDraftThemeId] = useState(themeId);
  const [draftFontId, setDraftFontId] = useState(fontId);

  useEffect(() => {
    if (visible) {
      setDraftThemeId(themeId);
      setDraftFontId(fontId);
    }
  }, [visible, themeId, fontId]);

  const activeDraftTheme =
    THEME_PRESETS.find((t) => t.id === draftThemeId)?.colors || theme;

  const handleApply = async () => {
    await setThemeAndFont(draftThemeId, draftFontId);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <AnimatedModalCard visible={visible} style={[styles.modalCard, { borderColor: activeDraftTheme.border }]}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.headerIconBox,
                  { backgroundColor: activeDraftTheme.blushBg },
                ]}
              >
                <MaterialCommunityIcons
                  name="palette-outline"
                  size={22}
                  color={activeDraftTheme.burgundy}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.modalTitle,
                    { color: activeDraftTheme.burgundyDark, fontFamily },
                  ]}
                >
                  Theme & Typography
                </Text>
                <Text
                  style={[
                    styles.modalSubtitle,
                    { color: activeDraftTheme.burgundy, fontFamily },
                  ]}
                >
                  Personalize your Backoffice colors and fonts
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <MaterialCommunityIcons name="close" size={18} color="#475569" />
            </TouchableOpacity>
          </View>

          <View style={[styles.divider, { backgroundColor: activeDraftTheme.border }]} />

          <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollBody}>
            {/* Section 1: Theme Color Palette */}
            <View style={styles.sectionHeaderRow}>
              <MaterialCommunityIcons
                name="format-paint"
                size={15}
                color={activeDraftTheme.burgundy}
              />
              <Text
                style={[
                  styles.sectionTitle,
                  { color: activeDraftTheme.burgundyDark, fontFamily },
                ]}
              >
                THEME COLOR PALETTE
              </Text>
            </View>

            <View style={styles.paletteGrid}>
              {THEME_PRESETS.map((preset) => {
                const isSelected = preset.id === draftThemeId;
                return (
                  <TouchableOpacity
                    key={preset.id}
                    style={[
                      styles.paletteCard,
                      {
                        backgroundColor: preset.cardBg,
                        borderColor: isSelected
                          ? preset.colors.burgundy
                          : preset.cardBorder,
                        borderWidth: isSelected ? 2 : 1,
                      },
                    ]}
                    onPress={() => setDraftThemeId(preset.id)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.dotsRow}>
                      {preset.dots.map((dot, idx) => (
                        <View
                          key={idx}
                          style={[
                            styles.colorDot,
                            {
                              backgroundColor: dot,
                              borderColor:
                                dot === "#ffffff"
                                  ? "rgba(100,116,139,0.45)"
                                  : "rgba(0,0,0,0.08)",
                            },
                          ]}
                        />
                      ))}
                    </View>
                    <Text
                      style={[
                        styles.paletteName,
                        { color: preset.colors.burgundyDark, fontFamily },
                      ]}
                      numberOfLines={1}
                    >
                      {preset.name}
                    </Text>
                    {isSelected ? (
                      <View
                        style={[
                          styles.activeBadge,
                          { backgroundColor: preset.colors.burgundy },
                        ]}
                      >
                        <MaterialCommunityIcons name="check" size={11} color="#ffffff" />
                        <Text style={styles.activeBadgeText}>ACTIVE</Text>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Section 2: Typography / Font Style */}
            <View style={[styles.sectionHeaderRow, { marginTop: 16 }]}>
              <MaterialCommunityIcons
                name="format-letter-case"
                size={16}
                color={activeDraftTheme.burgundy}
              />
              <Text
                style={[
                  styles.sectionTitle,
                  { color: activeDraftTheme.burgundyDark, fontFamily },
                ]}
              >
                TYPOGRAPHY / FONT STYLE
              </Text>
            </View>

            <View style={styles.fontList}>
              {FONT_PRESETS.map((f) => {
                const isSelected = f.id === draftFontId;
                const itemFont = Platform.OS === "web" ? f.webFamily : f.nativeFamily;
                return (
                  <TouchableOpacity
                    key={f.id}
                    style={[
                      styles.fontRow,
                      {
                        backgroundColor: isSelected ? activeDraftTheme.pageBg : "#ffffff",
                        borderColor: isSelected
                          ? activeDraftTheme.burgundy
                          : activeDraftTheme.border,
                        borderWidth: isSelected ? 1.5 : 1,
                      },
                    ]}
                    onPress={() => setDraftFontId(f.id)}
                    activeOpacity={0.85}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.fontRowTitle,
                          { color: activeDraftTheme.burgundyDark, fontFamily: itemFont },
                        ]}
                      >
                        {f.name}
                      </Text>
                      <Text
                        style={[
                          styles.fontRowPreview,
                          { color: activeDraftTheme.burgundy, fontFamily: itemFont },
                        ]}
                      >
                        {previewCompany}
                      </Text>
                    </View>
                    {isSelected ? (
                      <View
                        style={[
                          styles.fontCheckCircle,
                          { backgroundColor: activeDraftTheme.burgundy },
                        ]}
                      >
                        <MaterialCommunityIcons name="check" size={14} color="#ffffff" />
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <TouchableOpacity
            style={[styles.applyBtn, { backgroundColor: activeDraftTheme.burgundy }]}
            onPress={handleApply}
            activeOpacity={0.88}
          >
            <MaterialCommunityIcons name="check-circle-outline" size={18} color="#ffffff" />
            <Text style={[styles.applyBtnText, { fontFamily }]}>
              Apply & Save Preferences
            </Text>
          </TouchableOpacity>
        </AnimatedModalCard>
      </View>
    </Modal>
  );
}

interface AppConfigModalProps {
  visible: boolean;
  onClose: () => void;
  companyName?: string;
  token?: string;
}

type ConfigCategoryKey = "server" | "company" | "rules" | "mall" | "license";

const CONFIG_CATEGORIES: {
  key: ConfigCategoryKey;
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}[] = [
    { key: "server", label: "Server & DB", icon: "server-network" },
    { key: "company", label: "Company", icon: "domain" },
    { key: "rules", label: "Dashboard & Rules", icon: "tune" },
    { key: "mall", label: "Web.config & Mall", icon: "cloud-upload-outline" },
    { key: "license", label: "License", icon: "shield-check-outline" },
  ];

interface WebConfigFieldDef {
  key: keyof BackofficeWebConfig;
  category: ConfigCategoryKey;
  label: string;
  description: string;
  type: "text" | "number" | "toggle";
}

const WEB_CONFIG_FIELDS: WebConfigFieldDef[] = [
  {
    key: "gridPageSize",
    category: "rules",
    label: "Grid Page Size",
    description: "Rows per page in Backoffice tables (Web.config GridPageSize, 10–500)",
    type: "number",
  },
  {
    key: "yearMode",
    category: "rules",
    label: "Report Year Mode",
    description: "CurYear (current year) or CumYear (cumulative year)",
    type: "text",
  },
  {
    key: "purchasePriceBlock",
    category: "rules",
    label: "Purchase Price Block",
    description: "Restrict purchase price editing/viewing (Web.config PurchasePriceBlock)",
    type: "toggle",
  },
  {
    key: "sessionTimeoutMinutes",
    category: "rules",
    label: "Session Timeout (min)",
    description: "",
    type: "number",
  },
  {
    key: "salesUploadToHQ",
    category: "mall",
    label: "Sales Upload to HQ",
    description: "Upload branch sales data to HQ (SalesUploadToHQ)",
    type: "toggle",
  },
  {
    key: "salesUploadToMall",
    category: "mall",
    label: "Sales Upload to Mall",
    description: "Enable Mall Management sales upload (SalesUploadToMall)",
    type: "toggle",
  },
  {
    key: "salesUploadToMallForUser",
    category: "mall",
    label: "Sales Upload to Mall (User)",
    description: "Allow user-triggered Mall sales upload (SalesUploadToMallForUser)",
    type: "toggle",
  },
  {
    key: "machineId",
    category: "mall",
    label: "Mall Machine ID",
    description: "Terminal/Mall machine identifier (MachineId)",
    type: "text",
  },
  {
    key: "ftpIp",
    category: "mall",
    label: "Mall FTP Host / IP",
    description: "FTP server IP or hostname for Mall Management (FtpIp)",
    type: "text",
  },
  {
    key: "ftpPort",
    category: "mall",
    label: "Mall FTP Port",
    description: "FTP server port (1–65535, default 21)",
    type: "number",
  },
  {
    key: "ftpFolder",
    category: "mall",
    label: "Mall FTP Folder",
    description: "Remote FTP directory path (FtpFolder)",
    type: "text",
  },
  {
    key: "adaptiveUrl",
    category: "mall",
    label: "Adaptive Mall API URL",
    description: "Mall management HTTPS endpoint (AdaptiveUrl)",
    type: "text",
  },
];

interface ParamFieldDef {
  paramCode: string;
  stateKey: keyof ReturnType<typeof useAppConfig>["config"]["params"];
  category: ConfigCategoryKey;
  label: string;
  description: string;
  type: "text" | "number" | "toggle";
}

const PARAM_FIELDS: ParamFieldDef[] = [
  {
    paramCode: "DEFAULTCURRENCY",
    stateKey: "DEFAULTCURRENCY",
    category: "company",
    label: "Default Currency",
    description: "Currency code used across Dashboard & Reports ",
    type: "text",
  },
  {
    paramCode: "SALESDECIMALROUNDOFF",
    stateKey: "SALESDECIMALROUNDOFF",
    category: "rules",
    label: "Sales Decimal Round-Off",
    description: "Decimal places for sales KPIs and Top Sales tables",
    type: "number",
  },
  {
    paramCode: "PURCHASEDECIMALROUNDOFF",
    stateKey: "PURCHASEDECIMALROUNDOFF",
    category: "rules",
    label: "Purchase Decimal Round-Off",
    description: "Decimal places for purchase KPIs and Top Purchase tables",
    type: "number",
  },
  {
    paramCode: "HAVE MEMBER MODULE",
    stateKey: "HAVE_MEMBER_MODULE",
    category: "rules",
    label: "Member Module",
    description: "Enable member module features in Backoffice",
    type: "toggle",
  },
  {
    paramCode: "TRANSFER FOR MULTIPLE LOCATION",
    stateKey: "TRANSFER_FOR_MULTIPLE_LOCATION",
    category: "rules",
    label: "Multi-Location Transfer",
    description: "Allow stock transfer across multiple outlet locations",
    type: "toggle",
  },
  {
    paramCode: "ALLOWBUSSINESSPARTNERINOUTLET",
    stateKey: "ALLOWBUSSINESSPARTNERINOUTLET",
    category: "rules",
    label: "Business Partner in Outlet",
    description: "Show Business Partner sidebar module for Outlet users",
    type: "toggle",
  },
  {
    paramCode: "ALLOWPROMOTIONOUTLET",
    stateKey: "ALLOWPROMOTIONOUTLET",
    category: "rules",
    label: "Promotion in Outlet",
    description: "Show Promotion sidebar module for Outlet users",
    type: "toggle",
  },
];

export function AppConfigModal({
  visible,
  onClose,
  companyName,
  token,
}: AppConfigModalProps) {
  const { width: winW } = useWindowDimensions();
  const isWide = winW >= 680;
  const { theme, fontFamily } = useAppTheme();
  const { config, isLoading, error, refreshConfig, updateParams } = useAppConfig();

  const [activeCategory, setActiveCategory] = useState<ConfigCategoryKey>("server");
  const [searchQuery, setSearchQuery] = useState("");
  const [draftParams, setDraftParams] = useState<Record<string, string>>({});
  const [draftWebConfig, setDraftWebConfig] = useState<Partial<BackofficeWebConfig>>({});
  const [draftLicense, setDraftLicense] = useState<
    Partial<Pick<BackofficeLicenseInfo, "version" | "expiryDate" | "workstationLimit">>
  >({});
  const [draftCompany, setDraftCompany] = useState<
    Partial<Pick<BackofficeCompanyInfo, "companyShortCode" | "locationCode" | "mainLocationCode">>
  >({});
  const [draftServer, setDraftServer] = useState<
    Partial<Pick<BackofficeServerInfo, "dbServer" | "dbPort" | "dbName">>
  >({});
  const [draftCompanyName, setDraftCompanyName] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState(getBackendBaseUrl());
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusOk, setStatusOk] = useState<boolean>(false);

  useEffect(() => {
    if (visible) {
      setStatusMsg(null);
      setDraftParams({});
      setDraftWebConfig({});
      setDraftLicense({});
      setDraftCompany({});
      setDraftServer({});
      setDraftCompanyName(null);
      setSearchQuery("");
      AsyncStorage.getItem(SERVER_URL_STORAGE_KEY)
        .then((saved) => {
          const url = saved || getBackendBaseUrl();
          setServerUrl(url);
          refreshConfig(url);
        })
        .catch(() => {
          const url = getBackendBaseUrl();
          setServerUrl(url);
          refreshConfig(url);
        });
    }
  }, [visible, refreshConfig]);

  const dirtyCount =
    Object.keys(draftParams).length +
    Object.keys(draftWebConfig).length +
    Object.keys(draftLicense).length +
    Object.keys(draftCompany).length +
    Object.keys(draftServer).length +
    (draftCompanyName !== null ? 1 : 0);

  const getWebVal = (f: WebConfigFieldDef): string => {
    if (f.key in draftWebConfig) {
      const v = draftWebConfig[f.key];
      return v !== undefined && v !== null ? String(v) : "";
    }
    const v = config.webConfig?.[f.key];
    return v !== undefined && v !== null ? String(v) : "";
  };

  const setWebVal = (key: keyof BackofficeWebConfig, val: string | number) => {
    setDraftWebConfig((prev) => ({ ...prev, [key]: val }));
  };

  const getParamVal = (f: ParamFieldDef) => {
    if (f.paramCode in draftParams) return draftParams[f.paramCode];
    return config.params[f.stateKey] || "";
  };

  const setParamVal = (paramCode: string, val: string) => {
    setDraftParams((prev) => ({ ...prev, [paramCode]: val }));
  };

  const handleTestConnection = async () => {
    const clean = serverUrl.trim().replace(/\/+$/, "");
    if (!clean) {
      setStatusOk(false);
      setStatusMsg("Please enter a valid server URL.");
      return;
    }
    setTesting(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`${clean}/`);
      const data = await res.json();
      if (res.ok && data?.status === "online") {
        setStatusOk(true);
        setStatusMsg(
          `Connected • DB: ${data.database || "SQL Server"} (${data.sqlServerReachable ? "Online" : "Offline"})`
        );
      } else {
        setStatusOk(false);
        setStatusMsg(`Server responded with status ${res.status}`);
      }
    } catch (err: any) {
      setStatusOk(false);
      setStatusMsg(err?.message || "Unable to reach server.");
    } finally {
      setTesting(false);
    }
  };

  const handleReload = async () => {
    setStatusMsg(null);
    setDraftParams({});
    setDraftWebConfig({});
    setDraftLicense({});
    setDraftCompanyName(null);
    await refreshConfig(serverUrl.trim().replace(/\/+$/, ""));
    setStatusOk(true);
    setStatusMsg("Reloaded live configuration from SQL Server.");
  };

  const handleSave = async () => {
    const clean = serverUrl.trim().replace(/\/+$/, "");
    if (clean && !/^https?:\/\/.+/i.test(clean)) {
      setStatusOk(false);
      setStatusMsg("Server URL must start with http:// or https://");
      return;
    }
    if (draftCompanyName !== null) {
      const cn = draftCompanyName.trim();
      if (!cn) {
        setStatusOk(false);
        setStatusMsg("Company Name cannot be empty.");
        return;
      }
      if (cn.length > 150) {
        setStatusOk(false);
        setStatusMsg("Company Name must be 150 characters or fewer.");
        return;
      }
    }
    for (const [cKey, cLabel] of [
      ["companyShortCode", "Company Short Code"],
      ["locationCode", "Location Code"],
      ["mainLocationCode", "Main Location Code"],
    ] as const) {
      if (draftCompany[cKey] !== undefined) {
        const cv = String(draftCompany[cKey]).trim();
        if (!cv || cv.length > 20) {
          setStatusOk(false);
          setStatusMsg(`${cLabel} must be 1 to 20 characters.`);
          return;
        }
      }
    }
    for (const pKey of ["UNIPROERP VERSION", "COMPANYTYPE"] as const) {
      if (draftParams[pKey] !== undefined) {
        const pv = draftParams[pKey].trim();
        if (!pv || pv.length > 20) {
          setStatusOk(false);
          setStatusMsg(`${pKey} must be 1 to 20 characters.`);
          return;
        }
      }
    }
    if (
      draftParams.DEFAULTCURRENCY !== undefined &&
      !/^[A-Za-z]{2,10}$/.test(draftParams.DEFAULTCURRENCY.trim())
    ) {
      setStatusOk(false);
      setStatusMsg("Default Currency must be 2 to 10 letters (e.g. SGD, USD, INR).");
      return;
    }
    for (const decKey of ["SALESDECIMALROUNDOFF", "PURCHASEDECIMALROUNDOFF"]) {
      if (draftParams[decKey] !== undefined) {
        const n = Number(draftParams[decKey]);
        if (!draftParams[decKey].trim() || !Number.isInteger(n) || n < 0 || n > 6) {
          setStatusOk(false);
          setStatusMsg(`${decKey} must be a whole number between 0 and 6.`);
          return;
        }
      }
    }
    if (draftWebConfig.gridPageSize !== undefined) {
      const g = Number(draftWebConfig.gridPageSize);
      if (!Number.isInteger(g) || g < 10 || g > 500) {
        setStatusOk(false);
        setStatusMsg("Grid Page Size must be a whole number between 10 and 500.");
        return;
      }
    }
    if (draftWebConfig.yearMode !== undefined) {
      const ym = String(draftWebConfig.yearMode).trim();
      if (ym !== "CurYear" && ym !== "CumYear") {
        setStatusOk(false);
        setStatusMsg("Report Year Mode must be CurYear or CumYear.");
        return;
      }
    }
    if (draftWebConfig.machineId !== undefined) {
      const mid = String(draftWebConfig.machineId).trim();
      if (mid.length > 50) {
        setStatusOk(false);
        setStatusMsg("MachineId must be 50 characters or fewer.");
        return;
      }
    }
    if (draftWebConfig.ftpIp !== undefined) {
      const ip = String(draftWebConfig.ftpIp).trim();
      if (ip && !/^[a-zA-Z0-9.-]{3,100}$/.test(ip)) {
        setStatusOk(false);
        setStatusMsg("Mall FTP Host / IP must be a valid IP address or hostname.");
        return;
      }
    }
    if (draftWebConfig.ftpPort !== undefined) {
      const fp = Number(draftWebConfig.ftpPort);
      if (!Number.isInteger(fp) || fp < 1 || fp > 65535) {
        setStatusOk(false);
        setStatusMsg("Mall FTP Port must be between 1 and 65535.");
        return;
      }
    }
    if (draftWebConfig.adaptiveUrl !== undefined) {
      const au = String(draftWebConfig.adaptiveUrl).trim();
      if (au && !/^https?:\/\/.+/i.test(au)) {
        setStatusOk(false);
        setStatusMsg("Adaptive Mall API URL must start with http:// or https://");
        return;
      }
    }
    if (draftWebConfig.sessionTimeoutMinutes !== undefined) {
      const st = Number(draftWebConfig.sessionTimeoutMinutes);
      if (!Number.isInteger(st) || st < 5 || st > 2880) {
        setStatusOk(false);
        setStatusMsg("Session Timeout must be between 5 and 2880 minutes.");
        return;
      }
    }
    if (draftLicense.version !== undefined) {
      const v = String(draftLicense.version).trim();
      if (!v || v.length > 20) {
        setStatusOk(false);
        setStatusMsg("License Version must be 1 to 20 characters.");
        return;
      }
    }
    if (draftLicense.expiryDate !== undefined) {
      const d = String(draftLicense.expiryDate).trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d))) {
        setStatusOk(false);
        setStatusMsg("License Expiry Date must be in YYYY-MM-DD format (e.g. 2026-12-31).");
        return;
      }
    }
    if (draftLicense.workstationLimit !== undefined) {
      const w = Number(draftLicense.workstationLimit);
      if (!Number.isInteger(w) || w < 1 || w > 9999) {
        setStatusOk(false);
        setStatusMsg("Workstation Limit must be a whole number between 1 and 9999.");
        return;
      }
    }
    if (draftServer.dbServer !== undefined && !String(draftServer.dbServer).trim()) {
      setStatusOk(false);
      setStatusMsg("SQL Server Host cannot be empty.");
      return;
    }
    if (draftServer.dbPort !== undefined) {
      const sp = Number(draftServer.dbPort);
      if (!Number.isInteger(sp) || sp < 1 || sp > 65535) {
        setStatusOk(false);
        setStatusMsg("SQL Server Port must be between 1 and 65535.");
        return;
      }
    }
    if (draftServer.dbName !== undefined && !String(draftServer.dbName).trim()) {
      setStatusOk(false);
      setStatusMsg("Database Name cannot be empty.");
      return;
    }

    setSaving(true);
    try {
      if (clean) {
        await AsyncStorage.setItem(SERVER_URL_STORAGE_KEY, clean);
        if (Platform.OS === "web" && typeof window !== "undefined" && window.localStorage) {
          window.localStorage.setItem(SERVER_URL_STORAGE_KEY, clean);
        }
      }
      if (dirtyCount > 0) {
        const res = await updateParams(
          draftParams,
          token,
          draftCompanyName !== null ? draftCompanyName : undefined,
          Object.keys(draftWebConfig).length > 0 ? draftWebConfig : undefined,
          Object.keys(draftLicense).length > 0 ? draftLicense : undefined,
          Object.keys(draftCompany).length > 0 ? draftCompany : undefined,
          Object.keys(draftServer).length > 0 ? draftServer : undefined
        );
        if (!res.ok) {
          setStatusOk(false);
          setStatusMsg(res.message || "Failed to update configuration.");
          setSaving(false);
          return;
        }
      }
      setDraftParams({});
      setDraftWebConfig({});
      setDraftLicense({});
      setDraftCompany({});
      setDraftServer({});
      setDraftCompanyName(null);
      onClose();
    } catch {
      setStatusOk(false);
      setStatusMsg("Failed to save configuration.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaultUrl = async () => {
    try {
      await AsyncStorage.removeItem(SERVER_URL_STORAGE_KEY);
      if (Platform.OS === "web" && typeof window !== "undefined" && window.localStorage) {
        window.localStorage.removeItem(SERVER_URL_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
    const defaultUrl = getBackendBaseUrl();
    setServerUrl(defaultUrl);
    await refreshConfig(defaultUrl);
    setStatusOk(true);
    setStatusMsg("Reset to auto-detected server endpoint.");
  };

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const visibleParamFields = PARAM_FIELDS.filter((f) => {
    if (normalizedSearch) {
      return (
        f.label.toLowerCase().includes(normalizedSearch) ||
        f.paramCode.toLowerCase().includes(normalizedSearch) ||
        f.description.toLowerCase().includes(normalizedSearch)
      );
    }
    return f.category === activeCategory;
  });

  const visibleWebFields = WEB_CONFIG_FIELDS.filter((f) => {
    if (normalizedSearch) {
      return (
        f.label.toLowerCase().includes(normalizedSearch) ||
        String(f.key).toLowerCase().includes(normalizedSearch) ||
        f.description.toLowerCase().includes(normalizedSearch)
      );
    }
    return f.category === activeCategory;
  });

  const renderReadonlyCard = (label: string, keyTag: string, desc: string, value: string) => (
    <View
      key={keyTag}
      style={[styles.settingCard, { borderColor: theme.border, backgroundColor: "#ffffff" }]}
    >
      <Text style={[styles.settingTitle, { color: theme.burgundyDark, fontFamily }]}>
        {label}{" "}
        <Text style={[styles.settingKeyTag, { color: theme.textMuted }]}>({keyTag})</Text>
      </Text>
      <Text style={[styles.settingDesc, { color: theme.textMuted, fontFamily }]}>{desc}</Text>
      <View
        style={[
          styles.readonlyPill,
          { marginTop: 6, backgroundColor: theme.pageBg, borderColor: theme.border },
        ]}
      >
        <Text style={[styles.readonlyText, { color: theme.textDark, fontFamily }]}>
          {value || "—"}
        </Text>
      </View>
    </View>
  );

  const showServerTab = activeCategory === "server" && !normalizedSearch;
  const showCompanyTab = activeCategory === "company" && !normalizedSearch;
  const showLicenseTab = activeCategory === "license" && !normalizedSearch;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <AnimatedModalCard visible={visible} style={[styles.modalCard, styles.configModalCard, { borderColor: theme.border }]}>
          {/* Header */}
          <View style={[styles.headerRow, { flexWrap: "wrap" }]}>
            <View style={styles.headerLeft}>
              <View style={[styles.headerIconBox, { backgroundColor: theme.blushBg }]}>
                <MaterialCommunityIcons name="tune-variant" size={22} color={theme.burgundy} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: theme.burgundyDark, fontFamily }]}>
                  Backoffice Configuration
                </Text>
                <Text style={[styles.modalSubtitle, { color: theme.burgundy, fontFamily }]}>
                  {companyName || config.company.companyName || "Live SQL Server"} • Currency:{" "}
                  {config.params.DEFAULTCURRENCY || "SGD"}
                </Text>
              </View>
            </View>

            <View style={styles.configTopActions}>
              <TouchableOpacity
                style={[styles.topActionBtn, { borderColor: theme.border, backgroundColor: theme.pageBg }]}
                onPress={handleReload}
                disabled={isLoading}
              >
                <MaterialCommunityIcons name="refresh" size={14} color={theme.burgundyDark} />
                <Text style={[styles.topActionText, { color: theme.burgundyDark, fontFamily }]}>
                  Reload
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.topSaveBtn, { backgroundColor: theme.burgundy }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <MaterialCommunityIcons name="content-save-outline" size={14} color="#ffffff" />
                    <Text style={[styles.topSaveText, { fontFamily }]}>
                      Save{dirtyCount > 0 ? ` (${dirtyCount})` : ""}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                <MaterialCommunityIcons name="close" size={18} color="#475569" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <View style={[styles.configBodySplit, !isWide && { flexDirection: "column" }]}>
            {/* Left Category Tabs */}
            <View
              style={[
                styles.categorySidebar,
                !isWide && styles.categorySidebarRow,
                { borderColor: theme.border },
              ]}
            >
              {CONFIG_CATEGORIES.map((cat) => {
                const isSelected = !normalizedSearch && activeCategory === cat.key;
                return (
                  <TouchableOpacity
                    key={cat.key}
                    style={[
                      styles.categoryItem,
                      !isWide && styles.categoryItemCompact,
                      isSelected && { backgroundColor: theme.blushBg, borderColor: theme.border },
                    ]}
                    onPress={() => {
                      setSearchQuery("");
                      setActiveCategory(cat.key);
                    }}
                  >
                    <MaterialCommunityIcons
                      name={cat.icon}
                      size={16}
                      color={isSelected ? theme.burgundyDark : theme.textMuted}
                    />
                    <Text
                      style={[
                        styles.categoryLabel,
                        {
                          color: isSelected ? theme.burgundyDark : theme.textDark,
                          fontWeight: isSelected ? "700" : "600",
                          fontFamily,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Right Pane */}
            <View style={{ flex: 1, minHeight: 0 }}>
              <View
                style={[
                  styles.searchInputWrap,
                  { borderColor: theme.border, backgroundColor: theme.pageBg },
                ]}
              >
                <MaterialCommunityIcons name="magnify" size={17} color={theme.textMuted} />
                <TextInput
                  style={[styles.searchInput, { color: theme.textDark, fontFamily }]}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search live Backoffice settings..."
                  placeholderTextColor={theme.textMuted}
                />
                {searchQuery ? (
                  <TouchableOpacity onPress={() => setSearchQuery("")}>
                    <MaterialCommunityIcons name="close-circle" size={16} color={theme.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>

              {statusMsg || error ? (
                <View
                  style={[
                    styles.statusBanner,
                    {
                      marginBottom: 10,
                      backgroundColor: statusOk && !error ? "#f0fdf4" : "#fef2f2",
                      borderColor: statusOk && !error ? "#bbf7d0" : "#fecaca",
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={statusOk && !error ? "check-circle" : "alert-circle"}
                    size={16}
                    color={statusOk && !error ? "#16a34a" : "#dc2626"}
                  />
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 12,
                      fontWeight: "600",
                      color: statusOk && !error ? "#166534" : "#991b1b",
                      fontFamily,
                    }}
                  >
                    {error || statusMsg}
                  </Text>
                </View>
              ) : null}

              <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
                {isLoading ? (
                  <View style={{ gap: 10, paddingBottom: 6 }}>
                    <ShimmerPulseBox height={68} borderRadius={12} />
                    <ShimmerPulseBox height={68} borderRadius={12} />
                    <ShimmerPulseBox height={68} borderRadius={12} />
                  </View>
                ) : (
                  <View style={{ gap: 10, paddingBottom: 6 }}>
                    {showServerTab ? (
                      <>
                        <View
                          style={[
                            styles.settingCard,
                            { borderColor: theme.border, backgroundColor: "#ffffff" },
                          ]}
                        >
                          <Text style={[styles.settingTitle, { color: theme.burgundyDark, fontFamily }]}>
                            Backend API Server URL
                          </Text>
                          <Text style={[styles.settingDesc, { color: theme.textMuted, fontFamily }]}>
                            Node.js API endpoint used by Backoffice Login & Dashboard
                          </Text>
                          <TextInput
                            style={[
                              styles.configInput,
                              { marginTop: 8, borderColor: theme.border, color: theme.textDark, fontFamily },
                            ]}
                            value={serverUrl}
                            onChangeText={setServerUrl}
                            placeholder="http://localhost:5000"
                            autoCapitalize="none"
                            autoCorrect={false}
                          />
                          <View style={[styles.configBtnRow, { marginTop: 8 }]}>
                            <TouchableOpacity
                              style={[
                                styles.secondaryBtn,
                                { borderColor: theme.border, backgroundColor: theme.pageBg },
                              ]}
                              onPress={handleTestConnection}
                              disabled={testing}
                            >
                              {testing ? (
                                <ActivityIndicator size="small" color={theme.burgundy} />
                              ) : (
                                <>
                                  <MaterialCommunityIcons name="lan-connect" size={15} color={theme.burgundy} />
                                  <Text style={[styles.secondaryBtnText, { color: theme.burgundyDark, fontFamily }]}>
                                    Test Connection
                                  </Text>
                                </>
                              )}
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={[
                                styles.secondaryBtn,
                                { borderColor: theme.border, backgroundColor: "#ffffff" },
                              ]}
                              onPress={handleResetDefaultUrl}
                            >
                              <MaterialCommunityIcons name="restore" size={15} color={theme.textMuted} />
                              <Text style={[styles.secondaryBtnText, { color: theme.textMuted, fontFamily }]}>
                                Reset Default URL
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>

                        <View
                          style={[
                            styles.settingCard,
                            {
                              borderColor:
                                "dbServer" in draftServer || "dbPort" in draftServer
                                  ? theme.burgundy
                                  : theme.border,
                              backgroundColor:
                                "dbServer" in draftServer || "dbPort" in draftServer
                                  ? theme.pageBg
                                  : "#ffffff",
                            },
                          ]}
                        >
                          <Text style={[styles.settingTitle, { color: theme.burgundyDark, fontFamily }]}>
                            SQL Server Host & Port{" "}
                            <Text style={[styles.settingKeyTag, { color: theme.textMuted }]}>
                              (DB_SERVER : DB_PORT)
                            </Text>
                          </Text>
                          <Text style={[styles.settingDesc, { color: theme.textMuted, fontFamily }]}>
                            Live MS SQL Server endpoint in backend .env
                          </Text>
                          <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                            <TextInput
                              style={[
                                styles.configInput,
                                { flex: 2, borderColor: theme.border, color: theme.textDark, fontFamily },
                              ]}
                              value={
                                "dbServer" in draftServer
                                  ? String(draftServer.dbServer ?? "")
                                  : config.server.dbServer
                              }
                              onChangeText={(txt) =>
                                setDraftServer((prev) => ({ ...prev, dbServer: txt }))
                              }
                              placeholder="26.63.60.58"
                              placeholderTextColor="#94a3b8"
                            />
                            <TextInput
                              style={[
                                styles.configInput,
                                { flex: 1, borderColor: theme.border, color: theme.textDark, fontFamily },
                              ]}
                              value={
                                "dbPort" in draftServer
                                  ? String(draftServer.dbPort ?? "")
                                  : String(config.server.dbPort || "")
                              }
                              onChangeText={(txt) =>
                                setDraftServer((prev) => ({
                                  ...prev,
                                  dbPort: txt === "" ? ("" as any) : Number(txt),
                                }))
                              }
                              keyboardType="numeric"
                              placeholder="5799"
                              placeholderTextColor="#94a3b8"
                            />
                          </View>
                        </View>

                        <View
                          style={[
                            styles.settingCard,
                            {
                              borderColor: "dbName" in draftServer ? theme.burgundy : theme.border,
                              backgroundColor: "dbName" in draftServer ? theme.pageBg : "#ffffff",
                            },
                          ]}
                        >
                          <Text style={[styles.settingTitle, { color: theme.burgundyDark, fontFamily }]}>
                            Database Name{" "}
                            <Text style={[styles.settingKeyTag, { color: theme.textMuted }]}>
                              (DB_NAME)
                            </Text>
                          </Text>
                          <Text style={[styles.settingDesc, { color: theme.textMuted, fontFamily }]}>
                            Live SQL Server database connected by backend
                          </Text>
                          <TextInput
                            style={[
                              styles.configInput,
                              { marginTop: 8, borderColor: theme.border, color: theme.textDark, fontFamily },
                            ]}
                            value={
                              "dbName" in draftServer
                                ? String(draftServer.dbName ?? "")
                                : config.server.dbName
                            }
                            onChangeText={(txt) =>
                              setDraftServer((prev) => ({ ...prev, dbName: txt }))
                            }
                            placeholder="RetailposERPKALAISMR"
                            placeholderTextColor="#94a3b8"
                          />
                        </View>

                        {renderReadonlyCard(
                          "SQL Connection Status",
                          "sqlServerReachable",
                          "Current backend database pool status",
                          config.server.sqlServerReachable
                            ? `Online (API Port ${config.server.port})`
                            : "Offline"
                        )}
                      </>
                    ) : null}

                    {showCompanyTab ? (
                      <>
                        <View
                          style={[
                            styles.settingCard,
                            {
                              borderColor: draftCompanyName !== null ? theme.burgundy : theme.border,
                              backgroundColor: draftCompanyName !== null ? theme.pageBg : "#ffffff",
                            },
                          ]}
                        >
                          <Text style={[styles.settingTitle, { color: theme.burgundyDark, fontFamily }]}>
                            Company Name{" "}
                            <Text style={[styles.settingKeyTag, { color: theme.textMuted }]}>

                            </Text>
                          </Text>
                          <Text style={[styles.settingDesc, { color: theme.textMuted, fontFamily }]}>
                            Live company name displayed on Login & Dashboard
                          </Text>
                          <TextInput
                            style={[
                              styles.configInput,
                              { marginTop: 8, borderColor: theme.border, color: theme.textDark, fontFamily },
                            ]}
                            value={
                              draftCompanyName !== null
                                ? draftCompanyName
                                : config.company.companyName
                            }
                            onChangeText={(txt) => setDraftCompanyName(txt)}
                          />
                        </View>

                        <View
                          style={[
                            styles.settingCard,
                            {
                              borderColor:
                                "companyShortCode" in draftCompany ? theme.burgundy : theme.border,
                              backgroundColor:
                                "companyShortCode" in draftCompany ? theme.pageBg : "#ffffff",
                            },
                          ]}
                        >
                          <Text style={[styles.settingTitle, { color: theme.burgundyDark, fontFamily }]}>
                            Company Short Code{" "}
                            <Text style={[styles.settingKeyTag, { color: theme.textMuted }]}>

                            </Text>
                          </Text>
                          <Text style={[styles.settingDesc, { color: theme.textMuted, fontFamily }]}>
                            Short code for company (e.g. KMT)
                          </Text>
                          <TextInput
                            style={[
                              styles.configInput,
                              { marginTop: 8, borderColor: theme.border, color: theme.textDark, fontFamily },
                            ]}
                            value={
                              "companyShortCode" in draftCompany
                                ? String(draftCompany.companyShortCode ?? "")
                                : config.company.companyShortCode
                            }
                            onChangeText={(txt) =>
                              setDraftCompany((prev) => ({ ...prev, companyShortCode: txt }))
                            }
                          />
                        </View>

                        <View
                          style={[
                            styles.settingCard,
                            {
                              borderColor:
                                "locationCode" in draftCompany || "mainLocationCode" in draftCompany
                                  ? theme.burgundy
                                  : theme.border,
                              backgroundColor:
                                "locationCode" in draftCompany || "mainLocationCode" in draftCompany
                                  ? theme.pageBg
                                  : "#ffffff",
                            },
                          ]}
                        >
                          <Text style={[styles.settingTitle, { color: theme.burgundyDark, fontFamily }]}>
                            Location & Main Location Code{" "}
                            <Text style={[styles.settingKeyTag, { color: theme.textMuted }]}>
                              (Mode: {config.company.hqOrOutlet})
                            </Text>
                          </Text>
                          <Text style={[styles.settingDesc, { color: theme.textMuted, fontFamily }]}>
                            Branch LocationCode & MainLocationCode in tblMaCompany
                          </Text>
                          <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                            <TextInput
                              style={[
                                styles.configInput,
                                { flex: 1, borderColor: theme.border, color: theme.textDark, fontFamily },
                              ]}
                              value={
                                "locationCode" in draftCompany
                                  ? String(draftCompany.locationCode ?? "")
                                  : config.company.locationCode
                              }
                              onChangeText={(txt) =>
                                setDraftCompany((prev) => ({ ...prev, locationCode: txt }))
                              }
                              placeholder="LocationCode"
                              placeholderTextColor="#94a3b8"
                            />
                            <TextInput
                              style={[
                                styles.configInput,
                                { flex: 1, borderColor: theme.border, color: theme.textDark, fontFamily },
                              ]}
                              value={
                                "mainLocationCode" in draftCompany
                                  ? String(draftCompany.mainLocationCode ?? "")
                                  : config.company.mainLocationCode
                              }
                              onChangeText={(txt) =>
                                setDraftCompany((prev) => ({ ...prev, mainLocationCode: txt }))
                              }
                              placeholder="MainLocationCode"
                              placeholderTextColor="#94a3b8"
                            />
                          </View>
                        </View>

                        <View
                          style={[
                            styles.settingCard,
                            {
                              borderColor:
                                "UNIPROERP VERSION" in draftParams || "COMPANYTYPE" in draftParams
                                  ? theme.burgundy
                                  : theme.border,
                              backgroundColor:
                                "UNIPROERP VERSION" in draftParams || "COMPANYTYPE" in draftParams
                                  ? theme.pageBg
                                  : "#ffffff",
                            },
                          ]}
                        >
                          <Text style={[styles.settingTitle, { color: theme.burgundyDark, fontFamily }]}>
                            ERP Version & Company Type{" "}
                            <Text style={[styles.settingKeyTag, { color: theme.textMuted }]}>

                            </Text>
                          </Text>
                          <Text style={[styles.settingDesc, { color: theme.textMuted, fontFamily }]}>
                            UNIPROERP VERSION & COMPANYTYPE parameters
                          </Text>
                          <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                            <TextInput
                              style={[
                                styles.configInput,
                                { flex: 1, borderColor: theme.border, color: theme.textDark, fontFamily },
                              ]}
                              value={
                                "UNIPROERP VERSION" in draftParams
                                  ? draftParams["UNIPROERP VERSION"]
                                  : config.params.UNIPROERP_VERSION
                              }
                              onChangeText={(txt) => setParamVal("UNIPROERP VERSION", txt)}
                              placeholder="Version (e.g. 3)"
                              placeholderTextColor="#94a3b8"
                            />
                            <TextInput
                              style={[
                                styles.configInput,
                                { flex: 1, borderColor: theme.border, color: theme.textDark, fontFamily },
                              ]}
                              value={
                                "COMPANYTYPE" in draftParams
                                  ? draftParams.COMPANYTYPE
                                  : config.params.COMPANYTYPE
                              }
                              onChangeText={(txt) => setParamVal("COMPANYTYPE", txt)}
                              placeholder="Company Type (e.g. R)"
                              placeholderTextColor="#94a3b8"
                            />
                          </View>
                        </View>
                      </>
                    ) : null}

                    {showLicenseTab ? (
                      <>
                        <View
                          style={[
                            styles.settingCard,
                            {
                              borderColor:
                                "version" in draftLicense ? theme.burgundy : theme.border,
                              backgroundColor:
                                "version" in draftLicense ? theme.pageBg : "#ffffff",
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.settingTitle,
                              { color: theme.burgundyDark, fontFamily },
                            ]}
                          >
                            License Version{" "}
                            <Text style={[styles.settingKeyTag, { color: theme.textMuted }]}>
                              (LICENSE_VERSION)
                            </Text>
                          </Text>
                          <Text
                            style={[
                              styles.settingDesc,
                              { color: theme.textMuted, fontFamily },
                            ]}
                          >
                            Active Backoffice license edition (e.g. PRM, STD)
                          </Text>
                          <TextInput
                            value={
                              "version" in draftLicense
                                ? String(draftLicense.version ?? "")
                                : config.license.version
                            }
                            onChangeText={(txt) =>
                              setDraftLicense((prev) => ({ ...prev, version: txt }))
                            }
                            placeholder="PRM"
                            placeholderTextColor="#94a3b8"
                            style={[
                              styles.configInput,
                              {
                                marginTop: 8,
                                borderColor: theme.border,
                                color: theme.textDark,
                                backgroundColor: "#ffffff",
                                fontFamily,
                              },
                            ]}
                          />
                        </View>

                        <View
                          style={[
                            styles.settingCard,
                            {
                              borderColor:
                                "expiryDate" in draftLicense ? theme.burgundy : theme.border,
                              backgroundColor:
                                "expiryDate" in draftLicense ? theme.pageBg : "#ffffff",
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.settingTitle,
                              { color: theme.burgundyDark, fontFamily },
                            ]}
                          >
                            License Expiry Date{" "}
                            <Text style={[styles.settingKeyTag, { color: theme.textMuted }]}>
                              (ValidateDate)
                            </Text>
                          </Text>
                          <Text
                            style={[
                              styles.settingDesc,
                              { color: theme.textMuted, fontFamily },
                            ]}
                          >
                            Configured license validity date (YYYY-MM-DD)
                          </Text>
                          <TextInput
                            value={
                              "expiryDate" in draftLicense
                                ? String(draftLicense.expiryDate ?? "")
                                : config.license.expiryDate
                            }
                            onChangeText={(txt) =>
                              setDraftLicense((prev) => ({ ...prev, expiryDate: txt }))
                            }
                            placeholder="2026-12-31"
                            placeholderTextColor="#94a3b8"
                            style={[
                              styles.configInput,
                              {
                                marginTop: 8,
                                borderColor: theme.border,
                                color: theme.textDark,
                                backgroundColor: "#ffffff",
                                fontFamily,
                              },
                            ]}
                          />
                        </View>

                        <View
                          style={[
                            styles.settingCard,
                            {
                              borderColor:
                                "workstationLimit" in draftLicense
                                  ? theme.burgundy
                                  : theme.border,
                              backgroundColor:
                                "workstationLimit" in draftLicense ? theme.pageBg : "#ffffff",
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.settingTitle,
                              { color: theme.burgundyDark, fontFamily },
                            ]}
                          >
                            Workstation Limit{" "}
                            <Text style={[styles.settingKeyTag, { color: theme.textMuted }]}>
                              (Active: {config.license.terminalCount} in tblMaTerminal)
                            </Text>
                          </Text>
                          <Text
                            style={[
                              styles.settingDesc,
                              { color: theme.textMuted, fontFamily },
                            ]}
                          >
                            Maximum allowed POS terminals / workstations (1–9999)
                          </Text>
                          <TextInput
                            value={
                              "workstationLimit" in draftLicense
                                ? String(draftLicense.workstationLimit ?? "")
                                : String(config.license.workstationLimit)
                            }
                            onChangeText={(txt) =>
                              setDraftLicense((prev) => ({
                                ...prev,
                                workstationLimit: txt === "" ? ("" as any) : Number(txt),
                              }))
                            }
                            keyboardType="numeric"
                            placeholder="50"
                            placeholderTextColor="#94a3b8"
                            style={[
                              styles.configInput,
                              {
                                marginTop: 8,
                                borderColor: theme.border,
                                color: theme.textDark,
                                backgroundColor: "#ffffff",
                                fontFamily,
                              },
                            ]}
                          />
                        </View>
                      </>
                    ) : null}

                    {activeCategory === "rules" && !normalizedSearch ? (
                      <View
                        style={[
                          styles.settingCard,
                          {
                            borderColor:
                              "version" in draftLicense ? theme.burgundy : theme.border,
                            backgroundColor:
                              "version" in draftLicense ? theme.pageBg : "#ffffff",
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.settingTitle,
                            { color: theme.burgundyDark, fontFamily },
                          ]}
                        >
                          Menu Package Configuration{" "}
                          <Text style={[styles.settingKeyTag, { color: theme.textMuted }]}>
                            (Active:{" "}
                            {String(
                              "version" in draftLicense
                                ? draftLicense.version
                                : config.license.version || "PRM"
                            ).toUpperCase() === "STD"
                              ? "Standard Package"
                              : "Premium Package"}
                            )
                          </Text>
                        </Text>
                        <Text
                          style={[
                            styles.settingDesc,
                            { color: theme.textMuted, fontFamily },
                          ]}
                        >
                          Select Standard or Premium package to filter sidebar mens
                        </Text>
                        <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
                          {(
                            [
                              {
                                code: "STD",
                                title: "Standard Package",
                                sub: "",
                              },
                              {
                                code: "PRM",
                                title: "Premium Package",
                                sub: "",
                              },
                            ] as const
                          ).map((pkg) => {
                            const currentCode = String(
                              "version" in draftLicense
                                ? draftLicense.version
                                : config.license.version || "PRM"
                            )
                              .trim()
                              .toUpperCase();
                            const isSelected = currentCode === pkg.code;
                            return (
                              <TouchableOpacity
                                key={pkg.code}
                                activeOpacity={0.8}
                                onPress={() =>
                                  setDraftLicense((prev) => ({ ...prev, version: pkg.code }))
                                }
                                style={{
                                  flex: 1,
                                  borderWidth: 1.5,
                                  borderRadius: 10,
                                  padding: 12,
                                  borderColor: isSelected ? theme.burgundy : theme.border,
                                  backgroundColor: isSelected ? theme.blushBg : "#ffffff",
                                }}
                              >
                                <Text
                                  style={{
                                    fontSize: 13,
                                    fontWeight: "700",
                                    color: isSelected ? theme.burgundyDark : theme.textDark,
                                    fontFamily,
                                  }}
                                >
                                  {pkg.title}
                                </Text>
                                <Text
                                  style={{
                                    fontSize: 11,
                                    marginTop: 2,
                                    color: theme.textMuted,
                                    fontFamily,
                                  }}
                                >
                                  {pkg.sub}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </View>
                    ) : null}

                    {visibleParamFields.map((f) => {
                      const val = getParamVal(f);
                      const isModified = f.paramCode in draftParams;
                      const boolVal =
                        val === "1" || val.toUpperCase() === "Y" || val.toLowerCase() === "true";

                      return (
                        <View
                          key={f.paramCode}
                          style={[
                            styles.settingCard,
                            {
                              borderColor: isModified ? theme.burgundy : theme.border,
                              backgroundColor: isModified ? theme.pageBg : "#ffffff",
                            },
                          ]}
                        >
                          <View style={styles.settingRowTop}>
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.settingTitle, { color: theme.burgundyDark, fontFamily }]}>
                                {f.label}{" "}
                                <Text style={[styles.settingKeyTag, { color: theme.textMuted }]}>
                                  ({f.paramCode})
                                </Text>
                              </Text>
                              <Text style={[styles.settingDesc, { color: theme.textMuted, fontFamily }]}>
                                {f.description}
                              </Text>
                            </View>

                            {f.type === "toggle" ? (
                              <View style={styles.toggleWrap}>
                                <Text
                                  style={[
                                    styles.toggleLabel,
                                    { color: boolVal ? theme.burgundy : theme.textMuted, fontFamily },
                                  ]}
                                >
                                  {boolVal ? "Enabled" : "Disabled"}
                                </Text>
                                <Switch
                                  value={boolVal}
                                  onValueChange={(next) => setParamVal(f.paramCode, next ? "1" : "0")}
                                  trackColor={{ false: "#cbd5e1", true: theme.burgundy }}
                                  thumbColor="#ffffff"
                                />
                              </View>
                            ) : null}
                          </View>

                          {f.type === "text" || f.type === "number" ? (
                            <TextInput
                              style={[
                                styles.configInput,
                                {
                                  marginTop: 8,
                                  borderColor: theme.border,
                                  color: theme.textDark,
                                  backgroundColor: "#ffffff",
                                  fontFamily,
                                },
                              ]}
                              value={val}
                              onChangeText={(txt) =>
                                setParamVal(
                                  f.paramCode,
                                  f.type === "number" ? txt.replace(/[^0-9]/g, "") : txt
                                )
                              }
                              keyboardType={f.type === "number" ? "numeric" : "default"}
                            />
                          ) : null}
                        </View>
                      );
                    })}

                    {visibleWebFields.map((wf) => {
                      const val = getWebVal(wf);
                      const isModified = wf.key in draftWebConfig;
                      const boolVal =
                        val === "1" || val.toUpperCase() === "Y" || val.toLowerCase() === "true";

                      return (
                        <View
                          key={String(wf.key)}
                          style={[
                            styles.settingCard,
                            {
                              borderColor: isModified ? theme.burgundy : theme.border,
                              backgroundColor: isModified ? theme.pageBg : "#ffffff",
                            },
                          ]}
                        >
                          <View style={styles.settingRowTop}>
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.settingTitle, { color: theme.burgundyDark, fontFamily }]}>
                                {wf.label}{" "}
                                <Text style={[styles.settingKeyTag, { color: theme.textMuted }]}>
                                  ({String(wf.key)})
                                </Text>
                              </Text>
                              <Text style={[styles.settingDesc, { color: theme.textMuted, fontFamily }]}>
                                {wf.description}
                              </Text>
                            </View>

                            {wf.type === "toggle" ? (
                              <View style={styles.toggleWrap}>
                                <Text
                                  style={[
                                    styles.toggleLabel,
                                    { color: boolVal ? theme.burgundy : theme.textMuted, fontFamily },
                                  ]}
                                >
                                  {boolVal ? "Enabled" : "Disabled"}
                                </Text>
                                <Switch
                                  value={boolVal}
                                  onValueChange={(next) => setWebVal(wf.key, next ? "1" : "0")}
                                  trackColor={{ false: "#cbd5e1", true: theme.burgundy }}
                                  thumbColor="#ffffff"
                                />
                              </View>
                            ) : null}
                          </View>

                          {wf.type === "text" || wf.type === "number" ? (
                            <TextInput
                              style={[
                                styles.configInput,
                                {
                                  marginTop: 8,
                                  borderColor: theme.border,
                                  color: theme.textDark,
                                  backgroundColor: "#ffffff",
                                  fontFamily,
                                },
                              ]}
                              value={val}
                              onChangeText={(txt) =>
                                setWebVal(
                                  wf.key,
                                  wf.type === "number" ? Number(txt.replace(/[^0-9]/g, "")) || 0 : txt
                                )
                              }
                              keyboardType={wf.type === "number" ? "numeric" : "default"}
                              autoCapitalize="none"
                              autoCorrect={false}
                            />
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </AnimatedModalCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  modalCard: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "90%",
    backgroundColor: "#ffffff",
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  modalSubtitle: {
    fontSize: 12,
    fontWeight: "500",
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  scrollBody: {
    maxHeight: 440,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 11.5,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  paletteGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  paletteCard: {
    width: "48.5%",
    borderRadius: 14,
    padding: 12,
    minHeight: 88,
    justifyContent: "space-between",
    ...(Platform.OS === "web"
      ? ({ transition: "transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease", cursor: "pointer" } as any)
      : {}),
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  colorDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
  },
  paletteName: {
    fontSize: 13,
    fontWeight: "700",
  },
  activeBadge: {
    marginTop: 6,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  activeBadgeText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  fontList: {
    gap: 8,
    paddingBottom: 6,
  },
  fontRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
    ...(Platform.OS === "web"
      ? ({ transition: "border-color 0.15s ease, background-color 0.15s ease", cursor: "pointer" } as any)
      : {}),
  },
  fontRowTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  fontRowPreview: {
    fontSize: 11.5,
    fontWeight: "500",
    marginTop: 2,
  },
  fontCheckCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  applyBtn: {
    marginTop: 14,
    height: 44,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  applyBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  configLabel: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
  },
  configInput: {
    height: 40,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 13,
    backgroundColor: "#ffffff",
  },
  configBtnRow: {
    flexDirection: "row",
    gap: 8,
  },
  secondaryBtn: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  infoBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  infoRow: {
    fontSize: 12,
  },
  configTopActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  topActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 32,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  topActionText: {
    fontSize: 11.5,
    fontWeight: "700",
  },
  topSaveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  topSaveText: {
    color: "#ffffff",
    fontSize: 11.5,
    fontWeight: "700",
  },
  configModalCard: {
    maxWidth: 800,
    height: "84%",
    maxHeight: 620,
    overflow: "hidden",
  },
  configBodySplit: {
    flex: 1,
    minHeight: 0,
    flexDirection: "row",
    gap: 14,
  },
  categorySidebar: {
    width: 175,
    gap: 6,
    paddingRight: 10,
    borderRightWidth: 1,
  },
  categorySidebarRow: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    borderRightWidth: 0,
    paddingRight: 0,
    marginBottom: 4,
  },
  categoryItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
  },
  categoryItemCompact: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  categoryLabel: {
    flex: 1,
    fontSize: 12.5,
  },
  categoryCountPill: {
    minWidth: 22,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  categoryCountText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  searchInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 38,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
  },
  settingCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  settingRowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  settingTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  settingKeyTag: {
    fontSize: 11,
    fontWeight: "500",
  },
  settingDesc: {
    fontSize: 11.5,
    marginTop: 2,
  },
  toggleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toggleLabel: {
    fontSize: 11.5,
    fontWeight: "700",
  },
  readonlyPill: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  readonlyText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
});
