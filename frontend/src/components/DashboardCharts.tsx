// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: src/components/DashboardCharts.tsx
// Description: Database-driven chart components in Deep Burgundy / Rose Pink theme.
// ==============================================================================

import React, { useState } from "react";
import { StyleSheet, View, Text, TouchableOpacity, Platform } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Polygon,
  Polyline,
  Stop,
  Line,
} from "react-native-svg";
import {
  LocationSale,
  MonthlySalesPurchase,
  PaymodeSale,
} from "../types/dashboard";
import {
  THEME_COLORS,
  THEME_PRESETS,
  ThemePalette,
  useAppTheme,
} from "../context/ThemeContext";

export { THEME_COLORS, THEME_PRESETS };
export type { ThemePalette };

const DONUT_PALETTE = [
  "#7a001e",
  "#fb7185",
  "#f59e0b",
  "#7c3aed",
  "#e11d48",
  "#0ea5e9",
  "#10b981",
];

export function formatMoney(
  value: number,
  currencyCode = "SGD",
  decimals = 2
): string {
  const num = Number.isFinite(value) ? value : 0;
  const formatted = num.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const symbol = currencyCode === "INR" ? "₹" : currencyCode === "USD" ? "$" : `${currencyCode} `;
  return `${symbol}${formatted}`;
}

