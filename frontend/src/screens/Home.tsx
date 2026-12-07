// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: src/screens/BackofficeHomeScreen.tsx
// Description: Complete database-driven Unipro ERP Home / Dashboard screen
//              migrated from Welcome.aspx.cs & Welcome_Outlet.aspx.cs with
//              Deep Burgundy / Dark Maroon / Rose Pink / Blush Pink / White UI.
// ==============================================================================

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  LayoutAnimation,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { LoginSuccessPayload } from "./login";
import { fetchDashboardAll, UnauthorizedError } from "../services/dashboardApi";
import { DashboardAllResponse } from "../types/dashboard";
import {
  formatMoney,
  LocationHorizontalBars,
  MonthlyGroupedBarChart,
  MonthlySalesAreaChart,
  PaymodeDonutChart,
  ThemePalette,
} from "../components/DashboardCharts";
import { useAppTheme } from "../context/ThemeContext";
import { useAppConfig } from "../config/ConfigContext";
import { AppConfigModal, ThemeTypographyModal } from "../components/ThemeAndConfigModals";
import { AnimatedEntrance, DashboardSkeletonLoader } from "../components/AnimatedLoader";
import { ParamMasterScreen } from "../paramMaster/ParamMasterScreen";
import { CompanyMasterScreen } from "./Company";
import { LocationMasterScreen } from "./Location";
import { TerminalMasterScreen } from "./Terminal";

interface BackofficeHomeScreenProps {
  session: LoginSuccessPayload;
  onLogout: () => void;
}

const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

function resolveModuleIcon(label: string): keyof typeof MaterialCommunityIcons.glyphMap {
  const l = label.toLowerCase();
  if (l === "home") return "home";
  if (l.includes("admin")) return "shield-account-outline";
  if (l.includes("inventory group")) return "layers-outline";
  if (l.includes("inventory")) return "cube-outline";
  if (l.includes("salesman")) return "badge-account-outline";
  if (l.includes("sales")) return "cart-outline";
  if (l.includes("purchase")) return "shopping-outline";
  if (l.includes("partner")) return "handshake-outline";
  if (l.includes("package")) return "package-variant";
  if (l.includes("member")) return "card-account-details-outline";
  if (l.includes("promotion")) return "tag-multiple-outline";
  if (l.includes("transfer")) return "swap-horizontal";
  if (l.includes("stock")) return "package-variant-closed";
  if (l.includes("management")) return "sitemap-outline";
  if (l.includes("account")) return "cash-multiple";
  if (l.includes("report")) return "chart-box-outline";
  if (l.includes("daily")) return "calendar-clock-outline";
  if (l.includes("security")) return "lock-outline";
  if (l.includes("utility")) return "tools";
  if (l.includes("issue")) return "clipboard-text-outline";
  return "folder-outline";
}

const PAYMENT_CARD_ACCENTS = [
  { bg: "#fff1f2", iconBg: "#ffe4e6", iconColor: "#be123c", icon: "cash" as const },
  { bg: "#eff6ff", iconBg: "#dbeafe", iconColor: "#1d4ed8", icon: "credit-card-outline" as const },
  { bg: "#fff7ed", iconBg: "#ffedd5", iconColor: "#c2410c", icon: "qrcode-scan" as const },
  { bg: "#f5f3ff", iconBg: "#ede9fe", iconColor: "#6d28d9", icon: "dots-horizontal-circle-outline" as const },
];

function AnimatedSidebarItem({
  item,
  isActive,
  isExpanded,
  hasSub,
  onPress,
  theme,
  styles,
}: {
  item: { key: string; label: string; icon: any };
  isActive: boolean;
  isExpanded: boolean;
  hasSub: boolean;
  onPress: () => void;
  theme: any;
  styles: any;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const iconBounce = useRef(new Animated.Value(1)).current;
  const rippleScale = useRef(new Animated.Value(0)).current;
  const rippleOpacity = useRef(new Animated.Value(0)).current;
  const chevronAnim = useRef(new Animated.Value(isExpanded ? 1 : 0)).current;
  const accentAnim = useRef(new Animated.Value(isActive ? 1 : 0)).current;
  const [hovered, setHovered] = useState(false);

  const ease = Easing.bezier(0.22, 1, 0.36, 1);

  useEffect(() => {
    Animated.timing(chevronAnim, {
      toValue: isExpanded ? 1 : 0,
      duration: 280,
      easing: ease,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [isExpanded]);

  useEffect(() => {
    Animated.timing(accentAnim, {
      toValue: isActive ? 1 : 0,
      duration: 300,
      easing: ease,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [isActive]);

  const handlePress = () => {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 1.02, duration: 140, easing: ease, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(scaleAnim, { toValue: 1.0, duration: 160, easing: ease, useNativeDriver: Platform.OS !== "web" }),
      ]),
      Animated.sequence([
        Animated.timing(iconBounce, { toValue: 1.18, duration: 140, easing: ease, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(iconBounce, { toValue: 1.0, duration: 160, easing: ease, useNativeDriver: Platform.OS !== "web" }),
      ]),
      Animated.sequence([
        Animated.parallel([
          Animated.timing(rippleScale, { toValue: 1, duration: 320, easing: ease, useNativeDriver: Platform.OS !== "web" }),
          Animated.timing(rippleOpacity, { toValue: 0.25, duration: 120, useNativeDriver: Platform.OS !== "web" }),
        ]),
        Animated.timing(rippleOpacity, { toValue: 0, duration: 200, useNativeDriver: Platform.OS !== "web" }),
      ]),
    ]).start(() => {
      rippleScale.setValue(0);
    });
    onPress();
  };

  const chevronRotate = chevronAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "90deg"],
  });

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[
          styles.sidebarItem,
          !isActive && hovered && { backgroundColor: "rgba(255,255,255,0.09)" },
          isActive && styles.sidebarItemActive,
          isActive && Platform.OS === "web"
            ? ({ backgroundImage: `linear-gradient(90deg, #fff1f5 0%, ${theme.blushBg} 100%)` } as any)
            : null,
          { overflow: "hidden", position: "relative" },
        ]}
        onPress={handlePress}
        activeOpacity={0.85}
        {...(Platform.OS === "web"
          ? {
            onMouseEnter: () => setHovered(true),
            onMouseLeave: () => setHovered(false),
          }
          : {})}
      >
        {/* Glowing vertical left accent line */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 0,
            top: 4,
            bottom: 4,
            width: 4,
            borderRadius: 4,
            backgroundColor: theme.burgundy,
            opacity: accentAnim,
            transform: [{ scaleY: accentAnim }],
          }}
        />
        {/* Subtle ripple */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: "20%",
            top: -10,
            width: 140,
            height: 60,
            borderRadius: 999,
            backgroundColor: isActive ? theme.rosePink : "#ffffff",
            opacity: rippleOpacity,
            transform: [{ scale: rippleScale }],
          }}
        />
        <View style={styles.sidebarItemLeft}>
          <Animated.View style={{ transform: [{ scale: iconBounce }] }}>
            <MaterialCommunityIcons
              name={item.icon}
              size={18}
              color={isActive ? theme.burgundyDark : "#f8fafc"}
            />
          </Animated.View>
          <Text style={[styles.sidebarItemText, isActive && styles.sidebarItemTextActive]}>
            {item.label}
          </Text>
        </View>
        {hasSub ? (
          <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
            <MaterialCommunityIcons
              name="chevron-right"
              size={16}
              color={isActive ? theme.burgundyDark : "rgba(255,255,255,0.75)"}
            />
          </Animated.View>
        ) : null}
      </TouchableOpacity>
    </Animated.View>
  );
}

function getSubMenuIcon(formCode: string, label?: string): any {
  const map: Record<string, string> = {
    liCompany: "office-building-outline",
    liLocation: "map-marker-outline",
    liTerminal: "monitor",
    liMerchandise: "basket-outline",
    liWarehouse: "warehouse",
    liParamMaster: "tune-variant",
  };
  if (map[formCode]) return map[formCode];
  const text = `${formCode} ${label || ""}`.toLowerCase();
  if (text.includes("report")) return "chart-box-outline";
  if (text.includes("discount") || text.includes("promo")) return "tag-outline";
  if (text.includes("price")) return "currency-usd";
  if (text.includes("stock") || text.includes("inventory")) return "package-variant-closed";
  if (text.includes("purchase") || text.includes("grn") || text.includes("po")) return "shopping-outline";
  if (text.includes("sales") || text.includes("invoice") || text.includes("pos")) return "cart-outline";
  if (text.includes("user") || text.includes("customer") || text.includes("supplier") || text.includes("salesman")) return "account-outline";
  return "file-document-outline";
}

function AnimatedSubMenuItem({
  sub,
  index,
  isActive,
  onPress,
  theme,
  styles,
}: {
  sub: { formCode: string; label: string };
  index: number;
  isActive: boolean;
  onPress: () => void;
  theme: any;
  styles: any;
}) {
  const enterAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const iconBounce = useRef(new Animated.Value(1)).current;
  const rippleScale = useRef(new Animated.Value(0)).current;
  const rippleOpacity = useRef(new Animated.Value(0)).current;
  const [hovered, setHovered] = useState(false);
  const ease = Easing.bezier(0.22, 1, 0.36, 1);

  useEffect(() => {
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: 240,
      delay: Math.min(index * 35, 210),
      easing: ease,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, []);

  const handlePress = () => {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 1.02, duration: 130, easing: ease, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(scaleAnim, { toValue: 1.0, duration: 150, easing: ease, useNativeDriver: Platform.OS !== "web" }),
      ]),
      Animated.sequence([
        Animated.timing(iconBounce, { toValue: 1.18, duration: 130, easing: ease, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(iconBounce, { toValue: 1.0, duration: 150, easing: ease, useNativeDriver: Platform.OS !== "web" }),
      ]),
      Animated.sequence([
        Animated.parallel([
          Animated.timing(rippleScale, { toValue: 1, duration: 300, easing: ease, useNativeDriver: Platform.OS !== "web" }),
          Animated.timing(rippleOpacity, { toValue: 0.22, duration: 110, useNativeDriver: Platform.OS !== "web" }),
        ]),
        Animated.timing(rippleOpacity, { toValue: 0, duration: 190, useNativeDriver: Platform.OS !== "web" }),
      ]),
    ]).start(() => {
      rippleScale.setValue(0);
    });
    onPress();
  };

  return (
    <Animated.View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingLeft: 10,
        opacity: enterAnim,
        transform: [
          {
            translateY: enterAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [-6, 0],
            }),
          },
          { scale: scaleAnim },
        ],
      }}
    >
      {/* Timeline Node */}
      <View
        style={{
          width: 9,
          height: 9,
          borderRadius: 999,
          backgroundColor: isActive ? "#ffffff" : theme.burgundyDark,
          borderWidth: 1.5,
          borderColor: "#ffffff",
          marginRight: 7,
          zIndex: 2,
          ...(isActive && Platform.OS === "web"
            ? ({ boxShadow: `0 0 8px #ffffff` } as any)
            : {}),
        }}
      />
      <TouchableOpacity
        style={[
          styles.subMenuItem,
          {
            flex: 1,
            borderRadius: 10,
            paddingHorizontal: 10,
            paddingVertical: 7,
            marginVertical: 2,
            backgroundColor: isActive
              ? theme.blushBg
              : hovered
                ? "rgba(255,255,255,0.14)"
                : "rgba(255,255,255,0.08)",
            borderWidth: 1,
            borderColor: isActive ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.1)",
            overflow: "hidden",
            position: "relative",
          },
          isActive && Platform.OS === "web"
            ? ({ backgroundImage: `linear-gradient(90deg, #fff1f5 0%, ${theme.blushBg} 100%)` } as any)
            : null,
        ]}
        activeOpacity={0.85}
        onPress={handlePress}
        {...(Platform.OS === "web"
          ? {
            onMouseEnter: () => setHovered(true),
            onMouseLeave: () => setHovered(false),
          }
          : {})}
      >
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: "20%",
            top: -10,
            width: 120,
            height: 50,
            borderRadius: 999,
            backgroundColor: isActive ? theme.rosePink : "#ffffff",
            opacity: rippleOpacity,
            transform: [{ scale: rippleScale }],
          }}
        />
        <Animated.View style={{ transform: [{ scale: iconBounce }], marginRight: 6 }}>
          <MaterialCommunityIcons
            name={getSubMenuIcon(sub.formCode, sub.label)}
            size={14}
            color={isActive ? theme.burgundyDark : "#ffffff"}
          />
        </Animated.View>
        <Text
          style={[
            styles.subMenuText,
            { flex: 1, textAlign: "left", fontSize: 11.5 },
            isActive && { color: theme.burgundyDark, fontWeight: "700" },
          ]}
          numberOfLines={1}
        >
          {sub.label}
        </Text>
        <MaterialCommunityIcons
          name="chevron-right"
          size={14}
          color={isActive ? theme.burgundyDark : "rgba(255,255,255,0.65)"}
        />
      </TouchableOpacity>
    </Animated.View>
  );
}

