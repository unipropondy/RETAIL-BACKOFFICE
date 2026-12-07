// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: src/screens/login.tsx
// Description: Unipro ERP Login Page preserving the exact approved card design
//              and executing the full 7-step backend login flow.
// ==============================================================================

import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  ImageBackground,
  Image,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  useWindowDimensions,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { getBackendBaseUrl } from "../config/appConfig";
import { useAppConfig } from "../config/ConfigContext";
import { useAppTheme } from "../context/ThemeContext";
import { AppConfigModal, ThemeTypographyModal } from "../components/ThemeAndConfigModals";
import { AnimatedEntrance, ShimmerPulseBox } from "../components/AnimatedLoader";

const DESKTOP_CARD_IMG = require("../../assets/login_welcome_cart.png");
const MOBILE_CARD_IMG = require("../../assets/login_mobile_cart.png");
import {
  saveRememberedUsername,
  getRememberedUsername,
  clearRememberedUsername,
} from "../utils/secureStorage";

const API_URL = getBackendBaseUrl();

export interface UserPermissionItem {
  userGroupCode: string;
  formCode: string;
  standard: boolean;
  premium: boolean;
  allowRead: string;
  allowAdd: string;
  allowUpdate: string;
  allowDelete: string;
  allowView: string;
}

export interface LicenseDetails {
  valid: boolean;
  expiryDate: string;
  workstationLimit: number;
  terminalCount: number;
  version: string;
  transfer: boolean;
  memberModule: boolean;
  mobServiceEntry: boolean;
}

export interface LoginSuccessPayload {
  token: string;
  sessionTimeoutMinutes?: number;
  userCode: string;
  userName: string;
  userGroupCode: string;
  taxPerc?: number;
  taxType?: string;
  purchaseTaxType?: string;
  salesTaxType?: string;
  posTaxType?: string;
  priceControl?: string;
  costControl?: string;
  userGroupName: string;
  isAdmin: boolean;
  companyShortCode: string;
  companyName: string;
  locationCode: string;
  mainLocationCode: string;
  terminalCode: string;
  terminalCount: number;
  hqOrOutlet: "HQ" | "Outlet";
  redirectTarget: "HQDashboard" | "OutletDashboard";
  showCost: boolean;
  userPermission: UserPermissionItem[];
  userTheme: string;
  license: LicenseDetails;
  licensedTo: string;
}

interface CompanyState {
  companyName: string;
  companyShortCode: string;
  locationCode: string;
  mainLocationCode: string;
  hqOrOutlet: "HQ" | "Outlet";
  licensedTo: string;
}