export function formatCompactAxis(value: number): string {
  if (value >= 100000) return `${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `${Math.round(value / 1000)}K`;
  return String(Math.round(value));
}

// ==============================================================================
// 1. Monthly Sales vs Purchase — Grouped Bar Chart
// ==============================================================================
export type MonthlyChartType =
  | "bar"
  | "line"
  | "area"
  | "stacked_bar"
  | "donut";

export function MonthlyGroupedBarChart({
  data,
  currency,
  theme = THEME_COLORS,
  chartType = "bar",
}: {
  data: MonthlySalesPurchase[];
  currency: string;
  theme?: ThemePalette;
  chartType?: MonthlyChartType;
}) {
  const { fontFamily } = useAppTheme();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    1,
    ...(chartType === "stacked_bar"
      ? data.map((d) => d.totalSales + d.totalPurchase)
      : data.map((d) => Math.max(d.totalSales, d.totalPurchase)))
  );
  const hasAny = data.some((d) => d.totalSales > 0 || d.totalPurchase > 0);
  const selected = selectedIdx !== null ? data[selectedIdx] : null;

  if (!hasAny) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>No monthly sales or purchase data available for this year.</Text>
      </View>
    );
  }

  const ticks = [1, 0.75, 0.5, 0.25, 0];

  return (
    <View style={[styles.chartBody, fontFamily ? ({ "--chart-font": fontFamily } as any) : null]}>
      <View style={[styles.barChartRow, { height: 175 }]}>
        {chartType === "donut" ? (
          (() => {
            const totalSalesSum = data.reduce((acc, d) => acc + d.totalSales, 0);
            const totalPurSum = data.reduce((acc, d) => acc + d.totalPurchase, 0);
            const grand = Math.max(1, totalSalesSum + totalPurSum);
            const size = 156;
            const strokeW = 24;
            const r = (size - strokeW) / 2;
            const cx = size / 2;
            const cy = size / 2;
            const circ = 2 * Math.PI * r;
            const salesLen = (totalSalesSum / grand) * circ;
            const purLen = (totalPurSum / grand) * circ;
            const salesPct = ((totalSalesSum / grand) * 100).toFixed(1);
            const purPct = ((totalPurSum / grand) * 100).toFixed(1);

            return (
              <View style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-around", paddingVertical: 8 }}>
                <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
                  <Svg width={size} height={size}>
                    <Circle cx={cx} cy={cy} r={r} stroke={theme.blushBg} strokeWidth={strokeW} fill="none" />
                    <Circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      stroke={theme.burgundy}
                      strokeWidth={strokeW}
                      strokeDasharray={`${salesLen} ${circ}`}
                      strokeDashoffset={0}
                      rotation={-90}
                      origin={`${cx}, ${cy}`}
                      fill="none"
                    />
                    <Circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      stroke={theme.blushPink}
                      strokeWidth={strokeW}
                      strokeDasharray={`${purLen} ${circ}`}
                      strokeDashoffset={-salesLen}
                      rotation={-90}
                      origin={`${cx}, ${cy}`}
                      fill="none"
                    />
                  </Svg>
                  <View style={{ position: "absolute", alignItems: "center" }}>
                    <Text style={{ fontSize: 10, color: theme.textMuted }}>Total</Text>
                    <Text style={{ fontSize: 12, fontWeight: "700", color: theme.burgundyDark }}>
                      {formatCompactAxis(totalSalesSum + totalPurSum)}
                    </Text>
                  </View>
                </View>
                <View style={{ gap: 10 }}>
                  <View>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>Sales ({salesPct}%)</Text>
                    <Text style={{ fontSize: 13, fontWeight: "700", color: theme.burgundyDark }}>
                      {formatMoney(totalSalesSum, currency)}
                    </Text>
                  </View>
                  <View>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>Purchase ({purPct}%)</Text>
                    <Text style={{ fontSize: 13, fontWeight: "700", color: theme.burgundy }}>
                      {formatMoney(totalPurSum, currency)}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })()
        ) : chartType === "line" || chartType === "area" ? (
          <>
            <View style={styles.yAxisCol}>
              {ticks.map((t, i) => (
                <Text key={i} style={styles.axisText}>
                  {formatCompactAxis(maxVal * t)}
                </Text>
              ))}
            </View>
            <View style={{ flex: 1 }}>
              {(() => {
                const w = 360;
                const h = 150;
                const padX = 14;
                const padY = 10;
                const innerW = w - padX * 2;
                const innerH = h - padY * 2;
                const step = data.length > 1 ? innerW / (data.length - 1) : innerW;
                const salesPts = data.map((d, i) => ({
                  x: padX + i * step,
                  y: padY + innerH - (d.totalSales / maxVal) * innerH,
                }));
                const purPts = data.map((d, i) => ({
                  x: padX + i * step,
                  y: padY + innerH - (d.totalPurchase / maxVal) * innerH,
                }));
                const toStr = (pts: { x: number; y: number }[]) =>
                  pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
                const toArea = (pts: { x: number; y: number }[]) =>
                  `${toStr(pts)} ${(padX + (pts.length - 1) * step).toFixed(1)},${(padY + innerH).toFixed(1)} ${padX},${(padY + innerH).toFixed(1)}`;

                return (
                  <View>
                    <Svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: 150 }}>
                      <Defs>
                        <LinearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                          <Stop offset="0%" stopColor={theme.burgundy} stopOpacity="0.28" />
                          <Stop offset="100%" stopColor={theme.burgundy} stopOpacity="0.02" />
                        </LinearGradient>
                        <LinearGradient id="purGrad" x1="0" y1="0" x2="0" y2="1">
                          <Stop offset="0%" stopColor={theme.blushPink} stopOpacity="0.32" />
                          <Stop offset="100%" stopColor={theme.blushPink} stopOpacity="0.02" />
                        </LinearGradient>
                      </Defs>
                      {chartType === "area" ? (
                        <>
                          <Polygon points={toArea(salesPts)} fill="url(#salesGrad)" />
                          <Polygon points={toArea(purPts)} fill="url(#purGrad)" />
                        </>
                      ) : null}
                      <Polyline fill="none" stroke={theme.burgundy} strokeWidth="2.5" points={toStr(salesPts)} />
                      <Polyline fill="none" stroke={theme.blushPink} strokeWidth="2.5" points={toStr(purPts)} />
                      {salesPts.map((p, i) => (
                        <Circle
                          key={`s-${i}`}
                          cx={p.x}
                          cy={p.y}
                          r={selectedIdx === i ? 5 : 3.2}
                          fill={theme.burgundy}
                          onPress={() => setSelectedIdx(selectedIdx === i ? null : i)}
                        />
                      ))}
                      {purPts.map((p, i) => (
                        <Circle
                          key={`p-${i}`}
                          cx={p.x}
                          cy={p.y}
                          r={selectedIdx === i ? 5 : 3.2}
                          fill={theme.blushPink}
                          onPress={() => setSelectedIdx(selectedIdx === i ? null : i)}
                        />
                      ))}
                    </Svg>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 4 }}>
                      {data.map((d, i) => (
                        <TouchableOpacity key={d.monthNumber} onPress={() => setSelectedIdx(selectedIdx === i ? null : i)}>
                          <Text style={styles.xAxisLabel}>{d.monthName}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                );
              })()}
            </View>
          </>
        ) : (
          <>
            <View style={styles.yAxisCol}>
              {ticks.map((t, i) => (
                <Text key={i} style={styles.axisText}>
                  {formatCompactAxis(maxVal * t)}
                </Text>
              ))}
            </View>

            <View style={styles.barsArea}>
              {data.map((item, idx) => {
                const sPct = Math.max(2, Math.round((item.totalSales / maxVal) * 100));
                const pPct = Math.max(2, Math.round((item.totalPurchase / maxVal) * 100));
                const isSelected = selectedIdx === idx;
                return (
                  <TouchableOpacity
                    key={item.monthNumber}
                    style={[styles.barGroupCol, isSelected && [styles.barGroupSelected, { backgroundColor: theme.blushBg }]]}
                    onPress={() => setSelectedIdx(isSelected ? null : idx)}
                    activeOpacity={0.75}
                  >
                    {chartType === "stacked_bar" ? (
                      <View style={[styles.barPairWrap, { flexDirection: "column", justifyContent: "flex-end", alignItems: "center" }]}>
                        <View
                          style={{
                            width: 14,
                            height: `${item.totalPurchase > 0 ? pPct : 2}%`,
                            backgroundColor: theme.blushPink,
                            borderTopLeftRadius: 3,
                            borderTopRightRadius: 3,
                          }}
                        />
                        <View
                          style={{
                            width: 14,
                            height: `${item.totalSales > 0 ? sPct : 2}%`,
                            backgroundColor: theme.burgundy,
                            borderBottomLeftRadius: 2,
                            borderBottomRightRadius: 2,
                          }}
                        />
                      </View>
                    ) : (
                      <View style={styles.barPairWrap}>
                        {[
                          { val: item.totalSales, pct: sPct, front: theme.burgundy, top: theme.burgundyLight, side: theme.burgundyDark, badgeBg: theme.burgundyDark, badgeText: "#ffffff" },
                          { val: item.totalPurchase, pct: pPct, front: theme.blushPink, top: "#fce7f3", side: theme.rosePink, badgeBg: theme.blushBg, badgeText: theme.burgundyDark },
                        ].map((b, bIdx) => {
                          const barH = b.val > 0 ? Math.max(8, Math.round((b.pct / 100) * 120)) : 4;
                          const bw = 8;
                          const d = 3;
                          return (
                            <View key={bIdx} style={{ alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
                              {b.val > 0 ? (
                                <View style={{ backgroundColor: b.badgeBg, paddingHorizontal: 3, paddingVertical: 1, borderRadius: 4, marginBottom: 2 }}>
                                  <Text style={{ fontSize: 7, fontWeight: "700", color: b.badgeText }}>
                                    {formatCompactAxis(b.val)}
                                  </Text>
                                </View>
                              ) : null}
                              <Svg width={bw + d} height={barH + d}>
                                {/* Front face */}
                                <Polygon
                                  points={`0,${d} ${bw},${d} ${bw},${barH + d} 0,${barH + d}`}
                                  fill={b.front}
                                  opacity={b.val > 0 ? 1 : 0.3}
                                />
                                {/* Top 3D face */}
                                <Polygon
                                  points={`0,${d} ${d},0 ${bw + d},0 ${bw},${d}`}
                                  fill={b.top}
                                  opacity={b.val > 0 ? 1 : 0.35}
                                />
                                {/* Right 3D side face */}
                                <Polygon
                                  points={`${bw},${d} ${bw + d},0 ${bw + d},${barH} ${bw},${barH + d}`}
                                  fill={b.side}
                                  opacity={b.val > 0 ? 1 : 0.3}
                                />
                              </Svg>
                            </View>
                          );
                        })}
                      </View>
                    )}
                    <View
                      style={
                        isSelected
                          ? {
                            backgroundColor: theme.burgundyDark,
                            paddingHorizontal: 6,
                            paddingVertical: 2,
                            borderRadius: 6,
                            marginTop: 2,
                          }
                          : undefined
                      }
                    >
                      <Text style={[styles.xAxisLabel, isSelected && { color: "#ffffff", fontWeight: "700" }]}>
                        {item.monthName}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}
      </View>

      <View style={[styles.legendRow, { marginTop: 8, marginBottom: 0 }]}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: theme.burgundy }]} />
          <Text style={styles.legendLabel}>Sales</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: theme.blushPink }]} />
          <Text style={styles.legendLabel}>Purchase</Text>
        </View>
        {selected ? (
          <Text style={[styles.tooltipText, { color: theme.burgundy }]}>
            {selected.monthName}: Sales {formatMoney(selected.totalSales, currency)} | Pur{" "}
            {formatMoney(selected.totalPurchase, currency)}
          </Text>
        ) : null}
      </View>

      {/* Bottom Summary Strip */}
      {(() => {
        const sumSales = data.reduce((s, d) => s + d.totalSales, 0);
        const sumPurchase = data.reduce((s, d) => s + d.totalPurchase, 0);
        const diff = sumSales - sumPurchase;
        const ratio = sumPurchase > 0 ? (sumSales / sumPurchase).toFixed(2) : "0.00";
        return (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: "#fff8fa",
              borderRadius: 10,
              borderWidth: 1,
              borderColor: theme.border,
              paddingHorizontal: 8,
              paddingVertical: 7,
              marginTop: 8,
              gap: 4,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 8.5, color: theme.textMuted, fontWeight: "600" }} numberOfLines={1}>Total Sales</Text>
              <Text style={{ fontSize: 10, fontWeight: "800", color: theme.burgundyDark }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {formatMoney(sumSales, currency)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 8.5, color: theme.textMuted, fontWeight: "600" }} numberOfLines={1}>Total Purchase</Text>
              <Text style={{ fontSize: 10, fontWeight: "800", color: theme.burgundyDark }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {formatMoney(sumPurchase, currency)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 8.5, color: theme.textMuted, fontWeight: "600" }} numberOfLines={1}>Difference</Text>
              <Text style={{ fontSize: 10, fontWeight: "800", color: diff >= 0 ? "#15803d" : "#b91c1c" }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {formatMoney(diff, currency)}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ fontSize: 8.5, color: theme.textMuted, fontWeight: "600" }} numberOfLines={1}>S/P Ratio</Text>
              <Text style={{ fontSize: 10, fontWeight: "800", color: theme.burgundyDark }} numberOfLines={1}>
                {ratio} : 1
              </Text>
            </View>
          </View>
        );
      })()}
    </View>
  );
}

// ==============================================================================
// 2. Paymode Wise Sales — Donut Chart
// ==============================================================================
export function PaymodeDonutChart({
  data,
  currency,
  theme = THEME_COLORS,
}: {
  data: PaymodeSale[];
  currency: string;
  theme?: ThemePalette;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = data.reduce((sum, item) => sum + item.totalSales, 0);
  const maxSlice = Math.max(1, ...data.map((d) => d.totalSales));
  const size = 166;
  const cx = size / 2;
  const cy = size / 2;
  const innerR = 32;
  const maxR = 78;

  let cumulativeFraction = 0;
  const sliceLabels: { x: number; y: number; pct: string; name: string; num: string }[] = [];
  const donutPalette = [
    theme.burgundy,
    theme.rosePink,
    theme.blushPink,
    theme.burgundyDark,
    theme.burgundyLight,
    theme.softPink,
  ];

  const polarToCartesian = (r: number, angleRad: number) => ({
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  });

  const sectorPath = (rIn: number, rOut: number, startA: number, endA: number) => {
    const p1 = polarToCartesian(rOut, startA);
    const p2 = polarToCartesian(rOut, endA);
    const p3 = polarToCartesian(rIn, endA);
    const p4 = polarToCartesian(rIn, startA);
    const largeArc = endA - startA > Math.PI ? 1 : 0;
    return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${rOut} ${rOut} 0 ${largeArc} 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} L ${p3.x.toFixed(1)} ${p3.y.toFixed(1)} A ${rIn} ${rIn} 0 ${largeArc} 0 ${p4.x.toFixed(1)} ${p4.y.toFixed(1)} Z`;
  };

  return (
    <View style={{ alignItems: "center", gap: 12, paddingVertical: 4 }}>
      <View style={{ height: 175, justifyContent: "center", alignItems: "center" }}>
        <View
          style={[
            styles.donutSvgWrap,
            { width: size, height: size },
            Platform.OS === "web"
              ? ({ filter: "drop-shadow(0px 6px 12px rgba(15, 23, 42, 0.16))" } as any)
              : undefined,
          ]}
        >
          <Svg width={size} height={size}>
            {total === 0 ? (
              <Circle cx={cx} cy={cy} r={(innerR + maxR) / 2} stroke={theme.blushBg} strokeWidth={36} fill="none" />
            ) : (
              data.map((item, idx) => {
                const frac = item.totalSales / total;
                const startA = cumulativeFraction * 2 * Math.PI - Math.PI / 2;
                const endA = (cumulativeFraction + frac) * 2 * Math.PI - Math.PI / 2;
                const rOut = innerR + (maxR - innerR) * (0.58 + 0.42 * (item.totalSales / maxSlice));
                const midA = (startA + endA) / 2;
                const labelR = innerR + (rOut - innerR) * 0.58;
                if (frac >= 0.06) {
                  sliceLabels.push({
                    x: cx + labelR * Math.cos(midA),
                    y: cy + labelR * Math.sin(midA),
                    pct: `${item.percentage}%`,
                    name: item.payMode,
                    num: `0${idx + 1}`,
                  });
                }
                cumulativeFraction += frac;
                return (
                  <Path
                    key={item.payMode + idx}
                    d={sectorPath(innerR, rOut, startA, endA)}
                    fill={donutPalette[idx % donutPalette.length]}
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                );
              })
            )}
          </Svg>
          {sliceLabels.map((lbl, i) => (
            <View
              key={i}
              pointerEvents="none"
              style={{
                position: "absolute",
                left: lbl.x - 24,
                top: lbl.y - 14,
                width: 48,
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 8, fontWeight: "800", color: "rgba(255,255,255,0.85)" }} numberOfLines={1}>
                {lbl.num}
              </Text>
              <Text style={{ fontSize: 9, fontWeight: "800", color: "#ffffff" }} numberOfLines={1}>
                {lbl.pct}
              </Text>
              <Text style={{ fontSize: 6.5, fontWeight: "700", color: "rgba(255,255,255,0.92)" }} numberOfLines={1}>
                {lbl.name}
              </Text>
            </View>
          ))}
          <View
            style={[
              styles.donutCenterText,
              {
                width: innerR * 2 - 4,
                height: innerR * 2 - 4,
                borderRadius: 999,
                backgroundColor: "#ffffff",
                justifyContent: "center",
                shadowColor: theme.burgundy,
                shadowOpacity: 0.12,
                shadowRadius: 6,
                elevation: 3,
              },
            ]}
          >
            <Text style={[styles.donutCenterLabel, { fontSize: 10 }]}>Sales</Text>
            <Text style={[styles.donutCenterValue, { fontSize: 11, lineHeight: 13 }]} numberOfLines={1}>
              {currency}
            </Text>
            <Text
              style={[styles.donutCenterValue, { fontSize: 9.5, lineHeight: 11 }]}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
            >
              {total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>
        </View>
      </View>

      <View style={{ width: "100%", gap: 6 }}>
        {data.length === 0 ? (
          <Text style={styles.emptyText}>No paymode sales recorded for today.</Text>
        ) : (
          data.map((item, idx) => (
            <View
              key={item.payMode + idx}
              style={[
                {
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  backgroundColor: hoveredIdx === idx ? theme.blushBg : "#fff5f7",
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderWidth: 1,
                  borderColor: hoveredIdx === idx ? theme.burgundy : theme.border,
                },
                hoveredIdx === idx && { transform: [{ translateX: 3 }] },
              ]}
              {...(Platform.OS === "web"
                ? {
                    onMouseEnter: () => setHoveredIdx(idx),
                    onMouseLeave: () => setHoveredIdx(null),
                  }
                : {})}
            >
              <View style={styles.donutLegendLeft}>
                <View
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 4,
                    backgroundColor: donutPalette[idx % donutPalette.length],
                  }}
                />
                <Text style={[styles.donutLegendName, { fontWeight: "700" }]} numberOfLines={1}>
                  {item.payMode}
                </Text>
              </View>
              <Text style={[styles.donutLegendVal, { fontWeight: "700", color: theme.burgundyDark }]}>
                {formatMoney(item.totalSales, currency)} ({item.percentage}%)
              </Text>
            </View>
          ))
        )}
      </View>
    </View>
  );
}