function AnimatedHeaderPill({
  icon,
  label,
  active,
  onPress,
  theme,
  styles,
  accessibilityLabel,
}: {
  icon: any;
  label: string;
  active?: boolean;
  onPress: () => void;
  theme: any;
  styles: any;
  accessibilityLabel: string;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const iconBounce = useRef(new Animated.Value(1)).current;
  const [hovered, setHovered] = useState(false);
  const ease = Easing.bezier(0.22, 1, 0.36, 1);

  const handlePress = () => {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 0.96, duration: 100, easing: ease, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 160, easing: ease, useNativeDriver: Platform.OS !== "web" }),
      ]),
      Animated.sequence([
        Animated.timing(iconBounce, { toValue: 1.18, duration: 120, easing: ease, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(iconBounce, { toValue: 1, duration: 140, easing: ease, useNativeDriver: Platform.OS !== "web" }),
      ]),
    ]).start();
    onPress();
  };

  return (
    <Animated.View
      style={{
        transform: [{ scale: scaleAnim }, { translateY: hovered ? -1.5 : 0 }],
      }}
    >
      <TouchableOpacity
        style={[
          styles.headerActionPill,
          hovered && {
            borderColor: theme.burgundyLight,
            shadowOpacity: 0.14,
            shadowRadius: 8,
          },
          active && {
            backgroundColor: theme.blushBg,
            borderColor: theme.burgundy,
          },
        ]}
        onPress={handlePress}
        accessibilityLabel={accessibilityLabel}
        activeOpacity={0.85}
        {...(Platform.OS === "web"
          ? {
            onMouseEnter: () => setHovered(true),
            onMouseLeave: () => setHovered(false),
          }
          : {})}
      >
        <Animated.View style={{ transform: [{ scale: iconBounce }] }}>
          <MaterialCommunityIcons name={icon} size={16} color={theme.burgundy} />
        </Animated.View>
        <Text style={styles.headerActionPillText}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

function AnimatedHeaderIconBtn({
  icon,
  color,
  mode = "bounce",
  badge,
  onPress,
  styles,
  theme,
  accessibilityLabel,
}: {
  icon: any;
  color: string;
  mode?: "bounce" | "swing";
  badge?: boolean;
  onPress: () => void;
  styles: any;
  theme: any;
  accessibilityLabel: string;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const iconAnim = useRef(new Animated.Value(0)).current;
  const [hovered, setHovered] = useState(false);
  const ease = Easing.bezier(0.22, 1, 0.36, 1);

  const handlePress = () => {
    iconAnim.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 0.92, duration: 90, easing: ease, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 160, easing: ease, useNativeDriver: Platform.OS !== "web" }),
      ]),
      mode === "swing"
        ? Animated.sequence([
          Animated.timing(iconAnim, { toValue: -1, duration: 70, useNativeDriver: Platform.OS !== "web" }),
          Animated.timing(iconAnim, { toValue: 1, duration: 90, useNativeDriver: Platform.OS !== "web" }),
          Animated.timing(iconAnim, { toValue: -0.5, duration: 70, useNativeDriver: Platform.OS !== "web" }),
          Animated.timing(iconAnim, { toValue: 0, duration: 70, useNativeDriver: Platform.OS !== "web" }),
        ])
        : Animated.sequence([
          Animated.timing(iconAnim, { toValue: 1, duration: 120, easing: ease, useNativeDriver: Platform.OS !== "web" }),
          Animated.timing(iconAnim, { toValue: 0, duration: 150, easing: ease, useNativeDriver: Platform.OS !== "web" }),
        ]),
    ]).start();
    onPress();
  };

  const iconTransform =
    mode === "swing"
      ? [
        {
          rotate: iconAnim.interpolate({
            inputRange: [-1, 0, 1],
            outputRange: ["-14deg", "0deg", "14deg"],
          }),
        },
      ]
      : [
        {
          scale: iconAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 1.2],
          }),
        },
      ];

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[
          styles.iconCircleBtn,
          hovered && {
            borderColor: theme.burgundyLight,
            shadowOpacity: 0.16,
            shadowRadius: 8,
          },
        ]}
        onPress={handlePress}
        accessibilityLabel={accessibilityLabel}
        activeOpacity={0.85}
        {...(Platform.OS === "web"
          ? {
            onMouseEnter: () => setHovered(true),
            onMouseLeave: () => setHovered(false),
          }
          : {})}
      >
        <Animated.View style={{ transform: iconTransform }}>
          <MaterialCommunityIcons name={icon} size={20} color={color} />
        </Animated.View>
        {badge ? <View style={styles.notifDot} /> : null}
      </TouchableOpacity>
    </Animated.View>
  );
}

function AnimatedHamburgerButton({
  isOpen,
  onPress,
  styles,
  theme,
}: {
  isOpen: boolean;
  onPress: () => void;
  styles: any;
  theme: any;
}) {
  const morphAnim = useRef(new Animated.Value(isOpen ? 1 : 0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rippleScale = useRef(new Animated.Value(0)).current;
  const rippleOpacity = useRef(new Animated.Value(0)).current;
  const [hovered, setHovered] = useState(false);
  const ease = Easing.bezier(0.22, 1, 0.36, 1);

  useEffect(() => {
    Animated.timing(morphAnim, {
      toValue: isOpen ? 1 : 0,
      duration: 300,
      easing: ease,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [isOpen]);

  const handlePress = () => {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 0.92, duration: 100, easing: ease, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 180, easing: ease, useNativeDriver: Platform.OS !== "web" }),
      ]),
      Animated.sequence([
        Animated.parallel([
          Animated.timing(rippleScale, { toValue: 1, duration: 300, easing: ease, useNativeDriver: Platform.OS !== "web" }),
          Animated.timing(rippleOpacity, { toValue: 0.25, duration: 100, useNativeDriver: Platform.OS !== "web" }),
        ]),
        Animated.timing(rippleOpacity, { toValue: 0, duration: 200, useNativeDriver: Platform.OS !== "web" }),
      ]),
    ]).start(() => {
      rippleScale.setValue(0);
    });
    onPress();
  };

  const topRotate = morphAnim.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "45deg"] });
  const topY = morphAnim.interpolate({ inputRange: [0, 1], outputRange: [-5, 0] });
  const midOpacity = morphAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0, 0] });
  const midScale = morphAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.2] });
  const botRotate = morphAnim.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "-45deg"] });
  const botY = morphAnim.interpolate({ inputRange: [0, 1], outputRange: [5, 0] });

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }, { translateY: hovered ? -1 : 0 }] }}>
      <TouchableOpacity
        style={[
          styles.menuToggleBtn,
          { overflow: "hidden", position: "relative" },
          hovered && { shadowOpacity: 0.16, shadowRadius: 8, borderColor: theme.burgundyLight },
        ]}
        onPress={handlePress}
        accessibilityLabel="Toggle navigation menu"
        activeOpacity={0.85}
        {...(Platform.OS === "web"
          ? {
            onMouseEnter: () => setHovered(true),
            onMouseLeave: () => setHovered(false),
          }
          : {})}
      >
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            width: 44,
            height: 44,
            borderRadius: 999,
            backgroundColor: theme.burgundyLight,
            opacity: rippleOpacity,
            transform: [{ scale: rippleScale }],
          }}
        />
        <View style={{ width: 18, height: 14, justifyContent: "center", alignItems: "center" }}>
          <Animated.View
            style={{
              position: "absolute",
              width: 18,
              height: 2.2,
              borderRadius: 2,
              backgroundColor: theme.burgundyDark,
              transform: [{ translateY: topY }, { rotate: topRotate }],
            }}
          />
          <Animated.View
            style={{
              position: "absolute",
              width: 18,
              height: 2.2,
              borderRadius: 2,
              backgroundColor: theme.burgundyDark,
              opacity: midOpacity,
              transform: [{ scaleX: midScale }],
            }}
          />
          <Animated.View
            style={{
              position: "absolute",
              width: 18,
              height: 2.2,
              borderRadius: 2,
              backgroundColor: theme.burgundyDark,
              transform: [{ translateY: botY }, { rotate: botRotate }],
            }}
          />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

function AnimatedProfilePill({
  label,
  isOpen,
  onPress,
  styles,
  theme,
}: {
  label: string;
  isOpen: boolean;
  onPress: () => void;
  styles: any;
  theme: any;
}) {
  const chevronAnim = useRef(new Animated.Value(isOpen ? 1 : 0)).current;
  const rippleScale = useRef(new Animated.Value(0)).current;
  const rippleOpacity = useRef(new Animated.Value(0)).current;
  const [hovered, setHovered] = useState(false);
  const ease = Easing.bezier(0.22, 1, 0.36, 1);

  useEffect(() => {
    Animated.timing(chevronAnim, {
      toValue: isOpen ? 1 : 0,
      duration: 280,
      easing: ease,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [isOpen]);

  const handlePress = () => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(rippleScale, { toValue: 1, duration: 280, easing: ease, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(rippleOpacity, { toValue: 0.22, duration: 100, useNativeDriver: Platform.OS !== "web" }),
      ]),
      Animated.timing(rippleOpacity, { toValue: 0, duration: 180, useNativeDriver: Platform.OS !== "web" }),
    ]).start(() => {
      rippleScale.setValue(0);
    });
    onPress();
  };

  const chevronRotate = chevronAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  return (
    <Animated.View style={{ transform: [{ translateY: hovered ? -1.5 : 0 }] }}>
      <TouchableOpacity
        style={[
          styles.userPillBtn,
          { overflow: "hidden", position: "relative" },
          (hovered || isOpen) && {
            borderColor: theme.burgundy,
            shadowOpacity: 0.16,
            shadowRadius: 8,
          },
          hovered && Platform.OS === "web"
            ? ({ backgroundImage: `linear-gradient(135deg, #ffffff 0%, ${theme.blushBg} 100%)` } as any)
            : null,
        ]}
        onPress={handlePress}
        activeOpacity={0.85}
        {...(Platform.OS === "web"
          ? {
            onMouseEnter: () => setHovered(true),
            onMouseLeave: () => setHovered(false),
          }
          : {})}
      >
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: "20%",
            top: -10,
            width: 90,
            height: 60,
            borderRadius: 999,
            backgroundColor: theme.burgundyLight,
            opacity: rippleOpacity,
            transform: [{ scale: rippleScale }],
          }}
        />
        <View
          style={[
            styles.userAvatar,
            hovered && { transform: [{ scale: 1.08 }] },
            hovered && Platform.OS === "web"
              ? ({ boxShadow: `0 0 8px ${theme.rosePink}` } as any)
              : null,
          ]}
        >
          <MaterialCommunityIcons name="account" size={16} color="#ffffff" />
        </View>
        <Text style={[styles.userPillText, hovered && { color: theme.burgundy }]} numberOfLines={1}>
          {label}
        </Text>
        <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
          <MaterialCommunityIcons name="chevron-down" size={16} color={theme.textMuted} />
        </Animated.View>
      </TouchableOpacity>
    </Animated.View>
  );
}