interface LoginScreenProps {
  onLoginSuccess?: (payload: LoginSuccessPayload) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const { theme, themeId, fontFamily } = useAppTheme();
  const { config } = useAppConfig();
  const isDefaultTheme = themeId === "burgundy";
  const backendVersion = [
    config.license.version,
    config.params.UNIPROERP_VERSION ? `v${config.params.UNIPROERP_VERSION}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const licenseDaysRemaining = React.useMemo(() => {
    const raw = config.license.expiryDate;
    if (!raw) return null;
    const exp = new Date(raw);
    if (Number.isNaN(exp.getTime())) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    exp.setHours(0, 0, 0, 0);
    return Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  }, [config.license.expiryDate]);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showUtilityMenu, setShowUtilityMenu] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [usersList, setUsersList] = useState<{ userId: string; userCode: string; userName: string }[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);

  const userDropdownWrapRef = useRef<any>(null);
  const topUtilityRef = useRef<any>(null);

  useEffect(() => {
    if ((!showUtilityMenu && !showUserDropdown) || Platform.OS !== "web" || typeof window === "undefined") {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowUtilityMenu(false);
        setShowUserDropdown(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (showUserDropdown && userDropdownWrapRef.current && target && !userDropdownWrapRef.current.contains(target)) {
        setShowUserDropdown(false);
      }
      if (showUtilityMenu && topUtilityRef.current && target && !topUtilityRef.current.contains(target)) {
        setShowUtilityMenu(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [showUtilityMenu, showUserDropdown]);
  const { width: winW, height: winH } = useWindowDimensions();
  const isMobile = winW < 640;
  const aspect = 1000 / 612;
  const maxCardW = Math.min(winW * 0.86, 800);
  const maxCardH = winH * 0.84;
  const cardWidth = Math.min(maxCardW, maxCardH * aspect);
  const cardHeight = cardWidth / aspect;

  // Mobile vertical card dimensions (reduced height to fit viewport cleanly)
  const mobileAspect = 590 / 996;
  const maxMobileW = Math.min(winW * 0.9, 360);
  const maxMobileH = winH * 0.88;
  const mobileCardW = Math.min(maxMobileW, maxMobileH * mobileAspect);
  const mobileCardH = mobileCardW / mobileAspect;

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Restore remembered username on mount/refresh (never stores or restores password)
  useEffect(() => {
    let isMounted = true;
    getRememberedUsername()
      .then(({ rememberMe: savedFlag, username: savedUser }) => {
        if (isMounted && savedFlag && savedUser) {
          setRememberMe(true);
          setUsername(savedUser);
        }
      })
      .catch(() => { });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggleRememberMe = () => {
    setRememberMe((prev) => {
      const next = !prev;
      if (!next) {
        clearRememberedUsername().catch(() => { });
      }
      return next;
    });
  };

  const passwordInputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const hidePasswordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-hide password after 5 seconds whenever shown; always clear on unmount
  useEffect(() => {
    if (hidePasswordTimerRef.current) {
      clearTimeout(hidePasswordTimerRef.current);
      hidePasswordTimerRef.current = null;
    }
    if (showPassword) {
      hidePasswordTimerRef.current = setTimeout(() => {
        setShowPassword(false);
      }, 5000);
    }
    return () => {
      if (hidePasswordTimerRef.current) {
        clearTimeout(hidePasswordTimerRef.current);
        hidePasswordTimerRef.current = null;
      }
    };
  }, [showPassword]);

  const handleTogglePassword = () => {
    setShowPassword((prev) => !prev);
  };

  const handlePasswordBlur = () => {
    setShowPassword(false);
  };

  const [loading, setLoading] = useState(false);
  const [preflightLoading, setPreflightLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [licenseBlocked, setLicenseBlocked] = useState(false);

  const [companyInfo, setCompanyInfo] = useState<CompanyState | null>(null);
  const [terminalInfo, setTerminalInfo] = useState<{
    primaryTerminalCode: string;
    terminalCount: number;
  } | null>(null);

  // Prevent browser autofill light-blue/white background & focus ring on web
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const styleId = "unipro-login-input-reset";
    if (document.getElementById(styleId)) return;
    const styleEl = document.createElement("style");
    styleEl.id = styleId;
    styleEl.textContent = `
      input:focus, input:active {
        outline: none !important;
        box-shadow: none !important;
        background-color: transparent !important;
      }
      input:-webkit-autofill,
      input:-webkit-autofill:hover,
      input:-webkit-autofill:focus,
      input:-webkit-autofill:active {
        -webkit-text-fill-color: #ffffff !important;
        caret-color: #ffffff !important;
        background-color: transparent !important;
        transition: background-color 500000s ease-in-out 0s !important;
      }
    `;
    document.head.appendChild(styleEl);
  }, []);

  // Step 1, 2, 3 on mount: Load Company, Terminal, License status, and eligible Users
  useEffect(() => {
    let isMounted = true;
    const loadPreflight = async () => {
      setPreflightLoading(true);
      setUsersLoading(true);
      setUsersError(null);
      try {
        const [compRes, termRes, licRes, usersRes] = await Promise.all([
          fetch(`${API_URL}/api/auth/company`),
          fetch(`${API_URL}/api/auth/terminal`),
          fetch(`${API_URL}/api/auth/license`),
          fetch(`${API_URL}/api/auth/users`).catch(() => null),
        ]);

        const compData = await compRes.json();
        const termData = await termRes.json();
        const licData = await licRes.json();
        const usersData = usersRes ? await usersRes.json().catch(() => null) : null;

        if (!isMounted) return;

        if (usersRes && usersRes.ok && usersData?.success && Array.isArray(usersData.users)) {
          setUsersList(usersData.users);
        } else {
          setUsersError(usersData?.message || "Unable to load users from server.");
        }
        setUsersLoading(false);

        if (!compRes.ok || !compData.success) {
          setErrorMessage(
            compData.message ||
            "Loading Company Error: Company Load null Please check Company load.."
          );
          return;
        }
        setCompanyInfo(compData.company);

        if (!termRes.ok || !termData.success || !termData.configured) {
          setLicenseBlocked(true);
          setErrorMessage(
            termData.message ||
            "Terminal not configured for this PC. Please contact system administrator."
          );
          return;
        }

        setTerminalInfo({
          primaryTerminalCode: termData.primaryTerminalCode,
          terminalCount: termData.terminalCount,
        });

        if (!licRes.ok || !licData.success) {
          setLicenseBlocked(true);
          setErrorMessage(licData.message || "License validation failed.");
        } else {
          setLicenseBlocked(false);
        }
      } catch (e) {
        if (isMounted) {
          setUsersLoading(false);
          setUsersError("Unable to load users from server.");
          setErrorMessage(
            "Network unavailable: Unable to connect to Backoffice server."
          );
        }
      } finally {
        if (isMounted) setPreflightLoading(false);
      }
    };

    loadPreflight();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogin = async () => {
    if (licenseBlocked) {
      return;
    }
    if (!username.trim() || !password.trim()) {
      setErrorMessage("Please enter both Username and Password.");
      return;
    }

    setLoading(true);
    setErrorMessage("");

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password: password.trim(),
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        if (rememberMe) {
          await saveRememberedUsername(username.trim()).catch(() => { });
        } else {
          await clearRememberedUsername().catch(() => { });
        }
        if (onLoginSuccess) {
          onLoginSuccess(data as LoginSuccessPayload);
        }
      } else {
        setErrorMessage(data.message || "Invalid username or password.");
      }
    } catch (err) {
      setErrorMessage(
        "Unable to connect to Backoffice server. Please check network connection."
      );
    } finally {
      setLoading(false);
    }
  };

  const renderTwoToneCompanyTitle = (compact = false) => {
    const name = (companyInfo?.companyName || "").trim();
    const spaceIdx = name.indexOf(" ");
    const titleStyle = compact
      ? [styles.dynamicHeaderTitle, { fontSize: 15 }]
      : styles.dynamicHeaderTitle;
    if (spaceIdx === -1) {
      return (
        <Text style={titleStyle} numberOfLines={1}>
          {name}
        </Text>
      );
    }
    const firstWord = name.slice(0, spaceIdx);
    const restWords = name.slice(spaceIdx);
    return (
      <Text style={[titleStyle, fontFamily ? { fontFamily } : null]} numberOfLines={1}>
        <Text style={styles.dynamicHeaderTitleDark}>{firstWord}</Text>
        <Text style={[styles.dynamicHeaderTitleRed, { color: theme.burgundy }]}>{restWords}</Text>
      </Text>
    );
  };

  const renderFormContent = (compact = false) => (
    <View style={styles.formContainer}>
      {preflightLoading ? (
        <View style={{ marginBottom: 8 }}>
          <ShimmerPulseBox height={28} borderRadius={10} style={{ backgroundColor: "rgba(255,255,255,0.18)" }} />
        </View>
      ) : null}
      {licenseDaysRemaining !== null && licenseDaysRemaining >= 0 && licenseDaysRemaining <= 5 ? (
        <View style={[styles.licenseWarningBox, compact && { paddingVertical: 5, marginBottom: 8 }]}>
          <MaterialCommunityIcons name="bell-ring-outline" size={14} color="#fef08a" />
          <Text style={[styles.licenseWarningText, fontFamily ? { fontFamily } : null]}>
            License ends in {licenseDaysRemaining} {licenseDaysRemaining === 1 ? "day" : "days"} ({config.license.expiryDate}). Contact UNIPRO SG.
          </Text>
        </View>
      ) : null}
      {errorMessage ? (
        <View style={[styles.errorBox, compact && styles.errorBoxCompact]}>
          <MaterialCommunityIcons
            name="alert-circle"
            size={14}
            color="#fca5a5"
          />
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      <View style={styles.formGroup}>
        <Text style={[styles.fieldLabel, compact && styles.fieldLabelCompact, fontFamily ? { fontFamily } : null]}>
          Username
        </Text>
        <View ref={userDropdownWrapRef} style={styles.usernameFieldWrap}>
          <View style={[styles.inputWrapper, compact && styles.inputWrapperCompact]}>
            <MaterialCommunityIcons
              name="account"
              size={18}
              color="#cbd5e1"
              style={styles.inputIcon}
            />
            <TextInput
              style={[styles.textInput, fontFamily ? { fontFamily } : null]}
              placeholder="Enter your username"
              placeholderTextColor="#94a3b8"
              value={username}
              onChangeText={(txt) => {
                setUsername(txt);
                const match = usersList.find(
                  (u) => u.userCode.toUpperCase() === txt.trim().toUpperCase()
                );
                setSelectedUserId(match ? match.userId : null);
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => passwordInputRef.current?.focus()}
              editable={!loading && !licenseBlocked}
            />

            <View style={styles.usernameDivider} />

            <TouchableOpacity
              style={[
                styles.usersIconBtn,
                {
                  backgroundColor: showUserDropdown ? theme.burgundy : theme.rosePink,
                },
              ]}
              onPress={() => setShowUserDropdown((p) => !p)}
              activeOpacity={0.82}
              disabled={loading || licenseBlocked}
              accessibilityLabel="Select user from database"
            >
              <MaterialCommunityIcons name="account-group" size={16} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {showUserDropdown ? (
            <View style={[styles.userDropdownList, { borderColor: theme.border }]}>
              {usersLoading ? (
                <View style={styles.userDropdownStateRow}>
                  <ActivityIndicator size="small" color={theme.burgundy} />
                  <Text style={[styles.userDropdownStateText, { color: theme.textMuted, fontFamily }]}>
                    Loading users...
                  </Text>
                </View>
              ) : usersError ? (
                <View style={styles.userDropdownStateRow}>
                  <MaterialCommunityIcons name="alert-circle-outline" size={16} color="#dc2626" />
                  <Text style={[styles.userDropdownStateText, { color: "#dc2626", fontFamily }]}>
                    {usersError}
                  </Text>
                </View>
              ) : usersList.length === 0 ? (
                <View style={styles.userDropdownStateRow}>
                  <MaterialCommunityIcons name="account-off-outline" size={16} color={theme.textMuted} />
                  <Text style={[styles.userDropdownStateText, { color: theme.textMuted, fontFamily }]}>
                    No users available
                  </Text>
                </View>
              ) : (
                <ScrollView style={{ maxHeight: 195 }} nestedScrollEnabled showsVerticalScrollIndicator>
                  {usersList.map((u, idx) => {
                    const isSelected = selectedUserId
                      ? selectedUserId === u.userId
                      : username.trim().toUpperCase() === u.userCode.toUpperCase();
                    return (
                      <TouchableOpacity
                        key={u.userId || `${u.userCode}-${idx}`}
                        style={[
                          styles.userDropdownRow,
                          idx < usersList.length - 1 && {
                            borderBottomWidth: 1,
                            borderBottomColor: theme.border,
                          },
                          isSelected && { backgroundColor: theme.blushBg },
                        ]}
                        onPress={() => {
                          setSelectedUserId(u.userId);
                          setUsername(u.userCode);
                          setShowUserDropdown(false);
                          passwordInputRef.current?.focus();
                        }}
                        activeOpacity={0.8}
                      >
                        <MaterialCommunityIcons
                          name="account"
                          size={16}
                          color={isSelected ? theme.burgundyDark : theme.burgundy}
                        />
                        <Text
                          style={[
                            styles.userDropdownRowText,
                            {
                              color: isSelected ? theme.burgundyDark : theme.textDark,
                              fontWeight: isSelected ? "800" : "600",
                              fontFamily,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {u.userCode}
                        </Text>
                        {isSelected ? (
                          <MaterialCommunityIcons
                            name="check-circle"
                            size={17}
                            color={theme.burgundy}
                          />
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          ) : null}
        </View>

        <Text
          style={[
            styles.fieldLabel,
            compact && styles.fieldLabelCompact,
            { marginTop: compact ? 8 : 14 },
            fontFamily ? { fontFamily } : null,
          ]}
        >
          Password
        </Text>
        <View style={[styles.inputWrapper, compact && styles.inputWrapperCompact]}>
          <MaterialCommunityIcons
            name="lock"
            size={18}
            color="#cbd5e1"
            style={styles.inputIcon}
          />
          <TextInput
            ref={passwordInputRef}
            style={[styles.textInput, fontFamily ? { fontFamily } : null]}
            placeholder="Enter your password"
            placeholderTextColor="#94a3b8"
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            returnKeyType="go"
            onBlur={handlePasswordBlur}
            onSubmitEditing={handleLogin}
            editable={!loading && !licenseBlocked}
          />
          <TouchableOpacity
            onPress={handleTogglePassword}
            {...(Platform.OS === "web"
              ? ({ onMouseDown: (e: any) => e.preventDefault?.() } as any)
              : {})}
            style={styles.eyeButton}
            activeOpacity={0.7}
            accessibilityLabel={showPassword ? "Hide password" : "Show password"}
          >
            <MaterialCommunityIcons
              name={showPassword ? "eye" : "eye-off"}
              size={18}
              color="#cbd5e1"
            />
          </TouchableOpacity>
        </View>

        {/* Remember Me Checkbox (below Password, above Login) */}
        <TouchableOpacity
          style={[styles.rememberMeRow, compact && styles.rememberMeRowCompact]}
          onPress={handleToggleRememberMe}
          activeOpacity={0.8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: rememberMe }}
        >
          <View
            style={[
              styles.rememberCheckbox,
              rememberMe && { backgroundColor: theme.rosePink, borderColor: theme.rosePink },
            ]}
          >
            {rememberMe ? (
              <MaterialCommunityIcons name="check" size={13} color="#ffffff" />
            ) : null}
          </View>
          <Text style={[styles.rememberMeText, fontFamily ? { fontFamily } : null]}>Remember me</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.loginButton,
            {
              backgroundColor: theme.burgundy,
              shadowColor: theme.burgundy,
              backgroundImage: Platform.select({
                web: `linear-gradient(90deg, ${theme.burgundyLight} 0%, ${theme.burgundy} 100%)`,
                default: undefined,
              }),
            },
            compact && styles.loginButtonCompact,
            (loading || preflightLoading || licenseBlocked) &&
            styles.loginButtonDisabled,
          ]}
          onPress={handleLogin}
          disabled={loading || preflightLoading || licenseBlocked}
          activeOpacity={0.88}
        >
          {loading || preflightLoading ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <View style={styles.loginButtonContent}>
              <MaterialCommunityIcons
                name="login"
                size={18}
                color="#ffffff"
                style={{ marginRight: 6 }}
              />
              <Text style={[styles.loginButtonText, fontFamily ? { fontFamily } : null]}>Login</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View
      style={[
        styles.outerBackground,
        {
          backgroundColor: theme.burgundyDark,
          backgroundImage: Platform.select({
            web: `radial-gradient(circle at 50% 50%, ${theme.burgundyLight} 0%, ${theme.burgundyDark} 70%, ${theme.burgundyDark} 100%)`,
            default: undefined,
          }),
        },
      ]}
    >
      <View style={[styles.bokehCircle, styles.bokehTopLeft, { backgroundColor: `${theme.softPink}26` }]} />
      <View style={[styles.bokehCircle, styles.bokehBottomRight, { backgroundColor: `${theme.softPink}22` }]} />
      <View style={[styles.bokehCircle, styles.bokehSmall, { backgroundColor: `${theme.rosePink}18` }]} />

      {/* Click-outside backdrop on native only (web uses document mousedown listener) */}
      {Platform.OS !== "web" && (showUtilityMenu || showUserDropdown) ? (
        <Pressable
          style={styles.utilityBackdrop}
          onPress={() => {
            setShowUtilityMenu(false);
            setShowUserDropdown(false);
          }}
          accessibilityLabel="Close dropdown menu"
        />
      ) : null}

      {/* Top-Right Single Settings Gear Icon + Dropdown */}
      <View ref={topUtilityRef} style={styles.topUtilityBar}>
        <TouchableOpacity
          style={[
            styles.topSingleIconBtn,
            { borderColor: theme.border, backgroundColor: "#ffffff" },
          ]}
          onPress={() => setShowUtilityMenu((p) => !p)}
          activeOpacity={0.85}
          accessibilityLabel="Open settings menu"
        >
          <MaterialCommunityIcons name="cog-outline" size={21} color={theme.burgundy} />
        </TouchableOpacity>

        {showUtilityMenu ? (
          <View
            style={[
              styles.utilityDropdown,
              { borderColor: theme.border, backgroundColor: "#ffffff" },
            ]}
          >
            {/* Option 1: Terminal Status */}
            <View style={[styles.utilityStatusRow, { borderBottomColor: theme.border }]}>
              <View
                style={[
                  styles.topStatusDot,
                  {
                    backgroundColor: preflightLoading
                      ? "#f59e0b"
                      : companyInfo
                        ? "#16a34a"
                        : "#dc2626",
                  },
                ]}
              />
              <MaterialCommunityIcons name="monitor" size={18} color="#1e293b" />
              <View style={{ flex: 1 }}>
                <Text style={[styles.utilityStatusTitle, { fontFamily }]}>
                  Terminal Status
                </Text>
                <Text
                  style={[
                    styles.utilityStatusSub,
                    {
                      color: preflightLoading
                        ? "#d97706"
                        : companyInfo
                          ? "#16a34a"
                          : "#dc2626",
                      fontFamily,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {preflightLoading
                    ? "CONNECTING..."
                    : companyInfo
                      ? `${terminalInfo?.primaryTerminalCode || "PC"} · ${companyInfo.hqOrOutlet} READY`
                      : "OFFLINE"}
                </Text>
              </View>
            </View>

            {/* Option 2: Config */}
            <TouchableOpacity
              style={[styles.utilityMenuItem, { borderBottomWidth: 1, borderBottomColor: theme.border }]}
              onPress={() => {
                setShowUtilityMenu(false);
                setShowConfigModal(true);
              }}
              activeOpacity={0.75}
            >
              <MaterialCommunityIcons name="cog-outline" size={18} color={theme.burgundy} />
              <Text style={[styles.topUtilityText, { color: theme.burgundyDark, fontFamily }]}>
                Config
              </Text>
            </TouchableOpacity>

            {/* Option 3: Theme & Font */}
            <TouchableOpacity
              style={styles.utilityMenuItem}
              onPress={() => {
                setShowUtilityMenu(false);
                setShowThemeModal(true);
              }}
              activeOpacity={0.75}
            >
              <MaterialCommunityIcons name="palette-outline" size={18} color={theme.burgundy} />
              <Text style={[styles.topUtilityText, { color: theme.burgundyDark, fontFamily }]}>
                Theme & Font
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.rootContainer}
      >
        <ScrollView
          contentContainerStyle={styles.scrollWrapper}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AnimatedEntrance>
          {isMobile ? (
            /* MOBILE VERTICAL CURVE CARD (EXACT IMAGE DESIGN) */
            <ImageBackground
              source={MOBILE_CARD_IMG}
              style={[
                styles.mobileExactCard,
                { width: mobileCardW, height: mobileCardH },
              ]}
              imageStyle={styles.cardBorderRadius}
              resizeMode="cover"
            >
              {Platform.OS === "web" && !isDefaultTheme ? (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    overflow: "hidden",
                    pointerEvents: "none",
                  }}
                >
                  <Image
                    source={MOBILE_CARD_IMG}
                    style={{
                      width: mobileCardW,
                      height: mobileCardH,
                      filter: "grayscale(1) contrast(1.06)",
                    } as any}
                    resizeMode="cover"
                  />
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      backgroundColor: theme.burgundy,
                      mixBlendMode: "color",
                    }}
                  />
                  {/* Keep top-left Unipro logo in its original colors */}
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "30%",
                      height: "12%",
                      overflow: "hidden",
                    }}
                  >
                    <Image
                      source={MOBILE_CARD_IMG}
                      style={{ width: mobileCardW, height: mobileCardH }}
                      resizeMode="cover"
                    />
                  </div>
                </div>
              ) : null}
              {/* Dynamic Company Name in top header */}
              <View style={styles.mobileDynamicTitleBox}>
                {renderTwoToneCompanyTitle(true)}
              </View>

              {/* Interactive Form Area inside themed section */}
              <View style={styles.mobileExactFormArea}>
                {renderFormContent(true)}
              </View>
            </ImageBackground>
          ) : (
            /* DESKTOP HORIZONTAL CURVE CARD */
            <ImageBackground
              source={DESKTOP_CARD_IMG}
              style={[
                styles.exactCurveCard,
                { width: cardWidth, height: cardHeight },
              ]}
              imageStyle={styles.cardBorderRadius}
              resizeMode="cover"
            >
              {Platform.OS === "web" && !isDefaultTheme ? (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    overflow: "hidden",
                    pointerEvents: "none",
                  }}
                >
                  <Image
                    source={DESKTOP_CARD_IMG}
                    style={{
                      width: cardWidth,
                      height: cardHeight,
                      filter: "grayscale(1) contrast(1.06)",
                    } as any}
                    resizeMode="cover"
                  />
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      backgroundColor: theme.burgundy,
                      mixBlendMode: "color",
                    }}
                  />
                  {/* Keep top-left Unipro logo in its original colors */}
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "11.2%",
                      height: "17%",
                      overflow: "hidden",
                    }}
                  >
                    <Image
                      source={DESKTOP_CARD_IMG}
                      style={{ width: cardWidth, height: cardHeight }}
                      resizeMode="cover"
                    />
                  </div>
                </div>
              ) : null}
              {/* Dynamic Company Name + Italic Typography */}
              <View style={styles.dynamicHeaderTitleBox}>
                <View style={styles.headerDividerLine} />
                <View style={styles.headerTextColumn}>
                  {renderTwoToneCompanyTitle()}
                  <Text style={[styles.dynamicHeaderSubtitle, fontFamily ? { fontFamily } : null]} numberOfLines={1}>
                    Retail Management & Administration
                  </Text>
                  <View style={[styles.dynamicHeaderAccentBar, { backgroundColor: theme.burgundy }]} />
                </View>
              </View>

              {/* Bottom-left Footer inside card */}
              <View style={styles.cardFooterBox}>
                <Text style={[styles.cardFooterText, fontFamily ? { fontFamily } : null]} numberOfLines={1}>
                  <Text style={styles.cardFooterDark}>Version: </Text>
                  <Text style={[styles.cardFooterRed, { color: theme.burgundy }]}>
                    {backendVersion || "—"}
                  </Text>
                  <Text style={styles.cardFooterDark}>
                    {" "}
                    | © 2026 Unipro Softwares SG Pte Ltd
                  </Text>
                </Text>
              </View>

              {/* RIGHT SIDE - CLEAN INTERACTIVE FORM */}
              <View style={styles.rightFormArea}>{renderFormContent()}</View>
            </ImageBackground>
          )}
          </AnimatedEntrance>
        </ScrollView>
      </KeyboardAvoidingView>

      <AppConfigModal
        visible={showConfigModal}
        onClose={() => setShowConfigModal(false)}
        companyName={companyInfo?.companyName}
      />
      <ThemeTypographyModal
        visible={showThemeModal}
        onClose={() => setShowThemeModal(false)}
        previewCompany={companyInfo?.companyName || config.company.companyName || ""}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  outerBackground: {
    flex: 1,
    width: "100%",
    height: "100%",
    minHeight: Platform.select({ web: "100vh", default: "100%" }),
    backgroundColor: "#4c0519",
    backgroundImage: Platform.select({
      web: "radial-gradient(circle at 50% 50%, #881337 0%, #4c0519 65%, #2a030d 100%)",
      default: undefined,
    }),
    position: "relative",
    overflow: "hidden",
  },
  bokehCircle: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "rgba(225, 29, 72, 0.12)",
  },
  bokehTopLeft: {
    width: 360,
    height: 360,
    top: -90,
    left: -90,
  },
  bokehBottomRight: {
    width: 420,
    height: 420,
    bottom: -110,
    right: -110,
  },
  bokehSmall: {
    width: 130,
    height: 130,
    bottom: 90,
    left: "12%",
    backgroundColor: "rgba(244, 63, 94, 0.08)",
  },
  rootContainer: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  scrollWrapper: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 12,
  },
  exactCurveCard: {
    position: "relative",
    flexDirection: "row",
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.45,
    shadowRadius: 36,
    elevation: 14,
  },
  cardBorderRadius: {
    borderRadius: 24,
  },
  dynamicHeaderTitleBox: {
    position: "absolute",
    top: "6.2%",
    left: "11.5%",
    width: "32%",
    flexDirection: "row",
    alignItems: "center",
  },
  headerDividerLine: {
    width: 1.5,
    height: 44,
    backgroundColor: "#475569",
    marginRight: 10,
  },
  headerTextColumn: {
    flex: 1,
    justifyContent: "center",
  },
  dynamicHeaderTitle: {
    fontSize: Platform.select({ web: 18, default: 14 }),
    fontWeight: "900",
    fontStyle: "italic",
    fontFamily: Platform.select({
      web: '"Montserrat", "Poppins", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      default: undefined,
    }),
    letterSpacing: 0.4,
  },
  dynamicHeaderTitleDark: {
    color: "#0f172a",
  },
  dynamicHeaderTitleRed: {
    color: "#b91c1c",
  },
  dynamicHeaderSubtitle: {
    fontSize: Platform.select({ web: 11.5, default: 10 }),
    fontStyle: "italic",
    fontWeight: "500",
    color: "#475569",
    fontFamily: Platform.select({
      web: '"Montserrat", "Poppins", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      default: undefined,
    }),
    marginTop: 1,
  },
  dynamicHeaderAccentBar: {
    width: 34,
    height: 3,
    backgroundColor: "#dc2626",
    marginTop: 5,
    transform: [{ skewX: "-18deg" }],
  },
  cardFooterBox: {
    position: "absolute",
    bottom: "4.6%",
    left: "4%",
    maxWidth: "46%",
  },
  cardFooterText: {
    fontSize: Platform.select({ web: 11.5, default: 9 }),
    fontWeight: "800",
    fontFamily: Platform.select({
      web: '"Montserrat", "Poppins", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      default: undefined,
    }),
    letterSpacing: 0.1,
  },
  cardFooterDark: {
    color: "#0f172a",
  },
  cardFooterRed: {
    color: "#dc2626",
  },
  /* MOBILE EXACT IMAGE CARD STYLES */
  mobileExactCard: {
    position: "relative",
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 10,
  },
  mobileDynamicTitleBox: {
    position: "absolute",
    top: "2.2%",
    left: "31.5%",
    right: "4%",
    justifyContent: "center",
  },
  mobileExactFormArea: {
    position: "absolute",
    top: "50%",
    bottom: "10.5%",
    left: "8%",
    right: "8%",
    justifyContent: "center",
    alignItems: "center",
  },
  companyStatusPill: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
  },
  companyStatusText: {
    fontSize: 12,
    color: "#ffffff",
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  rightFormArea: {
    position: "absolute",
    top: "29%",
    bottom: "4%",
    left: "56%",
    right: "2%",
    backgroundColor: "transparent",
    paddingHorizontal: "3%",
    justifyContent: "center",
    alignItems: "center",
  },
  formContainer: {
    width: "100%",
    maxWidth: 310,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(185, 28, 28, 0.55)",
    borderWidth: 1,
    borderColor: "#f87171",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    marginBottom: 14,
    gap: 8,
  },
  errorBoxCompact: {
    paddingVertical: 5,
    marginBottom: 8,
  },
  errorText: {
    color: "#fecdd3",
    fontSize: 11,
    fontWeight: "600",
    flex: 1,
  },
  formGroup: {
    width: "100%",
  },
  fieldLabel: {
    fontSize: 13,
    color: "#e2e8f0",
    fontWeight: "600",
    marginBottom: 6,
  },
  fieldLabelCompact: {
    fontSize: 12,
    marginBottom: 4,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(22, 1, 8, 0.45)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
    borderRadius: 22,
    height: 42,
    paddingHorizontal: 14,
    overflow: "hidden",
  },
  inputWrapperCompact: {
    height: 38,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    color: "#ffffff",
    paddingVertical: 6,
    backgroundColor: "transparent",
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
  },
  eyeButton: {
    padding: 4,
  },
  rememberMeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    marginBottom: 16,
    alignSelf: "flex-start",
  },
  rememberMeRowCompact: {
    marginTop: 8,
    marginBottom: 10,
  },
  rememberCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.55)",
    backgroundColor: "rgba(22, 1, 8, 0.4)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  rememberCheckboxChecked: {
    backgroundColor: "#e11d48",
    borderColor: "#e11d48",
  },
  rememberMeText: {
    fontSize: 13,
    color: "#f1f5f9",
    fontWeight: "500",
  },
  forgotPasswordRow: {
    alignItems: "flex-end",
    marginTop: 8,
    marginBottom: 18,
  },
  forgotPasswordText: {
    fontSize: 12,
    color: "#cbd5e1",
    fontWeight: "500",
  },
  loginButton: {
    backgroundColor: "#e11d48",
    backgroundImage: Platform.select({
      web: "linear-gradient(90deg, #e11d48 0%, #be123c 100%)",
      default: undefined,
    }),
    borderRadius: 22,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#e11d48",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 5,
  },
  loginButtonCompact: {
    height: 40,
  },
  loginButtonDisabled: {
    opacity: 0.6,
  },
  loginButtonContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  loginButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  topUtilityBar: {
    position: "absolute",
    top: 14,
    right: 16,
    zIndex: 30,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  topUtilityBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  topUtilityText: {
    fontSize: 12,
    fontWeight: "700",
  },
  desktopThemedWelcomeBox: {
    position: "absolute",
    top: "6%",
    left: "56%",
    right: "4%",
    alignItems: "center",
    gap: 4,
  },
  mobileThemedWelcomeBox: {
    position: "absolute",
    top: "39%",
    left: "8%",
    right: "8%",
    alignItems: "center",
    gap: 3,
  },
  themedWelcomeTitle: {
    color: "#ffffff",
    fontSize: 32,
    fontWeight: "900",
    fontStyle: "italic",
    letterSpacing: 0.5,
  },
  themedWelcomePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.45)",
    backgroundColor: "rgba(0,0,0,0.14)",
    marginTop: 2,
  },
  themedWelcomePillText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
  },
  topStatusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  topStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  utilityBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 25,
    backgroundColor: "transparent",
  },
  topSingleIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    ...(Platform.OS === "web"
      ? ({ transition: "transform 0.15s ease, box-shadow 0.15s ease", cursor: "pointer" } as any)
      : {}),
  },
  utilityDropdown: {
    position: "absolute",
    top: 48,
    right: 0,
    minWidth: 215,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  utilityStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  utilityStatusTitle: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#0f172a",
  },
  utilityStatusSub: {
    fontSize: 11,
    fontWeight: "700",
    marginTop: 1,
  },
  utilityMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    ...(Platform.OS === "web"
      ? ({ transition: "background-color 0.15s ease", cursor: "pointer" } as any)
      : {}),
  },
  licenseWarningBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(180, 83, 9, 0.35)",
    borderWidth: 1,
    borderColor: "rgba(253, 224, 71, 0.55)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginBottom: 10,
    gap: 7,
  },
  licenseWarningText: {
    color: "#fef9c3",
    fontSize: 11,
    fontWeight: "600",
    flex: 1,
  },
  usernameFieldWrap: {
    position: "relative",
    zIndex: 40,
  },
  usernameDivider: {
    width: 1,
    height: 22,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    marginHorizontal: 8,
  },
  usersIconBtn: {
    width: 34,
    height: 26,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    ...(Platform.OS === "web"
      ? ({ transition: "transform 0.15s ease, background-color 0.15s ease", cursor: "pointer" } as any)
      : {}),
  },
  userDropdownList: {
    position: "absolute",
    top: 44,
    right: 0,
    width: 195,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
    zIndex: 50,
  },
  userDropdownStateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  userDropdownStateText: {
    fontSize: 12,
    fontWeight: "600",
  },
  userDropdownRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userDropdownRowText: {
    flex: 1,
    fontSize: 12.5,
  },
});