// ==============================================================================
// 3. Live Sales Location Wise — Horizontal Bar Chart
// ==============================================================================
export function LocationHorizontalBars({
  data,
  currency,
  theme = THEME_COLORS,
}: {
  data: LocationSale[];
  currency: string;
  theme?: ThemePalette;
}) {
  if (data.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>No live location sales recorded for today.</Text>
      </View>
    );
  }

  const [hoveredLocIdx, setHoveredLocIdx] = useState<number | null>(null);
  const total = data.reduce((sum, d) => sum + d.totalSales, 0);
  const maxVal = Math.max(1, ...data.map((d) => d.totalSales));
  const barColors = [
    theme.burgundy,
    theme.rosePink,
    theme.blushPink,
    theme.burgundyLight,
  ];
  const size = 134;
  const strokeWidth = 20;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <View style={{ alignItems: "center", gap: 12, paddingVertical: 4 }}>
      <View style={{ height: 175, justifyContent: "center", alignItems: "center" }}>
        {/* Donut Ring with Map Marker & Total Sales */}
        <View
          style={[
            styles.donutSvgWrap,
            { width: size, height: size },
            Platform.OS === "web"
              ? ({ filter: "drop-shadow(0px 6px 12px rgba(107, 16, 47, 0.16))" } as any)
              : undefined,
          ]}
        >
          <Svg width={size} height={size}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={theme.blushBg}
              strokeWidth={strokeWidth}
              fill="none"
            />
            {total > 0 &&
              data.map((loc, idx) => {
                const frac = loc.totalSales / total;
                const dashLen = Math.max(0, frac * circumference - (data.length > 1 ? 3 : 0));
                const dashOffset = -cumulative * circumference;
                cumulative += frac;
                return (
                  <Circle
                    key={loc.locationCode + idx}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={barColors[idx % barColors.length]}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${dashLen} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="butt"
                    fill="none"
                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  />
                );
              })}
          </Svg>
          <View style={[styles.donutCenterText, { width: size - strokeWidth * 2 - 6, alignItems: "center" }]}>
            <MaterialCommunityIcons name="map-marker" size={20} color={theme.burgundy} />
            <Text style={{ fontSize: 10, color: theme.textMuted, fontWeight: "600", marginTop: 1 }}>
              Total Sales
            </Text>
            <Text
              style={{ fontSize: 11, fontWeight: "800", color: theme.burgundyDark, textAlign: "center" }}
              adjustsFontSizeToFit
              minimumFontScale={0.65}
            >
              {formatMoney(total, currency)}
            </Text>
          </View>
        </View>
      </View>

      {/* Ranked Location Pill Rows */}
      <View style={{ width: "100%", gap: 6 }}>
        {data.map((loc, idx) => {
          const pct = total > 0 ? ((loc.totalSales / total) * 100).toFixed(1) : "0.0";
          const fillPct = Math.max(8, Math.round((loc.totalSales / maxVal) * 100));
          const isLocHovered = hoveredLocIdx === idx;
          return (
            <TouchableOpacity
              key={loc.locationCode + idx}
              activeOpacity={0.85}
              onPress={() => setHoveredLocIdx(isLocHovered ? null : idx)}
              style={[
                {
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  backgroundColor: isLocHovered ? theme.blushBg : "#fff5f7",
                  borderRadius: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 7,
                  borderWidth: 1,
                  borderColor: isLocHovered ? theme.burgundy : theme.border,
                },
                isLocHovered && { transform: [{ translateY: -2 }] },
              ]}
              {...(Platform.OS === "web"
                ? {
                    onMouseEnter: () => setHoveredLocIdx(idx),
                    onMouseLeave: () => setHoveredLocIdx(null),
                  }
                : {})}
            >
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 6,
                  backgroundColor: barColors[idx % barColors.length],
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: "800", color: "#ffffff" }}>{idx + 1}</Text>
              </View>
              <Text style={[styles.hBarLabel, { width: 42, fontWeight: "700" }]} numberOfLines={1}>
                {loc.locationName}
              </Text>
              <View style={[styles.hBarTrack, { flex: 1, height: 14, borderRadius: 7, backgroundColor: theme.pageBg, justifyContent: "center" }]}>
                <View
                  style={{
                    width: `${loc.totalSales > 0 ? fillPct : 4}%`,
                    height: "100%",
                    borderRadius: 7,
                    backgroundColor: barColors[idx % barColors.length],
                    justifyContent: "center",
                    alignItems: "flex-end",
                    paddingRight: 5,
                  }}
                >
                  {loc.totalSales > 0 ? (
                    <Text style={{ fontSize: 8, fontWeight: "800", color: "#ffffff" }}>{pct}%</Text>
                  ) : null}
                </View>
              </View>
              <Text
                style={[styles.hBarAmount, { width: "auto", fontWeight: "800", color: theme.burgundyDark }]}
                numberOfLines={1}
              >
                {formatMoney(loc.totalSales, currency)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ==============================================================================
// 4. Monthly Sales Trend — Smooth Area / Line Chart
// ==============================================================================
export function MonthlySalesAreaChart({
  data,
  currency,
  theme = THEME_COLORS,
}: {
  data: MonthlySalesPurchase[];
  currency: string;
  theme?: ThemePalette;
}) {
  const { fontFamily } = useAppTheme();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const hasAny = data.some((d) => d.totalSales > 0);

  if (!hasAny) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>No monthly sales trend data available for this year.</Text>
      </View>
    );
  }

  const width = 420;
  const height = 140;
  const padX = 18;
  const padY = 14;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const maxVal = Math.max(1, ...data.map((d) => d.totalSales));

  const points = data.map((d, i) => {
    const x = padX + (i / Math.max(1, data.length - 1)) * plotW;
    const y = padY + plotH - (d.totalSales / maxVal) * plotH;
    const py = padY + plotH - (d.totalPurchase / maxVal) * plotH;
    return { x, y, py, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const purLinePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.py.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padY + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`;

  const selected = selectedIdx !== null ? points[selectedIdx] : null;

  return (
    <View style={[styles.chartBody, fontFamily ? ({ "--chart-font": fontFamily } as any) : null]}>
      <View style={styles.areaSvgRow}>
        <View style={styles.yAxisCol}>
          <Text style={styles.axisText}>{formatCompactAxis(maxVal)}</Text>
          <Text style={styles.axisText}>{formatCompactAxis(maxVal * 0.5)}</Text>
          <Text style={styles.axisText}>0</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Svg viewBox={`0 0 ${width} ${height}`} width="100%" height={136}>
            <Defs>
              <LinearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={theme.softPink} stopOpacity="0.48" />
                <Stop offset="100%" stopColor={theme.blushBg} stopOpacity="0.06" />
              </LinearGradient>
            </Defs>
            {[0, 0.5, 1].map((t, i) => {
              const gy = padY + plotH * t;
              return (
                <Line
                  key={i}
                  x1={padX}
                  y1={gy}
                  x2={width - padX}
                  y2={gy}
                  stroke="#f1f5f9"
                  strokeWidth="1"
                />
              );
            })}
            <Path d={areaPath} fill="url(#salesGrad)" />
            {selected ? (
              <Line
                x1={selected.x}
                y1={padY}
                x2={selected.x}
                y2={padY + plotH}
                stroke={theme.burgundyLight}
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
            ) : null}
            <Path d={purLinePath} fill="none" stroke={theme.blushPink} strokeWidth="2.2" />
            <Path d={linePath} fill="none" stroke={theme.burgundy} strokeWidth="2.5" />
            {points.map((p, idx) => (
              <Circle
                key={`pur-${p.monthNumber}`}
                cx={p.x}
                cy={p.py}
                r={selectedIdx === idx ? 4.5 : 3}
                fill="#ffffff"
                stroke={theme.blushPink}
                strokeWidth="2"
              />
            ))}
            {points.map((p, idx) => (
              <Circle
                key={p.monthNumber}
                cx={p.x}
                cy={p.y}
                r={selectedIdx === idx ? 5.5 : 3.5}
                fill="#ffffff"
                stroke={theme.burgundy}
                strokeWidth="2"
                {...(Platform.OS !== "web" ? { onPress: () => setSelectedIdx(selectedIdx === idx ? null : idx) } : {})}
              />
            ))}
          </Svg>
          <View style={styles.areaXLabels}>
            {data.map((d, idx) => {
              const isSel = selectedIdx === idx;
              return (
                <TouchableOpacity
                  key={d.monthNumber}
                  onPress={() => setSelectedIdx(isSel ? null : idx)}
                  {...(Platform.OS === "web"
                    ? { onMouseEnter: () => setSelectedIdx(idx) }
                    : {})}
                  style={
                    isSel
                      ? {
                          backgroundColor: theme.burgundyDark,
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          borderRadius: 6,
                        }
                      : undefined
                  }
                >
                  <Text style={[styles.xAxisLabel, isSel && { color: "#ffffff", fontWeight: "700" }]}>
                    {d.monthName}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      <View style={[styles.legendRow, { marginTop: 8, marginBottom: 0 }]}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: theme.burgundy }]} />
          <Text style={styles.legendLabel}>Sales</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: theme.blushPink }]} />
          <Text style={styles.legendLabel}>Purchase</Text>
        </View>
        {selected ? (
          <Text style={[styles.tooltipText, { color: theme.burgundy }]}>
            {selected.monthName}: Sales {formatMoney(selected.totalSales, currency)} | Pur{" "}
            {formatMoney(selected.totalPurchase, currency)}
          </Text>
        ) : null}
      </View>

      {/* Bottom Summary Strip */}
      {(() => {
        const sumSales = data.reduce((s, d) => s + d.totalSales, 0);
        const sumPurchase = data.reduce((s, d) => s + d.totalPurchase, 0);
        const diff = sumSales - sumPurchase;
        const ratio = sumPurchase > 0 ? (sumSales / sumPurchase).toFixed(2) : "0.00";
        return (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: "#fff8fa",
              borderRadius: 10,
              borderWidth: 1,
              borderColor: theme.border,
              paddingHorizontal: 10,
              paddingVertical: 7,
              marginTop: 8,
              gap: 6,
              flexWrap: "wrap",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}>
              <View style={{ width: 26, height: 26, borderRadius: 7, backgroundColor: theme.blushBg, alignItems: "center", justifyContent: "center" }}>
                <MaterialCommunityIcons name="chart-bar" size={14} color={theme.burgundy} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 8.5, color: theme.textMuted, fontWeight: "600" }} numberOfLines={1}>Total Sales</Text>
                <Text style={{ fontSize: 10, fontWeight: "800", color: theme.burgundyDark }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                  {formatMoney(sumSales, currency)}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}>
              <View style={{ width: 26, height: 26, borderRadius: 7, backgroundColor: theme.blushBg, alignItems: "center", justifyContent: "center" }}>
                <MaterialCommunityIcons name="cart-outline" size={14} color={theme.burgundy} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 8.5, color: theme.textMuted, fontWeight: "600" }} numberOfLines={1}>Total Purchase</Text>
                <Text style={{ fontSize: 10, fontWeight: "800", color: theme.burgundyDark }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                  {formatMoney(sumPurchase, currency)}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}>
              <View style={{ width: 26, height: 26, borderRadius: 7, backgroundColor: "#dcfce7", alignItems: "center", justifyContent: "center" }}>
                <MaterialCommunityIcons name="trending-up" size={14} color="#15803d" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 8.5, color: theme.textMuted, fontWeight: "600" }} numberOfLines={1}>Difference</Text>
                <Text style={{ fontSize: 10, fontWeight: "800", color: diff >= 0 ? "#15803d" : "#b91c1c" }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                  {formatMoney(diff, currency)}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 26, height: 26, borderRadius: 7, backgroundColor: theme.blushBg, alignItems: "center", justifyContent: "center" }}>
                <MaterialCommunityIcons name="percent" size={14} color={theme.burgundy} />
              </View>
              <View>
                <Text style={{ fontSize: 8.5, color: theme.textMuted, fontWeight: "600" }} numberOfLines={1}>S/P Ratio</Text>
                <Text style={{ fontSize: 10, fontWeight: "800", color: theme.burgundyDark }} numberOfLines={1}>
                  {ratio} : 1
                </Text>
              </View>
            </View>
          </View>
        );
      })()}
    </View>
  );
}

const styles = StyleSheet.create({
  chartBody: {
    padding: 12,
  },
  emptyBox: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 12,
    color: THEME_COLORS.textMuted,
    textAlign: "center",
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 14,
    marginBottom: 8,
    flexWrap: "wrap",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendLabel: {
    fontSize: 11,
    color: THEME_COLORS.textDark,
    fontWeight: "600",
  },
  tooltipText: {
    fontSize: 11,
    color: THEME_COLORS.burgundy,
    fontWeight: "700",
    marginBottom: 4,
  },
  barChartRow: {
    flexDirection: "row",
    height: 148,
    alignItems: "stretch",
  },
  yAxisCol: {
    width: 38,
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingRight: 6,
    paddingBottom: 18,
  },
  axisText: {
    fontSize: 10,
    color: THEME_COLORS.textMuted,
  },
  barsArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    paddingBottom: 2,
    gap: 4,
  },
  barGroupCol: {
    flex: 1,
    alignItems: "center",
    height: "100%",
    justifyContent: "flex-end",
  },
  barGroupSelected: {
    backgroundColor: "#fff1f2",
    borderRadius: 6,
  },
  barPairWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 2,
    width: "100%",
    justifyContent: "center",
    paddingTop: 8,
  },
  barStick: {
    width: 7,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    minHeight: 3,
  },
  xAxisLabel: {
    fontSize: 10,
    color: THEME_COLORS.textMuted,
    marginTop: 4,
    fontWeight: "500",
  },
  donutContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 14,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  donutSvgWrap: {
    width: 128,
    height: 128,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  donutCenterText: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  donutCenterLabel: {
    fontSize: 11,
    color: THEME_COLORS.textMuted,
    fontWeight: "600",
  },
  donutCenterValue: {
    fontSize: 12,
    color: THEME_COLORS.textDark,
    fontWeight: "800",
  },
  donutLegend: {
    flex: 1,
    minWidth: 145,
    gap: 7,
  },
  donutLegendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  donutLegendLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  donutLegendName: {
    fontSize: 12,
    color: THEME_COLORS.textDark,
    fontWeight: "600",
  },
  donutLegendVal: {
    fontSize: 11,
    color: THEME_COLORS.textMuted,
    fontWeight: "600",
  },
  hBarList: {
    padding: 12,
    gap: 12,
  },
  hBarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  hBarLabel: {
    width: 78,
    fontSize: 12,
    color: THEME_COLORS.textDark,
    fontWeight: "600",
  },
  hBarTrack: {
    flex: 1,
    height: 12,
    backgroundColor: "#fdf2f4",
    borderRadius: 6,
    overflow: "hidden",
  },
  hBarFill: {
    height: "100%",
    borderRadius: 6,
  },
  hBarAmount: {
    width: 78,
    fontSize: 12,
    color: THEME_COLORS.textDark,
    fontWeight: "700",
    textAlign: "right",
  },
  areaSvgRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  areaXLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    marginTop: 2,
  },
});