function HoverKpiCard({
  style,
  lightIcon = false,
  theme,
  children,
}: {
  style?: any;
  lightIcon?: boolean;
  theme: any;
  children: React.ReactNode;
}) {
  const hoverAnim = useRef(new Animated.Value(0)).current;
  const ease = Easing.bezier(0.22, 1, 0.36, 1);

  const onEnter = () => {
    Animated.timing(hoverAnim, {
      toValue: 1,
      duration: 260,
      easing: ease,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  };

  const onLeave = () => {
    Animated.timing(hoverAnim, {
      toValue: 0,
      duration: 240,
      easing: ease,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  };

  const liftY = hoverAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -3] });
  const bgY = hoverAnim.interpolate({ inputRange: [0, 1], outputRange: [6, -2] });
  const bgOpacity = hoverAnim.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.24] });
  const bgScale = hoverAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.08] });

  return (
    <Animated.View
      style={[
        style,
        { position: "relative", overflow: "hidden", transform: [{ translateY: liftY }] },
      ]}
      {...(Platform.OS === "web"
        ? {
          onMouseEnter: onEnter,
          onMouseLeave: onLeave,
        }
        : {})}
    >
      {children}
      <Animated.View
        pointerEvents="none"
        style={{
          position: "absolute",
          right: 10,
          bottom: 6,
          opacity: bgOpacity,
          transform: [{ translateY: bgY }, { scale: bgScale }],
        }}
      >
        <MaterialCommunityIcons
          name="trending-up"
          size={28}
          color={lightIcon ? "#ffffff" : theme.burgundy}
        />
      </Animated.View>
    </Animated.View>
  );
}

