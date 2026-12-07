// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: src/components/AnimatedLoader.tsx
// Description: Reusable smooth Animated shimmer skeletons, entrance transitions,
//              and modal animations for Login, Home Dashboard, Config, and Theme.
// ==============================================================================

import React, { useEffect, useRef } from "react";
import { Animated, Easing, Platform, StyleSheet, Text, View, ViewStyle } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAppTheme } from "../context/ThemeContext";

/**
 * Smooth fade + slide-up entrance animation when screens or sections mount/load.
 */
export function AnimatedEntrance({
  children,
  delay = 0,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  style?: ViewStyle | ViewStyle[];
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 280,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== "web",
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 280,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== "web",
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, opacity, translateY]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

/**
 * Smooth scale + fade animation for Config and Theme & Typography modals.
 */
export function AnimatedModalCard({
  children,
  visible,
  style,
}: {
  children: React.ReactNode;
  visible: boolean;
  style?: any;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (!visible) return;
    opacity.setValue(0);
    scale.setValue(0.95);
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== "web",
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 8,
        tension: 90,
        useNativeDriver: Platform.OS !== "web",
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [visible, opacity, scale]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>
      {children}
    </Animated.View>
  );
}

/**
 * Pulsing shimmer skeleton block themed to the active palette.
 */
export function ShimmerPulseBox({
  height,
  width = "100%",
  borderRadius = 10,
  style,
}: {
  height: number;
  width?: number | string;
  borderRadius?: number;
  style?: any;
}) {
  const { theme } = useAppTheme();
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 680,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 680,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== "web",
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[
        {
          height,
          width,
          borderRadius,
          backgroundColor: theme.blushBg,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}

/**
 * Full Dashboard Skeleton + Rotating Sync Indicator while live SQL Server data loads.
 */
export function DashboardSkeletonLoader({
  label = "Loading live SQL Server metrics...",
}: {
  label?: string;
}) {
  const { theme, fontFamily } = useAppTheme();
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== "web",
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={[styles.wrap, { borderColor: theme.border }]}>
      <View style={styles.statusRow}>
        <Animated.View
          style={[
            styles.spinBadge,
            { backgroundColor: theme.blushBg, transform: [{ rotate }] },
          ]}
        >
          <MaterialCommunityIcons name="sync" size={18} color={theme.burgundy} />
        </Animated.View>
        <Text style={[styles.statusText, { color: theme.burgundyDark, fontFamily }]}>
          {label}
        </Text>
      </View>

      <View style={styles.kpiSkeletonRow}>
        <ShimmerPulseBox height={68} width="24%" borderRadius={14} />
        <ShimmerPulseBox height={68} width="24%" borderRadius={14} />
        <ShimmerPulseBox height={68} width="24%" borderRadius={14} />
        <ShimmerPulseBox height={68} width="24%" borderRadius={14} />
      </View>

      <View style={styles.panelSkeletonRow}>
        <ShimmerPulseBox height={130} width="49%" borderRadius={14} />
        <ShimmerPulseBox height={130} width="49%" borderRadius={14} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  spinBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  statusText: {
    fontSize: 13,
    fontWeight: "700",
  },
  kpiSkeletonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  panelSkeletonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
});