function AnimatedTopItemRow({
  index,
  rank,
  itemCode,
  itemName,
  qty,
  amountFormatted,
  amountWidth,
  isAlt,
  isSelected,
  onPress,
  theme,
  styles,
}: {
  index: number;
  rank: number;
  itemCode: string;
  itemName: string;
  qty: number | string;
  amountFormatted: string;
  amountWidth: number;
  isAlt: boolean;
  isSelected: boolean;
  onPress: () => void;
  theme: any;
  styles: any;
}) {
  const enterAnim = useRef(new Animated.Value(0)).current;
  const [hovered, setHovered] = useState(false);
  const ease = Easing.bezier(0.22, 1, 0.36, 1);

  useEffect(() => {
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: 240,
      delay: Math.min(index * 35, 350),
      easing: ease,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, []);

  const active = hovered || isSelected;

  return (
    <Animated.View
      style={{
        opacity: enterAnim,
        transform: [
          {
            translateY: enterAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [8, 0],
            }),
          },
          { translateY: active ? -1 : 0 },
        ],
      }}
    >
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        style={[
          styles.tableRow,
          isAlt && styles.tableRowAlt,
          active && {
            backgroundColor: theme.blushBg,
            borderRadius: 8,
            shadowColor: theme.burgundy,
            shadowOpacity: 0.08,
            shadowRadius: 6,
          },
          active && Platform.OS === "web"
            ? ({ backgroundImage: `linear-gradient(90deg, #fff1f5 0%, ${theme.blushBg} 100%)` } as any)
            : null,
        ]}
        {...(Platform.OS === "web"
          ? {
            onMouseEnter: () => setHovered(true),
            onMouseLeave: () => setHovered(false),
          }
          : {})}
      >
        <View style={{ width: 28, alignItems: "flex-start" }}>
          <View
            style={[
              {
                width: 20,
                height: 20,
                borderRadius: 6,
                backgroundColor: theme.burgundy,
                alignItems: "center",
                justifyContent: "center",
              },
              active && { transform: [{ scale: 1.08 }] },
            ]}
          >
            <Text style={{ fontSize: 10, fontWeight: "800", color: "#ffffff" }}>{rank}</Text>
          </View>
        </View>
        <Text style={[styles.td, { width: 72 }]} numberOfLines={1}>
          {itemCode}
        </Text>
        <Text style={[styles.td, { flex: 1, fontWeight: "600" }]} numberOfLines={1}>
          {itemName}
        </Text>
        <View style={{ width: 52, alignItems: "flex-end" }}>
          <View
            style={[
              { backgroundColor: theme.blushBg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 7 },
              active && { transform: [{ scale: 1.05 }], backgroundColor: "#ffffff" },
            ]}
          >
            <Text style={{ fontSize: 11, fontWeight: "700", color: theme.burgundyDark }}>{qty}</Text>
          </View>
        </View>
        <View style={{ width: amountWidth, alignItems: "flex-end" }}>
          <View
            style={[
              { backgroundColor: theme.burgundy, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
              active && { transform: [{ scale: 1.04 }] },
            ]}
          >
            <Text style={{ fontSize: 10.5, fontWeight: "800", color: "#ffffff" }} numberOfLines={1}>
              {amountFormatted}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function BackofficeHomeScreen({
  session,
  onLogout,
}: BackofficeHomeScreenProps) {
  const { width: winW } = useWindowDimensions();
  const isDesktop = winW >= 1024;
  const isTablet = winW >= 680 && winW < 1024;

  const now = useMemo(() => new Date(), []);
  const defaultLoc = session.hqOrOutlet === "HQ" ? "--All--" : session.locationCode || "--All--";
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedDay, setSelectedDay] = useState<number>(now.getDate());
  const [selectedLocation, setSelectedLocation] = useState<string>(defaultLoc);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState<boolean>(false);
  const [loggingOut, setLoggingOut] = useState<boolean>(false);
  const [selectedSalesRank, setSelectedSalesRank] = useState<number | null>(null);
  const [selectedPurchaseRank, setSelectedPurchaseRank] = useState<number | null>(null);
  const [companyTab, setCompanyTab] = useState<"list" | "form">("list");
  const [locationTab, setLocationTab] = useState<"list" | "form">("list");
  const [terminalTab, setTerminalTab] = useState<"list" | "form">("list");
  const [hoveredPayIdx, setHoveredPayIdx] = useState<number | null>(null);

  const [appliedFilters, setAppliedFilters] = useState<{
    month: number;
    year: number;
    day: number;
    locationCode: string;
  }>({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    day: now.getDate(),
    locationCode: defaultLoc,
  });
  const [filterMode, setFilterMode] = useState<"date" | "location">("date");
  const [pendingMode, setPendingMode] = useState<"date" | "location">("date");

  const [dashboard, setDashboard] = useState<DashboardAllResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(isDesktop);
  const [activeNav, setActiveNav] = useState<string>("home");
  const [expandedModule, setExpandedModule] = useState<string | null>(null);
  const [activeSubCode, setActiveSubCode] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showUserMenu, setShowUserMenu] = useState<boolean>(false);
  const [showConfigModal, setShowConfigModal] = useState<boolean>(false);
  const [showThemeModal, setShowThemeModal] = useState<boolean>(false);
  const [showDateModal, setShowDateModal] = useState<boolean>(false);
  const [showMonthYearJump, setShowMonthYearJump] = useState<boolean>(false);
  const [showLocationModal, setShowLocationModal] = useState<boolean>(false);
  const [showLiveLocationModal, setShowLiveLocationModal] = useState<boolean>(false);

  const { theme, fontFamily } = useAppTheme();
  const { config } = useAppConfig();
  const styles = useMemo(() => createStyles(theme, fontFamily), [theme, fontFamily]);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setSidebarOpen(isDesktop);
  }, [isDesktop]);

  const loadDashboard = useCallback(
    async (
      targetFilters: {
        month: number;
        year: number;
        day: number;
        locationCode: string;
      },
      isManualRefresh = false
    ) => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMsg(null);

      try {
        const daysInTargetMonth = new Date(targetFilters.year, targetFilters.month, 0).getDate();
        const safeDay = Math.min(targetFilters.day, daysInTargetMonth);
        const dateParam = `${targetFilters.year}-${String(targetFilters.month).padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`;

        const res = await fetchDashboardAll(
          session.token,
          {
            month: targetFilters.month,
            year: targetFilters.year,
            date: dateParam,
            locationCode: targetFilters.locationCode,
          },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setDashboard(res);
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === "AbortError") {
          return;
        }
        if (err instanceof UnauthorizedError) {
          onLogout();
          return;
        }
        setErrorMsg((err as Error)?.message || "Unable to load dashboard data.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [session.token, onLogout]
  );

  // Initial load on mount only; subsequent date/location changes load when Fetch is clicked
  useEffect(() => {
    loadDashboard(appliedFilters, false);
    return () => {
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.token]);

  const prevLicenseVersionRef = useRef<string>(config.license.version);
  useEffect(() => {
    const nextVer = config.license.version;
    if (prevLicenseVersionRef.current && nextVer && prevLicenseVersionRef.current !== nextVer) {
      loadDashboard(appliedFilters, true);
    }
    prevLicenseVersionRef.current = nextVer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.license.version]);

  const handleFetchClick = () => {
    setFilterMode(pendingMode === "location" && selectedLocation !== "--All--" ? "location" : "date");
    const nextFilters = {
      month: selectedMonth,
      year: selectedYear,
      day: selectedDay,
      locationCode: selectedLocation,
    };
    setAppliedFilters(nextFilters);
    loadDashboard(nextFilters, true);
  };

  const handleSelectLocation = (locCode: string) => {
    setSelectedLocation(locCode);
    setPendingMode("location");
    setShowLocationModal(false);
  };

  const handleRefreshClick = () => {
    abortRef.current?.abort();
    const today = new Date();
    const resetFilters = {
      month: today.getMonth() + 1,
      year: today.getFullYear(),
      day: today.getDate(),
      locationCode: defaultLoc,
    };
    setSelectedMonth(resetFilters.month);
    setSelectedYear(resetFilters.year);
    setSelectedDay(resetFilters.day);
    setSelectedLocation(resetFilters.locationCode);
    setPendingMode("date");
    setFilterMode("date");
    setAppliedFilters(resetFilters);
    setLoading(false);
    setRefreshing(false);
    setErrorMsg(null);
    setDashboard((prev) =>
      prev
        ? {
          ...prev,
          summary: {
            todaySales: 0,
            currentWeekSales: 0,
            weekSalesGrowthPct: 0,
            monthSales: 0,
            monthSalesGrowthPct: 0,
            totalSales: 0,
            todayPurchase: 0,
            currentWeekPurchase: 0,
            monthPurchase: 0,
            totalPurchase: 0,
          },
          locationWiseSales: [],
          paymodeWiseSales: [],
          paymentSummary: [],
          monthlySalesPurchases: [],
          topSalesItems: [],
          topPurchaseItems: [],
          outletWeekly: null,
        }
        : null
    );
  };

  const parsedConfigDecimals = parseInt(config.params.SALESDECIMALROUNDOFF, 10);
  const parsedPurchaseDecimals = parseInt(config.params.PURCHASEDECIMALROUNDOFF, 10);
  const currency = config.params.DEFAULTCURRENCY || dashboard?.metadata?.currency || "SGD";
  const salesDecimals = Number.isFinite(parsedConfigDecimals)
    ? parsedConfigDecimals
    : (dashboard?.metadata?.salesDecimalRoundOff ?? 2);
  const purchaseDecimals = Number.isFinite(parsedPurchaseDecimals)
    ? parsedPurchaseDecimals
    : (dashboard?.metadata?.purchaseDecimalRoundOff ?? 4);
  const companyName =
    dashboard?.metadata?.company?.companyName || session.companyName || "";
  const locations = dashboard?.metadata?.locations || [];
  const allowAllLocations = dashboard?.metadata?.allowAllLocations ?? session.hqOrOutlet === "HQ";
  const availableYears = useMemo(() => {
    const startYear = Math.max(now.getFullYear(), ...(dashboard?.metadata?.availableYears || [now.getFullYear()]));
    const years: number[] = [];
    for (let y = startYear; y >= 1950; y--) {
      years.push(y);
    }
    return years;
  }, [now, dashboard?.metadata?.availableYears]);
  const canViewSales = dashboard?.metadata?.permissions?.canViewSales ?? true;
  const canViewPurchase = dashboard?.metadata?.permissions?.canViewPurchase ?? true;
  const canAccessParamMaster =
    dashboard?.metadata?.permissions?.canAccessParamMaster ??
    (session.hqOrOutlet === "HQ" && Boolean(session.isAdmin));

  const selectedMonthLabel =
    MONTHS.find((m) => m.value === selectedMonth)?.label || String(selectedMonth);

  const appliedMonthLabel =
    MONTHS.find((m) => m.value === appliedFilters.month)?.label || String(appliedFilters.month);
  const appliedDateDisplay = useMemo(() => {
    const maxD = new Date(appliedFilters.year, appliedFilters.month, 0).getDate();
    const safeD = Math.min(appliedFilters.day, maxD);
    return `${String(safeD).padStart(2, "0")} ${appliedMonthLabel.slice(0, 3)} ${appliedFilters.year}`;
  }, [appliedFilters, appliedMonthLabel]);

  const selectedLocationLabel = useMemo(() => {
    if (selectedLocation === "--All--") return "All Locations";
    const match = locations.find((l) => l.locationCode === selectedLocation);
    return match ? match.locationName : selectedLocation;
  }, [selectedLocation, locations]);

  const appliedLocationLabel = useMemo(() => {
    if (appliedFilters.locationCode === "--All--") return "All Locations";
    const match = locations.find((l) => l.locationCode === appliedFilters.locationCode);
    return match ? match.locationName : appliedFilters.locationCode;
  }, [appliedFilters.locationCode, locations]);

  const scopeShortLabel =
    filterMode === "location" ? appliedLocationLabel : appliedMonthLabel.slice(0, 3);
  const scopeMonthYearLabel =
    filterMode === "location"
      ? appliedLocationLabel
      : `${appliedMonthLabel.slice(0, 3)} ${appliedFilters.year}`;
  const isCumYear = config.webConfig?.yearMode === "CumYear";
  const scopeYearLabel =
    filterMode === "location"
      ? appliedLocationLabel
      : isCumYear
        ? `Cumulative ≤ ${appliedFilters.year}`
        : String(appliedFilters.year);
  const scopeTodayLabel = filterMode === "location" ? appliedLocationLabel : "Today";

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredTopSales = useMemo(() => {
    const list = dashboard?.topSalesItems || [];
    if (!normalizedSearch) return list;
    return list.filter(
      (item) =>
        item.itemName.toLowerCase().includes(normalizedSearch) ||
        item.itemCode.toLowerCase().includes(normalizedSearch)
    );
  }, [dashboard?.topSalesItems, normalizedSearch]);

  const filteredTopPurchases = useMemo(() => {
    const list = dashboard?.topPurchaseItems || [];
    if (!normalizedSearch) return list;
    return list.filter(
      (item) =>
        item.itemName.toLowerCase().includes(normalizedSearch) ||
        item.itemCode.toLowerCase().includes(normalizedSearch)
    );
  }, [dashboard?.topPurchaseItems, normalizedSearch]);

  const filteredMenu = useMemo(() => {
    const dbModules = (dashboard?.metadata?.sidebarModules || []).map((m) => ({
      key: m.key,
      label: m.label,
      icon: resolveModuleIcon(m.label),
      subItems: m.subItems,
    }));
    const allItems = [
      { key: "home", label: "Dashboard", icon: "view-dashboard-outline" as const, subItems: [] },
      ...dbModules,
    ];
    if (!normalizedSearch) return allItems;
    return allItems.filter(
      (m) =>
        m.label.toLowerCase().includes(normalizedSearch) ||
        m.subItems?.some((s) => s.label.toLowerCase().includes(normalizedSearch))
    );
  }, [normalizedSearch, dashboard?.metadata?.sidebarModules]);

  const summary = dashboard?.summary || {
    todaySales: 0,
    currentWeekSales: 0,
    weekSalesGrowthPct: 0,
    monthSales: 0,
    monthSalesGrowthPct: 0,
    totalSales: 0,
    todayPurchase: 0,
    currentWeekPurchase: 0,
    monthPurchase: 0,
    totalPurchase: 0,
  };

  const renderTwoToneBrandName = (rawName: string) => {
    const clean = (rawName || "UNIPRO ERP").trim().toUpperCase();
    const spaceIdx = clean.indexOf(" ");
    if (spaceIdx === -1) {
      return (
        <Text style={styles.brandTitle} numberOfLines={1}>
          {clean}
        </Text>
      );
    }
    const firstWord = clean.slice(0, spaceIdx);
    const restWords = clean.slice(spaceIdx);
    return (
      <Text style={styles.brandTitle} numberOfLines={1}>
        <Text style={styles.brandTitleWhite}>{firstWord}</Text>
        <Text style={styles.brandTitlePink}>{restWords}</Text>
      </Text>
    );
  };

  const renderSidebarContent = () => (
    <View style={styles.sidebarInner}>
      <View style={styles.sidebarBrand}>
        <Svg
          viewBox="0 0 248 76"
          style={styles.sidebarFooterWaveSvg}
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id="brandWaveGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={theme.softPink} stopOpacity="0.45" />
              <Stop offset="100%" stopColor={theme.rosePink} stopOpacity="0.14" />
            </LinearGradient>
          </Defs>
          <Path
            d="M 75 76 Q 160 66 248 28 L 248 76 Z"
            fill="url(#brandWaveGrad)"
          />
          <Path
            d="M 95 76 Q 175 64 248 34"
            fill="none"
            stroke={theme.blushPink}
            strokeOpacity="0.7"
            strokeWidth="1.5"
          />
        </Svg>

        <View style={styles.sidebarBrandRow}>
          <View style={styles.brandCartImage}>
            <MaterialCommunityIcons name="cart-outline" size={22} color="#ffffff" />
          </View>
          <View style={styles.brandVerticalDivider} />
          <View style={{ flex: 1 }}>
            {renderTwoToneBrandName(companyName)}
            <Svg width="100%" height={7} viewBox="0 0 140 7" style={{ marginTop: 1 }}>
              <Path
                d="M 48 5 Q 94 1 136 4.5"
                fill="none"
                stroke={theme.blushPink}
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </Svg>
            <View style={styles.brandSubtitleRow}>
              <View style={styles.brandSubtitleLine} />
              <MaterialCommunityIcons
                name="storefront-outline"
                size={11}
                color="#ffffff"
              />
              <Text style={styles.brandSubtitle} numberOfLines={1}>
                RETAIL MANAGEMENT
              </Text>
              <View style={styles.brandSubtitleLine} />
            </View>
          </View>
        </View>
      </View>

      <ScrollView style={styles.sidebarMenu} showsVerticalScrollIndicator={false}>
        {filteredMenu.map((item) => {
          const isActive = activeNav === item.key;
          const isExpanded = expandedModule === item.key;
          const visibleSubItems = item.subItems || [];
          const hasSub = visibleSubItems.length > 0;

          return (
            <View key={item.key}>
              <AnimatedSidebarItem
                item={item}
                isActive={isActive}
                isExpanded={isExpanded}
                hasSub={hasSub}
                theme={theme}
                styles={styles}
                onPress={() => {
                  if (hasSub) {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    setExpandedModule(isExpanded ? null : item.key);
                  } else {
                    setActiveNav(item.key);
                    setActiveSubCode(null);
                    if (!isDesktop) setSidebarOpen(false);
                  }
                }}
              />
              {hasSub && isExpanded && visibleSubItems.length > 0 ? (
                <View
                  style={[
                    styles.subMenuList,
                    {
                      position: "relative",
                      paddingLeft: 0,
                      paddingRight: 8,
                      paddingVertical: 8,
                      marginTop: 4,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: "rgba(255,255,255,0.22)",
                      backgroundColor: "rgba(0,0,0,0.12)",
                    },
                  ]}
                >
                  <View
                    pointerEvents="none"
                    style={{
                      position: "absolute",
                      left: 14,
                      top: 14,
                      bottom: 14,
                      width: 1.5,
                      backgroundColor: "rgba(255,255,255,0.45)",
                    }}
                  />
                  {visibleSubItems.map((sub, subIdx) => (
                    <AnimatedSubMenuItem
                      key={sub.formCode}
                      sub={sub}
                      index={subIdx}
                      isActive={activeSubCode === sub.formCode}
                      theme={theme}
                      styles={styles}
                      onPress={() => {
                        setActiveSubCode(sub.formCode);
                        if (sub.formCode === "liParamMaster") {
                          setActiveNav("param_master");
                        } else if (sub.formCode === "liCompany") {
                          setActiveNav("company");
                        } else if (sub.formCode === "liLocation") {
                          setActiveNav("location");
                        } else if (sub.formCode === "liTerminal") {
                          setActiveNav("terminal");
                        }
                        setSidebarOpen(false);
                      }}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.sidebarFooter}>
        <Svg
          viewBox="0 0 248 64"
          style={styles.sidebarFooterWaveSvg}
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id="footerWaveGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={theme.softPink} stopOpacity="0.45" />
              <Stop offset="100%" stopColor={theme.rosePink} stopOpacity="0.18" />
            </LinearGradient>
          </Defs>
          <Path
            d="M 90 64 Q 165 55 248 20 L 248 64 Z"
            fill="url(#footerWaveGrad)"
          />
          <Path
            d="M 110 64 Q 180 54 248 26"
            fill="none"
            stroke={theme.blushPink}
            strokeOpacity="0.7"
            strokeWidth="1.5"
          />
        </Svg>
        <View style={styles.sidebarFooterRow}>
          <View style={styles.footerLogoBox}>
            <Image
              source={require("../../assets/unipro_footer_logo.png")}
              style={styles.footerLogo}
              resizeMode="contain"
            />
          </View>
          <View style={styles.footerVerticalDivider} />
          <View style={{ flex: 1 }}>
            <Text style={styles.sidebarFooterCopy} numberOfLines={1}>
              © UNIPRO SOFTWARES SG PTE LTD
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderGrowthPill = (pct: number) => {
    const isUp = pct >= 0;
    return (
      <Text style={[styles.kpiGrowth, { color: isUp ? theme.success : theme.danger }]}>
        {isUp ? "↑" : "↓"} {Math.abs(pct).toFixed(2)}%
      </Text>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      <View style={styles.shell}>
        {/* Desktop Persistent Sidebar */}
        {isDesktop && sidebarOpen ? (
          <View style={styles.sidebarDesktop}>{renderSidebarContent()}</View>
        ) : null}

        {/* Mobile / Tablet Slide-over Sidebar */}
        {!isDesktop && sidebarOpen ? (
          <Modal visible transparent animationType="fade" onRequestClose={() => setSidebarOpen(false)}>
            <View style={styles.drawerBackdrop}>
              <View style={styles.sidebarMobile}>{renderSidebarContent()}</View>
              <TouchableOpacity
                style={{ flex: 1 }}
                activeOpacity={1}
                onPress={() => setSidebarOpen(false)}
              />
            </View>
          </Modal>
        ) : null}

        {/* Main Workspace */}
        <View style={styles.mainColumn}>
          {/* Top Navigation Header */}
          <View style={styles.topHeader}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
              <AnimatedHamburgerButton
                isOpen={!isDesktop && sidebarOpen}
                styles={styles}
                theme={theme}
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setSidebarOpen((p) => !p);
                }}
              />

              {activeNav !== "param_master" ? (
                <View style={styles.titleBlock}>
                  <View style={styles.titleIconBox}>
                    <MaterialCommunityIcons
                      name={
                        activeNav === "company"
                          ? "office-building-outline"
                          : activeNav === "location"
                            ? "map-marker-outline"
                            : activeNav === "terminal"
                              ? "monitor"
                              : "chart-bar"
                      }
                      size={22}
                      color={theme.burgundy}
                    />
                  </View>
                  <View>
                    <Text style={styles.pageTitle}>
                      {activeNav === "company"
                        ? "Company"
                        : activeNav === "location"
                          ? "Location"
                          : activeNav === "terminal"
                            ? "Terminal"
                            : filterMode === "location"
                              ? `Dashboard — ${appliedLocationLabel}`
                              : "Dashboard"}
                    </Text>
                    {activeNav !== "company" && activeNav !== "location" && activeNav !== "terminal" ? (
                      <Text style={styles.pageSubtitle}>
                        {companyName ? `${companyName} • ` : ""}
                        {filterMode === "location"
                          ? `Location: ${appliedLocationLabel}`
                          : `Month: ${appliedMonthLabel.slice(0, 3)} ${appliedFilters.year}`}
                      </Text>
                    ) : null}
                  </View>
                  {activeNav === "company" || activeNav === "location" || activeNav === "terminal" ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginLeft: 12 }}>
                      <TouchableOpacity
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 8,
                          backgroundColor: (activeNav === "company" ? companyTab : activeNav === "location" ? locationTab : terminalTab) === "list" ? theme.burgundy : theme.blushBg,
                          borderWidth: 1,
                          borderColor: (activeNav === "company" ? companyTab : activeNav === "location" ? locationTab : terminalTab) === "list" ? theme.burgundy : theme.border,
                        }}
                        onPress={() => (activeNav === "company" ? setCompanyTab("list") : activeNav === "location" ? setLocationTab("list") : setTerminalTab("list"))}
                      >
                        <Text style={{ fontSize: 12, fontWeight: "700", color: (activeNav === "company" ? companyTab : activeNav === "location" ? locationTab : terminalTab) === "list" ? "#ffffff" : theme.burgundyDark }}>
                          List View
                        </Text>
                      </TouchableOpacity>
                      {activeNav === "terminal" ? (
                        <TouchableOpacity
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 8,
                            backgroundColor: terminalTab === "form" ? theme.burgundy : theme.blushBg,
                            borderWidth: 1,
                            borderColor: terminalTab === "form" ? theme.burgundy : theme.border,
                          }}
                          onPress={() => setTerminalTab("form")}
                        >
                          <Text style={{ fontSize: 12, fontWeight: "700", color: terminalTab === "form" ? "#ffffff" : theme.burgundyDark }}>
                            Add / Modify
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>

            <View style={styles.topActions}>
              {canAccessParamMaster ? (
                <AnimatedHeaderPill
                  icon="tune-variant"
                  label="Param Master"
                  active={activeNav === "param_master"}
                  theme={theme}
                  styles={styles}
                  accessibilityLabel="Param Master Quick Access"
                  onPress={() => {
                    setActiveNav("param_master");
                    setShowUserMenu(false);
                  }}
                />
              ) : null}

              <AnimatedHeaderPill
                icon="cog-outline"
                label="Config"
                theme={theme}
                styles={styles}
                accessibilityLabel="Backoffice Config"
                onPress={() => {
                  setShowConfigModal(true);
                  setShowUserMenu(false);
                }}
              />

              <AnimatedHeaderPill
                icon="palette-outline"
                label="Theme & Font"
                theme={theme}
                styles={styles}
                accessibilityLabel="Theme and Font"
                onPress={() => {
                  setShowThemeModal(true);
                  setShowUserMenu(false);
                }}
              />

              <AnimatedHeaderIconBtn
                icon="bell-outline"
                color={theme.textDark}
                mode="swing"
                badge={Boolean(errorMsg)}
                onPress={handleRefreshClick}
                styles={styles}
                theme={theme}
                accessibilityLabel="Refresh notifications"
              />

              <AnimatedHeaderIconBtn
                icon="home"
                color={theme.burgundyDark}
                mode="bounce"
                onPress={() => {
                  setActiveNav("home");
                  setSearchQuery("");
                }}
                styles={styles}
                theme={theme}
                accessibilityLabel="Dashboard"
              />

              <AnimatedProfilePill
                label={session.userName || session.userCode}
                isOpen={showUserMenu}
                styles={styles}
                theme={theme}
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setShowUserMenu((p) => !p);
                }}
              />
            </View>
          </View>

          {/* User Dropdown Menu */}
          {showUserMenu ? (
            <View style={[styles.userDropdown, { padding: 14, borderRadius: 16 }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: theme.border, marginBottom: 12 }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 999,
                    backgroundColor: theme.burgundy,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 3,
                    borderColor: theme.blushBg,
                  }}
                >
                  <MaterialCommunityIcons name="account" size={24} color="#ffffff" />
                </View>
                <View style={{ flex: 1, alignItems: "flex-start", gap: 4 }}>
                  <Text style={[styles.userDropName, { fontSize: 16 }]} numberOfLines={1}>
                    {session.userName || session.userCode}
                  </Text>
                  <View style={{ backgroundColor: theme.blushBg, paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999 }}>
                    <Text style={{ fontSize: 11, fontWeight: "700", color: theme.burgundy }} numberOfLines={1}>
                      {session.userGroupName || session.userGroupCode || "Administrator"}
                    </Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity
                style={[styles.logoutDropBtn, { backgroundColor: theme.burgundy, borderRadius: 10, paddingVertical: 10 }]}
                onPress={() => {
                  setShowUserMenu(false);
                  setShowLogoutConfirm(true);
                }}
              >
                <MaterialCommunityIcons name="logout" size={16} color="#ffffff" />
                <Text style={styles.logoutDropText}>Logout</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Main Content: Param Master or Dashboard */}
          {activeNav === "param_master" ? (
            <ParamMasterScreen
              token={session.token}
              onBackHome={() => setActiveNav("home")}
            />
          ) : activeNav === "company" ? (
            <CompanyMasterScreen
              token={session.token}
              activeTab={companyTab}
              onTabChange={setCompanyTab}
              theme={theme}
              fontFamily={fontFamily}
              onBackHome={() => setActiveNav("home")}
            />
          ) : activeNav === "location" ? (
            <LocationMasterScreen
              token={session.token}
              activeTab={locationTab}
              onTabChange={setLocationTab}
              theme={theme}
              fontFamily={fontFamily}
            />
          ) : activeNav === "terminal" ? (
            <TerminalMasterScreen
              token={session.token}
              activeTab={terminalTab}
              onTabChange={setTerminalTab}
              theme={theme}
              fontFamily={fontFamily}
            />
          ) : (
            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Filters Row */}
              <View style={[styles.titleFilterRow, { justifyContent: "flex-end" }]}>
                <View style={styles.filtersRow}>
                  <TouchableOpacity
                    style={styles.filterPill}
                    onPress={() => {
                      setPendingMode("date");
                      setShowDateModal(true);
                    }}
                  >
                    <MaterialCommunityIcons
                      name="calendar-month-outline"
                      size={16}
                      color={theme.burgundy}
                    />
                    <Text style={styles.filterPillText}>
                      {selectedMonthLabel} {selectedYear}
                    </Text>
                    <MaterialCommunityIcons name="chevron-down" size={16} color={theme.textMuted} />
                  </TouchableOpacity>

                  {locations.length > 0 || allowAllLocations ? (
                    <TouchableOpacity
                      style={styles.filterPill}
                      onPress={() => setShowLocationModal(true)}
                      accessibilityLabel="Select location"
                    >
                      <MaterialCommunityIcons
                        name="store-outline"
                        size={16}
                        color={theme.burgundy}
                      />
                      <Text style={styles.filterPillText} numberOfLines={1}>
                        {selectedLocationLabel}
                      </Text>
                      <MaterialCommunityIcons name="chevron-down" size={16} color={theme.textMuted} />
                    </TouchableOpacity>
                  ) : null}

                  <TouchableOpacity
                    style={styles.fetchBtn}
                    onPress={handleFetchClick}
                    disabled={refreshing || loading}
                    accessibilityLabel="Fetch dashboard data"
                  >
                    {refreshing ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <MaterialCommunityIcons name="database-search-outline" size={16} color="#ffffff" />
                        <Text style={styles.fetchBtnText}>Fetch</Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.refreshBtn}
                    onPress={handleRefreshClick}
                    disabled={refreshing || loading}
                    accessibilityLabel="Clear dashboard data"
                  >
                    <MaterialCommunityIcons name="refresh" size={18} color="#ffffff" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Error Banner */}
              {errorMsg ? (
                <View style={styles.errorBanner}>
                  <MaterialCommunityIcons name="alert-circle" size={18} color="#991b1b" />
                  <Text style={styles.errorBannerText}>{errorMsg}</Text>
                  <TouchableOpacity style={styles.retryBtn} onPress={handleFetchClick}>
                    <Text style={styles.retryBtnText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {/* Loading State (Animated Shimmer Skeleton) */}
              {loading || refreshing ? (
                <DashboardSkeletonLoader
                  label={
                    refreshing
                      ? "Fetching live SQL Server metrics..."
                      : "Loading live SQL Server metrics..."
                  }
                />
              ) : null}

              {/* ROW 1: KPI Summary Cards (gated by liSalesReport / liPurchaseReports) */}
              <AnimatedEntrance>
                <View style={[styles.kpiGrid, isDesktop ? styles.kpiGrid4 : isTablet ? styles.kpiGrid2 : styles.kpiGrid1]}>
                  {canViewSales ? (
                    <>
                      {/* Card 1: Current Sales (Primary Highlighted Burgundy Card) */}
                      <HoverKpiCard style={[styles.kpiCard, styles.kpiCardPrimary]} lightIcon theme={theme}>
                        <View style={styles.kpiIconPrimary}>
                          <MaterialCommunityIcons name="database-outline" size={22} color="#ffffff" />
                        </View>
                        <View style={{ flex: 1, zIndex: 1 }}>
                          <Text style={styles.kpiLabelLight}>Current Sales</Text>
                          <Text
                            style={styles.kpiValueLight}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.72}
                          >
                            {formatMoney(summary.todaySales, currency, salesDecimals)}
                          </Text>
                        </View>
                        <MaterialCommunityIcons
                          name="chart-areaspline"
                          size={30}
                          color="rgba(255, 255, 255, 0.18)"
                          style={{ position: "absolute", right: 12, bottom: 10 }}
                        />
                      </HoverKpiCard>

                      {/* Card 2: Week Sales */}
                      <HoverKpiCard style={styles.kpiCard} theme={theme}>
                        <View style={[styles.kpiIconBox, { backgroundColor: theme.blushBg }]}>
                          <MaterialCommunityIcons name="cart-outline" size={22} color={theme.burgundy} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.kpiLabel}>Week Sales</Text>
                          <View style={styles.kpiValueRow}>
                            <Text style={styles.kpiValue} numberOfLines={1}>
                              {formatMoney(summary.currentWeekSales, currency, salesDecimals)}
                            </Text>
                            {renderGrowthPill(summary.weekSalesGrowthPct)}
                          </View>
                        </View>
                      </HoverKpiCard>

                      {/* Card 3: Month Sales */}
                      <HoverKpiCard style={[styles.kpiCard, styles.kpiCardPrimary]} lightIcon theme={theme}>
                        <View style={styles.kpiIconPrimary}>
                          <MaterialCommunityIcons name="chart-bar" size={22} color="#ffffff" />
                        </View>
                        <View style={{ flex: 1, zIndex: 1 }}>
                          <Text style={styles.kpiLabelLight}>Month Sales ({scopeShortLabel})</Text>
                          <View style={styles.kpiValueRow}>
                            <Text
                              style={styles.kpiValueLight}
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              minimumFontScale={0.72}
                            >
                              {formatMoney(summary.monthSales, currency, salesDecimals)}
                            </Text>
                            <View style={{ backgroundColor: "rgba(255,255,255,0.92)", paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6 }}>
                              {renderGrowthPill(summary.monthSalesGrowthPct)}
                            </View>
                          </View>
                        </View>
                        <MaterialCommunityIcons
                          name="chart-areaspline"
                          size={30}
                          color="rgba(255, 255, 255, 0.18)"
                          style={{ position: "absolute", right: 12, bottom: 10 }}
                        />
                      </HoverKpiCard>
                    </>
                  ) : null}

                  {canViewPurchase ? (
                    <>
                      {/* Card 4: Week Purchases */}
                      <HoverKpiCard style={styles.kpiCard} theme={theme}>
                        <View style={[styles.kpiIconBox, { backgroundColor: theme.blushBg }]}>
                          <MaterialCommunityIcons
                            name="truck-delivery-outline"
                            size={22}
                            color={theme.burgundy}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.kpiLabel}>Week Purchases</Text>
                          <Text style={styles.kpiValue} numberOfLines={1}>
                            {formatMoney(summary.currentWeekPurchase, currency, purchaseDecimals)}
                          </Text>
                        </View>
                      </HoverKpiCard>

                      {/* Card 5: Month Purchases */}
                      <HoverKpiCard style={styles.kpiCard} theme={theme}>
                        <View style={[styles.kpiIconBox, { backgroundColor: theme.burgundy }]}>
                          <MaterialCommunityIcons
                            name="calendar-check-outline"
                            size={22}
                            color="#ffffff"
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.kpiLabel}>Month Purchases ({scopeShortLabel})</Text>
                          <Text style={styles.kpiValue} numberOfLines={1}>
                            {formatMoney(summary.monthPurchase, currency, purchaseDecimals)}
                          </Text>
                        </View>
                      </HoverKpiCard>

                      {/* Card 6: Today Purchases */}
                      <HoverKpiCard style={styles.kpiCard} theme={theme}>
                        <View style={[styles.kpiIconBox, { backgroundColor: theme.blushBg }]}>
                          <MaterialCommunityIcons
                            name="file-document-outline"
                            size={22}
                            color={theme.burgundy}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.kpiLabel}>Today Purchases</Text>
                          <Text style={styles.kpiValue} numberOfLines={1}>
                            {formatMoney(summary.todayPurchase, currency, purchaseDecimals)}
                          </Text>
                        </View>
                      </HoverKpiCard>
                    </>
                  ) : null}

                  {canViewSales && canViewPurchase ? (
                    <HoverKpiCard style={[styles.kpiCard, { backgroundColor: "#ecfdf5", borderColor: "#bbf7d0" }]} theme={theme}>
                      <View style={[styles.kpiIconBox, { backgroundColor: "#dcfce7" }]}>
                        <MaterialCommunityIcons name="cash-multiple" size={22} color="#15803d" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.kpiLabel, { color: "#166534" }]}>
                          Difference (Sales - Purchase)
                        </Text>
                        <Text style={[styles.kpiValue, { color: "#15803d" }]} numberOfLines={1}>
                          {formatMoney(summary.monthSales - summary.monthPurchase, currency, salesDecimals)}
                        </Text>
                      </View>
                    </HoverKpiCard>
                  ) : null}

                  {canViewSales ? (() => {
                    const monthly = dashboard?.monthlySalesPurchases || [];
                    const topMonth = monthly.reduce(
                      (best, cur) => (cur.totalSales > best.totalSales ? cur : best),
                      { monthNumber: 0, monthName: "—", totalSales: 0, totalPurchase: 0 }
                    );
                    return (
                      <HoverKpiCard style={[styles.kpiCard, { backgroundColor: "#fffbeb", borderColor: "#fde68a" }]} theme={theme}>
                        <View style={[styles.kpiIconBox, { backgroundColor: "#fef3c7" }]}>
                          <MaterialCommunityIcons name="trophy-outline" size={22} color="#d97706" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.kpiLabel, { color: "#92400e" }]}>
                            Highest Sales Month
                          </Text>
                          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6, flexWrap: "wrap" }}>
                            <Text style={[styles.kpiValue, { color: "#6b102f", fontSize: 17 }]} numberOfLines={1}>
                              {topMonth.totalSales > 0 ? topMonth.monthName : "—"}
                            </Text>
                            {topMonth.totalSales > 0 ? (
                              <Text style={{ fontSize: 11, fontWeight: "700", color: "#334155" }} numberOfLines={1}>
                                {formatMoney(topMonth.totalSales, currency, salesDecimals)}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                      </HoverKpiCard>
                    );
                  })() : null}
                </View>
              </AnimatedEntrance>

              {/* ROW 2: Monthly Sales vs Purchase + Paymode Wise Sales + Live Sales Location Wise */}
              <View style={[styles.rowGrid, !isDesktop && styles.rowGridStack]}>
                {canViewSales || canViewPurchase ? (
                  <View style={[styles.panelCard, isDesktop && { flex: 1 }]}>
                    <View style={styles.panelHeader}>
                      <MaterialCommunityIcons name="chart-bar" size={16} color="#ffffff" />
                      <Text style={styles.panelHeaderText}>
                        Monthly Sales & Purchase Analysis ({scopeYearLabel})
                      </Text>
                    </View>
                    <MonthlyGroupedBarChart
                      data={dashboard?.monthlySalesPurchases || []}
                      currency={currency}
                      theme={theme}
                    />
                  </View>
                ) : null}

                {canViewSales ? (
                  <>
                    <View style={[styles.panelCard, isDesktop && { flex: 1 }]}>
                      <View style={styles.panelHeader}>
                        <MaterialCommunityIcons name="layers-outline" size={16} color="#ffffff" />
                        <Text style={styles.panelHeaderText}>Paymode Wise Sales ({scopeMonthYearLabel})</Text>
                      </View>
                      <PaymodeDonutChart
                        data={dashboard?.paymentSummary || []}
                        currency={currency}
                        theme={theme}
                      />
                    </View>

                    <View style={[styles.panelCard, isDesktop && { flex: 1 }]}>
                      <View style={styles.panelHeader}>
                        <MaterialCommunityIcons name="map-marker-outline" size={16} color="#ffffff" />
                        <Text style={styles.panelHeaderText}>Live Sales Location Wise</Text>
                      </View>
                      <LocationHorizontalBars
                        data={dashboard?.locationWiseSales || []}
                        currency={currency}
                        theme={theme}
                      />
                    </View>
                  </>
                ) : null}
              </View>

              {/* ROW 3: Monthly Sales Trend + 2x2 Mini Stats + Payment Summary */}
              {canViewSales ? (
                <View style={[styles.rowGrid, !isDesktop && styles.rowGridStack]}>
                  <View style={[styles.panelCard, isDesktop && { flex: 1.15 }]}>
                    <View style={styles.panelHeader}>
                      <MaterialCommunityIcons name="chart-line" size={16} color="#ffffff" />
                      <Text style={styles.panelHeaderText}>
                        Monthly Sales Trend ({scopeYearLabel})
                      </Text>
                    </View>
                    <MonthlySalesAreaChart
                      data={dashboard?.monthlySalesPurchases || []}
                      currency={currency}
                      theme={theme}
                    />
                  </View>

                  <View style={[styles.panelCard, isDesktop && { flex: 1.15 }]}>
                    <View style={styles.panelHeader}>
                      <MaterialCommunityIcons name="wallet-outline" size={16} color="#ffffff" />
                      <Text style={styles.panelHeaderText}>
                        Payment Summary ({scopeMonthYearLabel})
                      </Text>
                    </View>
                    {(dashboard?.paymentSummary || []).length === 0 ? (
                      <View style={styles.emptyTableBox}>
                        <Text style={styles.emptyTableText}>
                          No payment records found for {selectedMonthLabel} {selectedYear}.
                        </Text>
                      </View>
                    ) : (
                      <View style={{ flex: 1, justifyContent: "space-between", gap: 10 }}>
                        <View style={styles.paymentGrid}>
                          {(dashboard?.paymentSummary || []).map((pm, idx) => {
                            const style = PAYMENT_CARD_ACCENTS[idx % PAYMENT_CARD_ACCENTS.length];
                            const pctNum = Math.min(100, Math.max(4, Number(pm.percentage) || 0));
                            const isPayHovered = hoveredPayIdx === idx;
                            return (
                              <TouchableOpacity
                                key={pm.payMode + idx}
                                activeOpacity={0.85}
                                onPress={() => setHoveredPayIdx(isPayHovered ? null : idx)}
                                style={[
                                  styles.paymentTile,
                                  {
                                    backgroundColor: style.bg,
                                    borderWidth: 1,
                                    borderColor: isPayHovered ? style.iconColor : style.iconBg,
                                  },
                                  isPayHovered && {
                                    transform: [{ translateY: -3 }],
                                    shadowColor: style.iconColor,
                                    shadowOpacity: 0.18,
                                    shadowRadius: 8,
                                  },
                                ]}
                                {...(Platform.OS === "web"
                                  ? {
                                    onMouseEnter: () => setHoveredPayIdx(idx),
                                    onMouseLeave: () => setHoveredPayIdx(null),
                                  }
                                  : {})}
                              >
                                <View
                                  style={[
                                    styles.paymentIconCircle,
                                    { backgroundColor: style.iconBg },
                                    isPayHovered && { transform: [{ scale: 1.12 }] },
                                  ]}
                                >
                                  <MaterialCommunityIcons
                                    name={style.icon}
                                    size={18}
                                    color={style.iconColor}
                                  />
                                </View>
                                <View style={{ backgroundColor: style.iconColor, paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999 }}>
                                  <Text style={{ fontSize: 10, fontWeight: "800", color: "#ffffff" }} numberOfLines={1}>
                                    {pm.payMode}
                                  </Text>
                                </View>
                                <Text style={styles.paymentAmount} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                                  {formatMoney(pm.totalSales, currency, salesDecimals)}
                                </Text>
                                <View style={{ width: "100%", flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#ffffff", borderRadius: 999, padding: 3, borderWidth: 1, borderColor: style.iconBg }}>
                                  <View style={{ flex: 1, height: 8, backgroundColor: style.bg, borderRadius: 999, overflow: "hidden" }}>
                                    <View style={{ width: `${pctNum}%`, height: "100%", backgroundColor: style.iconColor, borderRadius: 999 }} />
                                  </View>
                                  <Text style={[styles.paymentPct, { fontSize: 10, fontWeight: "800", color: style.iconColor }]}>{pm.percentage}%</Text>
                                </View>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                            backgroundColor: theme.blushBg,
                            borderRadius: 12,
                            paddingHorizontal: 14,
                            paddingVertical: 10,
                            borderWidth: 1,
                            borderColor: theme.border,
                          }}
                        >
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                            <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: theme.burgundy, alignItems: "center", justifyContent: "center" }}>
                              <MaterialCommunityIcons name="database-outline" size={17} color="#ffffff" />
                            </View>
                            <Text style={{ fontSize: 13, fontWeight: "700", color: theme.textDark }}>Total Sales</Text>
                          </View>
                          <Text style={{ fontSize: 17, fontWeight: "800", color: theme.burgundyDark }}>
                            {formatMoney(
                              (dashboard?.paymentSummary || []).reduce((s, p) => s + p.totalSales, 0),
                              currency,
                              salesDecimals
                            )}
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                </View>
              ) : null}

              {/* ROW 4: Top 10 Sales Items + Top 10 Purchase Items */}
              <View style={[styles.rowGrid, !isDesktop && styles.rowGridStack]}>
                {canViewSales ? (
                  <View style={[styles.panelCard, isDesktop && { flex: 1 }]}>
                    <View style={styles.panelHeader}>
                      <MaterialCommunityIcons name="medal-outline" size={16} color="#ffffff" />
                      <Text style={styles.panelHeaderText}>
                        Top 10 Sales Items ({scopeMonthYearLabel})
                      </Text>
                    </View>
                    {filteredTopSales.length === 0 ? (
                      <View style={styles.emptyTableBox}>
                        <Text style={styles.emptyTableText}>
                          No sales items found for {selectedMonthLabel} {selectedYear}.
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.tableWrap}>
                        <View style={styles.tableHeadRow}>
                          <Text style={[styles.th, { width: 28 }]}>#</Text>
                          <Text style={[styles.th, { width: 72 }]}>Item Code</Text>
                          <Text style={[styles.th, { flex: 1 }]}>Description</Text>
                          <Text style={[styles.th, { width: 52, textAlign: "right" }]}>Qty</Text>
                          <Text style={[styles.th, { width: 104, textAlign: "right" }]}>Amount</Text>
                        </View>
                        {filteredTopSales.map((item, idx) => (
                          <AnimatedTopItemRow
                            key={item.itemCode + item.rank}
                            index={idx}
                            rank={item.rank}
                            itemCode={item.itemCode}
                            itemName={item.itemName}
                            qty={item.qty}
                            amountFormatted={formatMoney(item.amount, currency, salesDecimals)}
                            amountWidth={104}
                            isAlt={idx % 2 === 1}
                            isSelected={selectedSalesRank === item.rank}
                            onPress={() => setSelectedSalesRank(selectedSalesRank === item.rank ? null : item.rank)}
                            theme={theme}
                            styles={styles}
                          />
                        ))}
                      </View>
                    )}
                  </View>
                ) : null}

                {canViewPurchase ? (
                  <View style={[styles.panelCard, isDesktop && { flex: 1 }]}>
                    <View style={styles.panelHeader}>
                      <MaterialCommunityIcons name="cube-outline" size={16} color="#ffffff" />
                      <Text style={styles.panelHeaderText}>
                        Top 10 Purchase Items ({scopeMonthYearLabel})
                      </Text>
                    </View>
                    {filteredTopPurchases.length === 0 ? (
                      <View style={styles.emptyTableBox}>
                        <Text style={styles.emptyTableText}>
                          No posted purchase items found for {selectedMonthLabel} {selectedYear}.
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.tableWrap}>
                        <View style={styles.tableHeadRow}>
                          <Text style={[styles.th, { width: 28 }]}>#</Text>
                          <Text style={[styles.th, { width: 72 }]}>Item Code</Text>
                          <Text style={[styles.th, { flex: 1 }]}>Description</Text>
                          <Text style={[styles.th, { width: 52, textAlign: "right" }]}>Qty</Text>
                          <Text style={[styles.th, { width: 104, textAlign: "right" }]}>Amount</Text>
                        </View>
                        {filteredTopPurchases.map((item, idx) => (
                          <AnimatedTopItemRow
                            key={item.itemCode + item.rank}
                            index={idx}
                            rank={item.rank}
                            itemCode={item.itemCode}
                            itemName={item.itemName}
                            qty={item.qty}
                            amountFormatted={formatMoney(item.amount, currency, purchaseDecimals)}
                            amountWidth={112}
                            isAlt={idx % 2 === 1}
                            isSelected={selectedPurchaseRank === item.rank}
                            onPress={() => setSelectedPurchaseRank(selectedPurchaseRank === item.rank ? null : item.rank)}
                            theme={theme}
                            styles={styles}
                          />
                        ))}
                      </View>
                    )}
                  </View>
                ) : null}
              </View>
            </ScrollView>
          )}
        </View>
      </View>

      {/* Month & Year Picker Modal (matches C# ddlMonth + ddlYear) */}
      <Modal
        visible={showDateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDateModal(false)}
      >
        <View
          style={[
            styles.modalBackdrop,
            Platform.OS === "web" ? ({ backdropFilter: "blur(6px)" } as any) : null,
          ]}
        >
          <View style={[styles.modalCard, { maxWidth: 340, padding: 16 }]}>
            <Text style={[styles.calMonthYearText, { marginBottom: 12 }]}>
              Select Month & Year ({selectedMonthLabel}, {selectedYear})
            </Text>

            <View style={{ marginBottom: 10 }}>
              <Text style={styles.modalSectionLabel}>Year</Text>
              <ScrollView
                style={{ maxHeight: 120 }}
                nestedScrollEnabled
                showsVerticalScrollIndicator
              >
                <View style={styles.chipWrap}>
                  {availableYears.map((yr) => (
                    <TouchableOpacity
                      key={yr}
                      style={[styles.chipBtn, selectedYear === yr && styles.chipBtnActive]}
                      onPress={() => setSelectedYear(yr)}
                    >
                      <Text style={[styles.chipText, selectedYear === yr && styles.chipTextActive]}>
                        {yr}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              <Text style={[styles.modalSectionLabel, { marginTop: 12 }]}>Month</Text>
              <View style={styles.chipWrap}>
                {MONTHS.map((m) => (
                  <TouchableOpacity
                    key={m.value}
                    style={[styles.chipBtn, selectedMonth === m.value && styles.chipBtnActive]}
                    onPress={() => {
                      const maxD = new Date(selectedYear, m.value, 0).getDate();
                      if (selectedDay > maxD) setSelectedDay(maxD);
                      setSelectedMonth(m.value);
                      setShowDateModal(false);
                    }}
                  >
                    <Text
                      style={[styles.chipText, selectedMonth === m.value && styles.chipTextActive]}
                    >
                      {m.label.slice(0, 3)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Footer: Clear (left) & Current Month (right) */}
            <View style={styles.calFooterRow}>
              <TouchableOpacity
                onPress={() => {
                  const t = new Date();
                  setSelectedYear(t.getFullYear());
                  setSelectedMonth(t.getMonth() + 1);
                  setSelectedDay(t.getDate());
                  setShowDateModal(false);
                }}
              >
                <Text style={styles.calFooterAction}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  const t = new Date();
                  setSelectedYear(t.getFullYear());
                  setSelectedMonth(t.getMonth() + 1);
                  setSelectedDay(t.getDate());
                  setShowDateModal(false);
                }}
              >
                <Text style={styles.calFooterAction}>Current Month</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Location Picker Modal */}
      <Modal
        visible={showLocationModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLocationModal(false)}
      >
        <View
          style={[
            styles.modalBackdrop,
            Platform.OS === "web" ? ({ backdropFilter: "blur(6px)" } as any) : null,
          ]}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Select Location / Branch</Text>
            {allowAllLocations ? (
              <TouchableOpacity
                style={[
                  styles.locOptionBtn,
                  selectedLocation === "--All--" && styles.locOptionActive,
                ]}
                onPress={() => handleSelectLocation("--All--")}
              >
                <Text
                  style={[
                    styles.locOptionText,
                    selectedLocation === "--All--" && styles.locOptionTextActive,
                  ]}
                >
                  All Locations (--All--)
                </Text>
              </TouchableOpacity>
            ) : null}
            {locations.map((loc) => (
              <TouchableOpacity
                key={loc.locationCode}
                style={[
                  styles.locOptionBtn,
                  selectedLocation === loc.locationCode && styles.locOptionActive,
                ]}
                onPress={() => handleSelectLocation(loc.locationCode)}
              >
                <Text
                  style={[
                    styles.locOptionText,
                    selectedLocation === loc.locationCode && styles.locOptionTextActive,
                  ]}
                >
                  {loc.locationName} ({loc.locationCode})
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setShowLocationModal(false)}
            >
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Live Sales Location Wise Modal */}
      <Modal
        visible={showLiveLocationModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLiveLocationModal(false)}
      >
        <View
          style={[
            styles.modalBackdrop,
            Platform.OS === "web" ? ({ backdropFilter: "blur(6px)" } as any) : null,
          ]}
        >
          <View style={[styles.modalCard, { maxWidth: 460, width: "92%" }]}>
            <Text style={styles.modalTitle}>Live Sales Location Wise</Text>
            <LocationHorizontalBars
              data={dashboard?.locationWiseSales || []}
              currency={currency}
              theme={theme}
            />
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setShowLiveLocationModal(false)}
            >
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <AppConfigModal
        visible={showConfigModal}
        onClose={() => setShowConfigModal(false)}
        companyName={companyName}
        token={session.token}
      />
      <ThemeTypographyModal
        visible={showThemeModal}
        onClose={() => setShowThemeModal(false)}
        previewCompany={companyName || config.company.companyName || ""}
      />
      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!loggingOut) setShowLogoutConfirm(false);
        }}
      >
        <View
          style={[
            styles.modalBackdrop,
            Platform.OS === "web" ? ({ backdropFilter: "blur(6px)" } as any) : null,
          ]}
        >
          <View style={[styles.modalCard, { maxWidth: 400, width: "92%", alignItems: "center", padding: 24, borderRadius: 20 }]}>
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 999,
                backgroundColor: theme.blushBg,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 14,
              }}
            >
              <MaterialCommunityIcons name="logout" size={26} color={theme.burgundy} />
            </View>
            <Text style={[styles.modalTitle, { fontSize: 20, textAlign: "center", marginBottom: 4 }]}>
              Logout?
            </Text>
            <Text style={{ fontSize: 13, color: theme.textMuted, textAlign: "center", marginBottom: 18 }}>
              Are you sure you want to logout?
            </Text>

            <View style={{ flexDirection: "row", gap: 12, width: "100%" }}>
              <TouchableOpacity
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  backgroundColor: "#ffffff",
                  alignItems: "center",
                }}
                disabled={loggingOut}
                onPress={() => setShowLogoutConfirm(false)}
                activeOpacity={0.8}
              >
                <Text style={{ fontSize: 13, fontWeight: "700", color: theme.textDark }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  {
                    flex: 1,
                    flexDirection: "row",
                    justifyContent: "center",
                    gap: 6,
                    paddingVertical: 10,
                    borderRadius: 10,
                    backgroundColor: theme.burgundy,
                    alignItems: "center",
                    shadowColor: theme.burgundyDark,
                    shadowOpacity: 0.25,
                    shadowRadius: 6,
                    elevation: 3,
                  },
                  Platform.OS === "web"
                    ? ({ backgroundImage: `linear-gradient(135deg, ${theme.burgundy} 0%, ${theme.burgundyDark} 100%)` } as any)
                    : null,
                  loggingOut && { opacity: 0.7 },
                ]}
                disabled={loggingOut}
                onPress={() => {
                  if (loggingOut) return;
                  setLoggingOut(true);
                  setShowLogoutConfirm(false);
                  onLogout();
                }}
                activeOpacity={0.85}
              >
                {loggingOut ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <MaterialCommunityIcons name="logout" size={16} color="#ffffff" />
                )}
                <Text style={{ fontSize: 13, fontWeight: "800", color: "#ffffff" }}>
                  {loggingOut ? "Logging out..." : "Logout"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (theme: ThemePalette, fontFamily?: string) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.pageBg,
    },
    shell: {
      flex: 1,
      flexDirection: "row",
    },
    sidebarDesktop: {
      width: 248,
      backgroundColor: theme.burgundyDark,
      backgroundImage: Platform.select({
        web: `linear-gradient(180deg, ${theme.burgundyDark} 0%, ${theme.burgundy} 70%, ${theme.burgundyLight} 100%)`,
        default: undefined,
      }),
    },
    drawerBackdrop: {
      flex: 1,
      flexDirection: "row",
      backgroundColor: "rgba(0,0,0,0.45)",
    },
    sidebarMobile: {
      width: 256,
      height: "100%",
      backgroundColor: theme.burgundyDark,
    },
    sidebarInner: {
      flex: 1,
      justifyContent: "space-between",
    },
    sidebarBrand: {
      paddingHorizontal: 12,
      paddingVertical: 15,
      backgroundColor: theme.burgundyDark,
      backgroundImage: Platform.select({
        web: `linear-gradient(90deg, ${theme.burgundyDark} 0%, ${theme.burgundyDark} 70%, ${theme.burgundy} 100%)`,
        default: undefined,
      }),
      borderBottomWidth: 1,
      borderBottomColor: "rgba(255, 255, 255, 0.22)",
      position: "relative",
      overflow: "hidden",
    },
    sidebarBrandRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      zIndex: 2,
    },
    brandCartImage: {
      width: 38,
      height: 38,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: theme.blushPink,
      backgroundColor: theme.burgundyLight,
      backgroundImage: Platform.select({
        web: `linear-gradient(135deg, ${theme.burgundyLight} 0%, ${theme.burgundyDark} 100%)`,
        default: undefined,
      }),
      justifyContent: "center",
      alignItems: "center",
    },
    brandVerticalDivider: {
      width: 1.5,
      height: 34,
      backgroundColor: "rgba(255, 255, 255, 0.8)",
    },
    brandTitle: {
      fontSize: 13.5,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "900",
      letterSpacing: 0.4,
      fontFamily: Platform.select({
        web: "'Montserrat', 'Segoe UI', sans-serif",
        default: undefined,
      }),
    },
    brandTitleWhite: {
      color: "#ffffff",
    },
    brandTitlePink: {
      color: theme.blushPink,
    },
    brandSubtitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 2,
    },
    brandSubtitleLine: {
      flex: 1,
      height: 1.2,
      backgroundColor: "rgba(253, 164, 175, 0.75)",
    },
    brandSubtitle: {
      color: "#ffffff",
      fontSize: 7.5,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
      letterSpacing: 0.9,
    },
    sidebarMenu: {
      flex: 1,
      paddingHorizontal: 10,
      paddingVertical: 12,
    },
    sidebarItem: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 10,
      marginBottom: 4,
    },
    sidebarItemActive: {
      backgroundColor: theme.blushBg,
    },
    sidebarItemLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    sidebarItemText: {
      color: "#f8fafc",
      fontSize: 13,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "600",
    },
    sidebarItemTextActive: {
      color: theme.burgundyDark,
      fontWeight: "700",
    },
    subMenuList: {
      paddingLeft: 26,
      paddingBottom: 6,
      gap: 4,
    },
    subMenuItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 4,
      paddingHorizontal: 8,
    },
    subMenuDot: {
      width: 5,
      height: 5,
      borderRadius: 3,
      backgroundColor: theme.blushPink,
    },
    subMenuText: {
      color: theme.blushBg,
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "500",
    },
    sidebarFooter: {
      margin: 8,
      paddingHorizontal: 10,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: "rgba(251, 113, 133, 0.7)",
      backgroundColor: theme.burgundyDark,
      backgroundImage: Platform.select({
        web: `linear-gradient(90deg, ${theme.burgundyDark} 0%, ${theme.burgundyDark} 70%, ${theme.burgundy} 100%)`,
        default: undefined,
      }),
      position: "relative",
      overflow: "hidden",
    },
    sidebarFooterWaveSvg: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      width: "100%",
      height: "100%",
    },
    sidebarFooterRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      zIndex: 2,
    },
    footerLogoBox: {
      width: 36,
      height: 36,
      borderRadius: 9,
      backgroundColor: "#ffffff",
      borderWidth: 1.5,
      borderColor: theme.softPink,
      padding: 3,
      justifyContent: "center",
      alignItems: "center",
    },
    footerLogo: {
      width: "100%",
      height: "100%",
    },
    footerVerticalDivider: {
      width: 1.5,
      height: 28,
      backgroundColor: "rgba(255, 255, 255, 0.8)",
    },
    sidebarFooterCopy: {
      color: "#ffffff",
      fontSize: 8.3,
      fontWeight: "800",
      letterSpacing: 0,
      ...(fontFamily ? { fontFamily } : {}),
    },
    mainColumn: {
      flex: 1,
      backgroundColor: theme.pageBg,
    },
    topHeader: {
      height: 54,
      backgroundColor: "#ffffff",
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
      paddingHorizontal: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    menuToggleBtn: {
      padding: 6,
      borderRadius: 8,
      backgroundColor: theme.blushBg,
    },
    topSearchWrap: {
      flex: 1,
      maxWidth: 320,
      height: 36,
      backgroundColor: "#f8fafc",
      borderRadius: 18,
      borderWidth: 1,
      borderColor: "#e2e8f0",
      paddingHorizontal: 12,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    topSearchInput: {
      flex: 1,
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      color: theme.textDark,
      ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
    },
    topActions: {
      marginLeft: "auto",
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    iconCircleBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: theme.blushBg,
      justifyContent: "center",
      alignItems: "center",
      position: "relative",
    },
    notifDot: {
      position: "absolute",
      top: 6,
      right: 7,
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: theme.rosePink,
    },
    userPillBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 18,
      backgroundColor: theme.blushBg,
      maxWidth: 170,
    },
    userAvatar: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: theme.burgundy,
      justifyContent: "center",
      alignItems: "center",
    },
    userPillText: {
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
      color: theme.textDark,
    },
    userDropdown: {
      position: "absolute",
      top: 56,
      right: 16,
      zIndex: 50,
      backgroundColor: "#ffffff",
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: theme.border,
      shadowColor: "#000",
      shadowOpacity: 0.14,
      shadowRadius: 12,
      elevation: 8,
      minWidth: 230,
    },
    userDropName: {
      fontSize: 13,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "800",
      color: theme.burgundyDark,
    },
    userDropMeta: {
      fontSize: 11,
      ...(fontFamily ? { fontFamily } : {}),
      color: theme.textMuted,
      marginTop: 3,
    },
    logoutDropBtn: {
      marginTop: 10,
      backgroundColor: theme.rosePink,
      borderRadius: 8,
      paddingVertical: 8,
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 6,
    },
    logoutDropText: {
      color: "#ffffff",
      fontWeight: "700",
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
    },
    scrollArea: {
      flex: 1,
    },
    scrollContent: {
      padding: 14,
      gap: 12,
    },
    titleFilterRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: 10,
    },
    titleBlock: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    titleIconBox: {
      width: 38,
      height: 38,
      borderRadius: 10,
      backgroundColor: theme.blushBg,
      justifyContent: "center",
      alignItems: "center",
    },
    pageTitle: {
      fontSize: 20,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "800",
      color: theme.burgundyDark,
    },
    pageSubtitle: {
      fontSize: 11,
      ...(fontFamily ? { fontFamily } : {}),
      color: theme.textMuted,
      fontWeight: "600",
    },
    filtersRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      flexWrap: "wrap",
    },
    filterPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "#ffffff",
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 7,
    },
    filterPillText: {
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "600",
      color: theme.textDark,
    },
    fetchBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      height: 34,
      paddingHorizontal: 14,
      borderRadius: 10,
      backgroundColor: theme.burgundy,
    },
    fetchBtnText: {
      color: "#ffffff",
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
    },
    refreshBtn: {
      width: 36,
      height: 34,
      borderRadius: 10,
      backgroundColor: theme.burgundy,
      justifyContent: "center",
      alignItems: "center",
    },
    errorBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: "#fef2f2",
      borderWidth: 1,
      borderColor: "#fecaca",
      borderRadius: 10,
      padding: 10,
    },
    errorBannerText: {
      flex: 1,
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      color: "#991b1b",
      fontWeight: "600",
    },
    retryBtn: {
      backgroundColor: theme.burgundy,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 6,
    },
    retryBtnText: {
      color: "#ffffff",
      fontSize: 11,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
    },
    loadingCard: {
      backgroundColor: "#ffffff",
      borderRadius: 12,
      padding: 20,
      alignItems: "center",
      gap: 8,
      borderWidth: 1,
      borderColor: theme.border,
    },
    loadingText: {
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      color: theme.textMuted,
      fontWeight: "600",
    },
    permNotice: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: theme.blushBg,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    permNoticeText: {
      fontSize: 11,
      ...(fontFamily ? { fontFamily } : {}),
      color: theme.burgundyDark,
      fontWeight: "600",
      flex: 1,
    },
    kpiGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
    },
    kpiGrid4: {},
    kpiGrid2: {},
    kpiGrid1: {
      flexDirection: "column",
    },
    kpiCard: {
      flex: 1,
      minWidth: 210,
      backgroundColor: "#ffffff",
      borderRadius: 12,
      padding: 9,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      borderWidth: 1,
      borderColor: theme.border,
      shadowColor: theme.burgundy,
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    kpiCardPrimary: {
      backgroundColor: theme.burgundy,
      borderColor: theme.burgundyDark,
      backgroundImage: Platform.select({
        web: `linear-gradient(135deg, ${theme.burgundyDark} 0%, ${theme.burgundyLight} 100%)`,
        default: undefined,
      }),
    },
    kpiIconPrimary: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: "rgba(255,255,255,0.18)",
      justifyContent: "center",
      alignItems: "center",
    },
    kpiIconBox: {
      width: 36,
      height: 36,
      borderRadius: 10,
      justifyContent: "center",
      alignItems: "center",
    },
    kpiLabelLight: {
      fontSize: 11,
      ...(fontFamily ? { fontFamily } : {}),
      color: theme.blushBg,
      fontWeight: "600",
    },
    kpiValueLight: {
      fontSize: 16,
      ...(fontFamily ? { fontFamily } : {}),
      color: "#ffffff",
      fontWeight: "800",
      marginTop: 1,
    },
    kpiLabel: {
      fontSize: 11,
      ...(fontFamily ? { fontFamily } : {}),
      color: theme.textMuted,
      fontWeight: "600",
    },
    kpiValueRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flexWrap: "wrap",
      marginTop: 1,
    },
    kpiValue: {
      fontSize: 16,
      ...(fontFamily ? { fontFamily } : {}),
      color: theme.textDark,
      fontWeight: "800",
    },
    kpiGrowth: {
      fontSize: 11,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
    },
    kpiSubMeta: {
      fontSize: 10,
      ...(fontFamily ? { fontFamily } : {}),
      color: theme.textMuted,
      marginTop: 2,
    },
    rowGrid: {
      flexDirection: "row",
      gap: 10,
      alignItems: "stretch",
    },
    rowGridStack: {
      flexDirection: "column",
    },
    panelCard: {
      backgroundColor: "#ffffff",
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      overflow: "hidden",
      shadowColor: theme.burgundy,
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    panelHeader: {
      backgroundColor: theme.burgundy,
      paddingHorizontal: 14,
      paddingVertical: 9,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    panelHeaderText: {
      color: "#ffffff",
      fontSize: 13,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
    },
    tableWrap: {
      padding: 10,
    },
    tableHeadRow: {
      flexDirection: "row",
      paddingVertical: 6,
      paddingHorizontal: 6,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    th: {
      fontSize: 11,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
      color: theme.textMuted,
    },
    tableRow: {
      flexDirection: "row",
      paddingVertical: 7,
      paddingHorizontal: 6,
      borderRadius: 6,
    },
    tableRowAlt: {
      backgroundColor: theme.pageBg,
    },
    td: {
      fontSize: 11,
      ...(fontFamily ? { fontFamily } : {}),
      color: theme.textDark,
    },
    tdBold: {
      fontSize: 11,
      ...(fontFamily ? { fontFamily } : {}),
      color: theme.burgundyDark,
      fontWeight: "700",
    },
    emptyTableBox: {
      padding: 24,
      alignItems: "center",
    },
    emptyTableText: {
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      color: theme.textMuted,
      textAlign: "center",
    },
    paymentGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      padding: 10,
      gap: 8,
    },
    paymentTile: {
      flex: 1,
      minWidth: 110,
      borderRadius: 10,
      padding: 10,
      alignItems: "center",
      gap: 4,
    },
    paymentIconCircle: {
      width: 32,
      height: 32,
      borderRadius: 16,
      justifyContent: "center",
      alignItems: "center",
    },
    paymentLabel: {
      fontSize: 11,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
      color: theme.textDark,
    },
    paymentAmount: {
      fontSize: 13,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "800",
      color: theme.burgundyDark,
    },
    paymentPct: {
      fontSize: 10,
      ...(fontFamily ? { fontFamily } : {}),
      color: theme.textMuted,
      fontWeight: "600",
    },
    bottomBar: {
      backgroundColor: theme.burgundyDark,
      paddingHorizontal: 16,
      paddingVertical: 7,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 6,
    },
    bottomCopy: {
      color: theme.blushBg,
      fontSize: 10,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "500",
    },
    bottomVersion: {
      color: theme.blushPink,
      fontSize: 10,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.45)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    modalCard: {
      width: "100%",
      maxWidth: 360,
      backgroundColor: "#ffffff",
      borderRadius: 16,
      padding: 18,
      borderWidth: 1,
      borderColor: theme.border,
    },
    modalTitle: {
      fontSize: 16,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "800",
      color: theme.burgundyDark,
    },
    calHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 14,
    },
    calMonthYearBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
    },
    calMonthYearText: {
      fontSize: 15,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "800",
      color: theme.textDark,
    },
    calArrowGroup: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    calArrowBtn: {
      padding: 4,
      borderRadius: 6,
    },
    calWeekRow: {
      flexDirection: "row",
      marginBottom: 8,
    },
    calWeekLabel: {
      width: "14.285%",
      textAlign: "center",
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "600",
      color: theme.textDark,
    },
    calGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
    },
    calDayCell: {
      width: "14.285%",
      height: 36,
      justifyContent: "center",
      alignItems: "center",
      borderRadius: 6,
    },
    calDayCellSelected: {
      backgroundColor: theme.burgundy,
      borderWidth: 1.5,
      borderColor: theme.burgundyDark,
    },
    calDayText: {
      fontSize: 13,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "500",
      color: theme.textDark,
    },
    calDayTextMuted: {
      color: "#94a3b8",
    },
    calDayTextSelected: {
      color: "#ffffff",
      fontWeight: "700",
    },
    calFooterRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 12,
      paddingHorizontal: 6,
    },
    calFooterAction: {
      fontSize: 13,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
      color: theme.burgundy,
    },
    modalSectionLabel: {
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
      color: theme.textMuted,
      marginBottom: 8,
    },
    chipWrap: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    chipBtn: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 8,
      backgroundColor: theme.pageBg,
      borderWidth: 1,
      borderColor: theme.border,
    },
    chipBtnActive: {
      backgroundColor: theme.burgundy,
      borderColor: theme.burgundy,
    },
    chipText: {
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "600",
      color: theme.textDark,
    },
    chipTextActive: {
      color: "#ffffff",
    },
    locOptionBtn: {
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 8,
      backgroundColor: theme.pageBg,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: theme.border,
    },
    locOptionActive: {
      backgroundColor: theme.burgundy,
      borderColor: theme.burgundy,
    },
    locOptionText: {
      fontSize: 13,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "600",
      color: theme.textDark,
    },
    locOptionTextActive: {
      color: "#ffffff",
    },
    modalCloseBtn: {
      marginTop: 12,
      backgroundColor: theme.burgundyDark,
      borderRadius: 10,
      paddingVertical: 10,
      alignItems: "center",
    },
    modalCloseText: {
      color: "#ffffff",
      fontSize: 13,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
    },
    themeDropdown: {
      position: "absolute",
      top: 56,
      right: 120,
      zIndex: 50,
      width: 210,
      backgroundColor: "#ffffff",
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 10,
      shadowColor: "#000",
      shadowOpacity: 0.12,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 8,
    },
    themeDropTitle: {
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
      color: theme.burgundyDark,
      marginBottom: 8,
      paddingHorizontal: 4,
    },
    themeOptionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 7,
      paddingHorizontal: 8,
      borderRadius: 8,
    },
    themeSwatch: {
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: "rgba(0,0,0,0.12)",
    },
    themeOptionText: {
      flex: 1,
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "600",
      color: theme.textDark,
    },
    headerActionPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      height: 36,
      paddingHorizontal: 12,
      borderRadius: 10,
      backgroundColor: "#ffffff",
      borderWidth: 1,
      borderColor: theme.border,
    },
    headerActionPillText: {
      fontSize: 12,
      ...(fontFamily ? { fontFamily } : {}),
      fontWeight: "700",
      color: theme.burgundyDark,
      ...(fontFamily ? { fontFamily } : {}),
    },
  });
