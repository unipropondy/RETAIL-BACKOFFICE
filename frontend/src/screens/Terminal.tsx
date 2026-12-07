// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: src/screens/Terminal.tsx
// Description: Unipro ERP Terminal Master screen with List View, Add/Modify,
//              POS Settings, Customer Display, Cash Drawer, BarCode & Printer.
// Tables Used:
//   - dbo.tblMaTerminal (TerminalCode, TerminalName, ComputerName, LocationCode,
//     Remarks, TillAmount, SettlementPrint, TranDetailPrint, ShowCompTotal,
//     PrintShortExcess, XSalesPrint, CustDisplayRequired, CusDisplayPortNo,
//     CustomerDisplayType, CashDrawerInterface, DrawerPortNo, BarCodeRequired,
//     BarCodePortNo, BarcodeType, PrinterRequired, PrinterType, PrinterName,
//     CreateUser, CreateDate, ModifyUser, ModifyDate) -> Main terminal records
//   - dbo.tblMaLocation (LocationCode, LocationName) -> Location dropdown
//   - dbo.tblMaCustomerDisplay (ID, CustomerDisplay) -> Display Type dropdown
//   - dbo.tblMaBarCodeType (ID, BarCodeType) -> BarCode Type dropdown
// ==============================================================================

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { getBackendBaseUrl } from "../config/appConfig";

export interface TerminalRecord {
  TerminalCode: string;
  TerminalName: string;
  ComputerName?: string;
  TillAmount?: number | string;
  LocationCode?: string;
  LocationName?: string;
  Remarks?: string;
  SettlementPrint?: string | number | boolean;
  TranDetailPrint?: string | number | boolean;
  ShowCompTotal?: string | number | boolean;
  PrintShortExcess?: string | number | boolean;
  XSalesPrint?: string | number | boolean;
  CustDisplayRequired?: string | number | boolean;
  CusDisplayPortNo?: string;
  CustomerDisplayType?: string;
  CashDrawerInterface?: string;
  DrawerPortNo?: string;
  BarCodeRequired?: string | number | boolean;
  BarCodePortNo?: string;
  BarcodeType?: string;
  PrinterRequired?: string | number | boolean;
  PrinterType?: string;
  PrinterName?: string;
}

interface TerminalMasterScreenProps {
  token: string;
  theme: any;
  fontFamily?: string;
  activeTab?: "list" | "form";
  onTabChange?: (tab: "list" | "form") => void;
}

const COM_PORTS = [
  { value: "1", label: "COM1" },
  { value: "2", label: "COM2" },
  { value: "3", label: "COM3" },
  { value: "4", label: "COM4" },
  { value: "5", label: "COM5" },
  { value: "6", label: "COM6" },
  { value: "7", label: "COM7" },
];

const isChecked = (v: any) => v === "1" || v === 1 || v === true || String(v).toLowerCase() === "true";

export function TerminalMasterScreen({
  token,
  theme,
  fontFamily,
  activeTab: controlledTab,
  onTabChange,
}: TerminalMasterScreenProps) {
  const API_BASE_URL = getBackendBaseUrl();
  const [internalTab, setInternalTab] = useState<"list" | "form">("list");
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab: "list" | "form") => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [terminals, setTerminals] = useState<TerminalRecord[]>([]);
  const [locations, setLocations] = useState<{ LocationCode: string; LocationName: string }[]>([]);
  const [customerDisplays, setCustomerDisplays] = useState<{ ID: string | number; CustomerDisplay: string }[]>([]);
  const [barcodeTypes, setBarcodeTypes] = useState<{ ID: string | number; BarCodeType: string }[]>([]);

  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Form state
  const [isEditing, setIsEditing] = useState(false);
  const [terminalCode, setTerminalCode] = useState("");
  const [terminalName, setTerminalName] = useState("");
  const [computerName, setComputerName] = useState("");
  const [remarks, setRemarks] = useState("");
  const [locationCode, setLocationCode] = useState("");
  const [tillAmount, setTillAmount] = useState("0");

  // POS Checkboxes
  const [settlementPrint, setSettlementPrint] = useState(false);
  const [tranDetailPrint, setTranDetailPrint] = useState(false);
  const [showCompTotal, setShowCompTotal] = useState(false);
  const [printShortExcess, setPrintShortExcess] = useState(false);
  const [xSalesPrint, setXSalesPrint] = useState(false);

  // Customer Display
  const [custDisplayRequired, setCustDisplayRequired] = useState(false);
  const [cusDisplayPortNo, setCusDisplayPortNo] = useState("");
  const [customerDisplayType, setCustomerDisplayType] = useState("");

  // Cash Drawer
  const [cashDrawerInterface, setCashDrawerInterface] = useState<"P" | "S">("P");
  const [drawerPortNo, setDrawerPortNo] = useState("");

  // BarCode
  const [barCodeRequired, setBarCodeRequired] = useState(false);
  const [barCodePortNo, setBarCodePortNo] = useState("");
  const [barcodeType, setBarcodeType] = useState("");

  // Printer
  const [printerRequired, setPrinterRequired] = useState(false);
  const [printerType, setPrinterType] = useState<"USB:" | "LPT1:">("USB:");
  const [printerName, setPrinterName] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});

  const termCodeRef = useRef<any>(null);
  const termNameRef = useRef<any>(null);
  const compNameRef = useRef<any>(null);
  const remarksRef = useRef<any>(null);
  const tillRef = useRef<any>(null);
  const printerNameRef = useRef<any>(null);

  const loadData = useCallback(async (search = "") => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(`${API_BASE_URL}/api/terminal${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load terminals");
      }
      setTerminals(json.terminals || []);
      setLocations(json.locations || []);
      setCustomerDisplays(json.customerDisplays || []);
      setBarcodeTypes(json.barcodeTypes || []);
      setCurrentPage(1);
    } catch (e: any) {
      setToast({ type: "error", text: e.message || "Failed to load terminals" });
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const totalPages = Math.max(1, Math.ceil(terminals.length / pageSize));
  const pagedTerminals = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return terminals.slice(start, start + pageSize);
  }, [terminals, currentPage]);

  const handleClear = () => {
    setIsEditing(false);
    setTerminalCode("");
    setTerminalName("");
    setComputerName("");
    setRemarks("");
    setLocationCode("");
    setTillAmount("0");
    setSettlementPrint(false);
    setTranDetailPrint(false);
    setShowCompTotal(false);
    setPrintShortExcess(false);
    setXSalesPrint(false);
    setCustDisplayRequired(false);
    setCusDisplayPortNo("");
    setCustomerDisplayType("");
    setCashDrawerInterface("P");
    setDrawerPortNo("");
    setBarCodeRequired(false);
    setBarCodePortNo("");
    setBarcodeType("");
    setPrinterRequired(false);
    setPrinterType("USB:");
    setPrinterName("");
    setErrors({});
  };

  const handleEditTerminal = (t: TerminalRecord) => {
    setIsEditing(true);
    setTerminalCode(String(t.TerminalCode || "").trim());
    setTerminalName(String(t.TerminalName || "").trim());
    setComputerName(String(t.ComputerName || "").trim());
    setRemarks(t.Remarks || "");
    setLocationCode(String(t.LocationCode || "").trim());
    setTillAmount(t.TillAmount !== undefined && t.TillAmount !== null ? String(t.TillAmount) : "0");
    setSettlementPrint(isChecked(t.SettlementPrint));
    setTranDetailPrint(isChecked(t.TranDetailPrint));
    setShowCompTotal(isChecked(t.ShowCompTotal));
    setPrintShortExcess(isChecked(t.PrintShortExcess));
    setXSalesPrint(isChecked(t.XSalesPrint));
    setCustDisplayRequired(isChecked(t.CustDisplayRequired));
    setCusDisplayPortNo(String(t.CusDisplayPortNo || "").trim());
    setCustomerDisplayType(String(t.CustomerDisplayType || "").trim());
    setCashDrawerInterface(String(t.CashDrawerInterface || "").trim() === "S" ? "S" : "P");
    setDrawerPortNo(String(t.DrawerPortNo || "").trim());
    setBarCodeRequired(isChecked(t.BarCodeRequired));
    setBarCodePortNo(String(t.BarCodePortNo || "").trim());
    setBarcodeType(String(t.BarcodeType || "").trim());
    setPrinterRequired(isChecked(t.PrinterRequired));
    setPrinterType(String(t.PrinterType || "").trim() === "LPT1:" ? "LPT1:" : "USB:");
    setPrinterName(t.PrinterName || "");
    setErrors({});
    setActiveTab("form");
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!terminalCode.trim()) next.terminalCode = "Enter Terminal Code";
    if (!terminalName.trim()) next.terminalName = "Enter Terminal Name";
    if (!computerName.trim()) next.computerName = "Enter Computer Name";
    if (!locationCode.trim()) next.locationCode = "Enter Location Name";
    const tillStr = tillAmount.trim();
    if (tillStr && (!/^\d+(\.\d+)?$/.test(tillStr) || Number(tillStr) < 0)) {
      next.tillAmount = "Enter valid Till Amount";
    }
    if (cashDrawerInterface === "S" && !drawerPortNo.trim()) {
      next.drawerPortNo = "Enter Cash Drawer Interface Port ..!";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      if (next.terminalCode) termCodeRef.current?.focus();
      else if (next.terminalName) termNameRef.current?.focus();
      else if (next.computerName) compNameRef.current?.focus();
      else if (next.tillAmount) tillRef.current?.focus();
      setToast({ type: "error", text: Object.values(next)[0] });
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/terminal`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          isEditing,
          TerminalCode: terminalCode.trim(),
          TerminalName: terminalName.trim(),
          ComputerName: computerName.trim(),
          Remarks: remarks.trim(),
          LocationCode: locationCode.trim(),
          TillAmount: Number(tillAmount.trim() || "0"),
          SettlementPrint: settlementPrint,
          TranDetailPrint: tranDetailPrint,
          ShowCompTotal: showCompTotal,
          PrintShortExcess: printShortExcess,
          XSalesPrint: xSalesPrint,
          CustDisplayRequired: custDisplayRequired,
          CusDisplayPortNo: custDisplayRequired ? cusDisplayPortNo : "",
          CustomerDisplayType: custDisplayRequired ? customerDisplayType : "",
          CashDrawerInterface: cashDrawerInterface,
          DrawerPortNo: cashDrawerInterface === "S" ? drawerPortNo : "",
          BarCodeRequired: barCodeRequired,
          BarCodePortNo: barCodeRequired ? barCodePortNo : "",
          BarcodeType: barCodeRequired ? barcodeType : "",
          PrinterRequired: printerRequired,
          PrinterType: printerType,
          PrinterName: printerRequired ? printerName.trim() : "",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Error in Save");
      }
      setToast({ type: "success", text: json.message || "Saved successfully." });
      handleClear();
      await loadData(searchText);
      setActiveTab("list");
    } catch (e: any) {
      setToast({ type: "error", text: e.message || "Error in Save" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (code: string) => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (!window.confirm(`Are you sure to delete: ${code}?`)) return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/api/terminal/${encodeURIComponent(code)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Error deleting terminal");
      }
      setToast({ type: "success", text: json.message || "Deleted Successfully." });
      await loadData(searchText);
    } catch (e: any) {
      setToast({ type: "error", text: e.message || "Error deleting terminal" });
    }
  };

  const readonlyStyle = { backgroundColor: theme.pageBg, borderColor: theme.border, color: "#475569" };

  return (
    <View style={[styles.root, { backgroundColor: theme.pageBg }]}>
      {toast ? (
        <View style={[styles.toast, toast.type === "error" ? styles.toastErr : styles.toastOk]}>
          <MaterialCommunityIcons
            name={toast.type === "error" ? "alert-circle-outline" : "check-circle-outline"}
            size={18}
            color={toast.type === "error" ? "#b91c1c" : "#15803d"}
          />
          <Text style={{ fontSize: 13, fontWeight: "600", color: toast.type === "error" ? "#991b1b" : "#166534", flex: 1 }}>
            {toast.text}
          </Text>
          <TouchableOpacity onPress={() => setToast(null)}>
            <MaterialCommunityIcons name="close" size={16} color="#64748b" />
          </TouchableOpacity>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.burgundy} />
          <Text style={{ marginTop: 8, color: "#64748b" }}>Loading terminals...</Text>
        </View>
      ) : activeTab === "list" ? (
        <View style={styles.card}>
          <View style={styles.searchRow}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1, maxWidth: 420 }}>
              <TextInput
                value={searchText}
                onChangeText={setSearchText}
                placeholder="Terminal Code, Terminal Name"
                onSubmitEditing={() => loadData(searchText)}
                style={[styles.input, { flex: 1, height: 30, fontSize: 12 }]}
              />
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: theme.burgundy, paddingVertical: 6 }]}
                onPress={() => loadData(searchText)}
              >
                <MaterialCommunityIcons name="magnify" size={15} color="#ffffff" />
                <Text style={styles.primaryBtnText}>Search</Text>
              </TouchableOpacity>
            </View>
          </View>

          {totalPages > 1 ? (
            <View style={styles.pagerRow}>
              <TouchableOpacity disabled={currentPage <= 1} onPress={() => setCurrentPage(1)}>
                <Text style={[styles.pagerBtn, { color: currentPage <= 1 ? "#cbd5e1" : theme.burgundy }]}>{"<<"}</Text>
              </TouchableOpacity>
              <TouchableOpacity disabled={currentPage <= 1} onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}>
                <Text style={[styles.pagerBtn, { color: currentPage <= 1 ? "#cbd5e1" : theme.burgundy }]}>{"<"}</Text>
              </TouchableOpacity>
              <TouchableOpacity disabled={currentPage >= totalPages} onPress={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}>
                <Text style={[styles.pagerBtn, { color: currentPage >= totalPages ? "#cbd5e1" : theme.burgundy }]}>{">"}</Text>
              </TouchableOpacity>
              <TouchableOpacity disabled={currentPage >= totalPages} onPress={() => setCurrentPage(totalPages)}>
                <Text style={[styles.pagerBtn, { color: currentPage >= totalPages ? "#cbd5e1" : theme.burgundy }]}>{">>"}</Text>
              </TouchableOpacity>
              <Text style={{ fontSize: 12, fontWeight: "700", color: theme.burgundyDark, marginLeft: 8 }}>
                {`Page ${currentPage} of ${totalPages}`}
              </Text>
            </View>
          ) : null}

          <View style={{ width: "100%" }}>
            <View style={[styles.tableHead, { backgroundColor: theme.burgundy }]}>
              {["Terminal Code", "Terminal Name", "Computer Name", "Till Amount", "Location Name", ""].map((h, i) => (
                <Text key={h || `col-${i}`} numberOfLines={1} style={[styles.thCell, { color: "#ffffff", textAlign: "center" }]}>
                  {h}
                </Text>
              ))}
            </View>
            {pagedTerminals.length === 0 ? (
              <Text style={{ padding: 20, textAlign: "center", color: "#64748b" }}>No Records Found</Text>
            ) : (
              pagedTerminals.map((t, idx) => (
                <View key={t.TerminalCode + idx} style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}>
                  <Text style={styles.tdCell}>{t.TerminalCode}</Text>
                  <Text style={[styles.tdCell, { fontWeight: "700" }]}>{t.TerminalName}</Text>
                  <Text style={styles.tdCell}>{t.ComputerName || "—"}</Text>
                  <Text style={styles.tdCell}>{t.TillAmount ?? "0"}</Text>
                  <Text style={styles.tdCell}>{t.LocationName || "—"}</Text>
                  <View style={[styles.tdCell, { flexDirection: "row", justifyContent: "center", gap: 6 }]}>
                    <TouchableOpacity style={[styles.editIconBtn, { backgroundColor: theme.blushBg }]} onPress={() => handleEditTerminal(t)}>
                      <MaterialCommunityIcons name="pencil-outline" size={15} color={theme.burgundy} />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.editIconBtn, { backgroundColor: "#fee2e2" }]} onPress={() => handleDelete(t.TerminalCode)}>
                      <MaterialCommunityIcons name="delete-outline" size={15} color="#dc2626" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 10 }}>
            <TouchableOpacity style={[styles.clearBtn, { paddingVertical: 6 }]} onPress={handleClear} disabled={saving}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: "#334155" }}>Clear</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.primaryBtn, { paddingVertical: 6, backgroundColor: theme.burgundy }]} onPress={handleSave} disabled={saving}>
              {saving ? <ActivityIndicator size="small" color="#ffffff" /> : <MaterialCommunityIcons name="content-save-outline" size={15} color="#ffffff" />}
              <Text style={styles.primaryBtnText}>{saving ? "Saving..." : "Save"}</Text>
            </TouchableOpacity>
          </View>

          {/* Main Details */}
          <View style={[styles.card, { padding: 0, overflow: "hidden", gap: 0 }]}>
            <View style={[styles.sectionHeader, { backgroundColor: theme.burgundy }]}>
              <MaterialCommunityIcons name="monitor" size={16} color="#ffffff" />
              <Text style={[styles.sectionTitle, { fontFamily }]}>Terminal Details</Text>
            </View>
            <View style={{ padding: 10, gap: 6 }}>
              <View style={styles.grid4}>
                <Field label="Terminal Code *" error={errors.terminalCode}>
                  <TextInput ref={termCodeRef} value={terminalCode} onChangeText={setTerminalCode} maxLength={10} editable={!isEditing} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => termNameRef.current?.focus()} style={[styles.input, isEditing && readonlyStyle]} />
                </Field>
                <Field label="Terminal Name *" error={errors.terminalName}>
                  <TextInput ref={termNameRef} value={terminalName} onChangeText={setTerminalName} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => compNameRef.current?.focus()} style={styles.input} />
                </Field>
                <Field label="Computer Name *" error={errors.computerName}>
                  <TextInput ref={compNameRef} value={computerName} onChangeText={setComputerName} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => remarksRef.current?.focus()} style={styles.input} />
                </Field>
                <Field label="Remarks">
                  <TextInput ref={remarksRef} value={remarks} onChangeText={setRemarks} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => tillRef.current?.focus()} style={styles.input} />
                </Field>
              </View>
            </View>
          </View>

          {/* POS Settings */}
          <View style={[styles.card, { padding: 0, overflow: "hidden", gap: 0 }]}>
            <View style={[styles.sectionHeader, { backgroundColor: theme.burgundy }]}>
              <MaterialCommunityIcons name="cash-register" size={16} color="#ffffff" />
              <Text style={[styles.sectionTitle, { fontFamily }]}>POS Settings</Text>
            </View>
            <View style={{ padding: 10, gap: 8 }}>
              <View style={styles.grid3}>
                <Field label="Location Name *" error={errors.locationCode}>
                  <CompactSelect
                    value={locationCode}
                    onChange={setLocationCode}
                    options={locations.map((l) => ({ value: String(l.LocationCode).trim(), label: l.LocationName }))}
                  />
                </Field>
                <Field label="Till Amount" error={errors.tillAmount}>
                  <TextInput ref={tillRef} value={tillAmount} onChangeText={setTillAmount} maxLength={9} keyboardType="decimal-pad" style={[styles.input, { textAlign: "right" }]} />
                </Field>
                <View style={{ flex: 1 }} />
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
                <CheckRow label="Settlement Print" value={settlementPrint} onChange={setSettlementPrint} theme={theme} />
                <CheckRow label="Transaction Detail Print" value={tranDetailPrint} onChange={setTranDetailPrint} theme={theme} />
                <CheckRow label="Show Computer Total" value={showCompTotal} onChange={setShowCompTotal} theme={theme} />
                <CheckRow label="Print Short/Excess" value={printShortExcess} onChange={setPrintShortExcess} theme={theme} />
                <CheckRow label="X Sales Report Print" value={xSalesPrint} onChange={setXSalesPrint} theme={theme} />
              </View>
            </View>
          </View>

          {/* Customer Display + Cash Drawer Interface */}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={[styles.card, { flex: 1, padding: 0, overflow: "hidden", gap: 0 }]}>
              <View style={[styles.sectionHeader, { backgroundColor: theme.burgundy }]}>
                <MaterialCommunityIcons name="television" size={16} color="#ffffff" />
                <Text style={[styles.sectionTitle, { fontFamily }]}>Customer Display</Text>
              </View>
              <View style={{ padding: 10, gap: 6 }}>
                <CheckRow
                  label="Display Attached"
                  value={custDisplayRequired}
                  onChange={(v) => {
                    setCustDisplayRequired(v);
                    if (!v) {
                      setCusDisplayPortNo("");
                      setCustomerDisplayType("");
                    }
                  }}
                  theme={theme}
                />
                <View style={styles.grid2}>
                  <Field label="Port">
                    <CompactSelect value={cusDisplayPortNo} onChange={setCusDisplayPortNo} options={COM_PORTS} disabled={!custDisplayRequired} />
                  </Field>
                  <Field label="Display Type">
                    <CompactSelect
                      value={customerDisplayType}
                      onChange={setCustomerDisplayType}
                      options={customerDisplays.map((d) => ({ value: String(d.ID), label: d.CustomerDisplay }))}
                      disabled={!custDisplayRequired}
                    />
                  </Field>
                </View>
              </View>
            </View>

            <View style={[styles.card, { flex: 1, padding: 0, overflow: "hidden", gap: 0 }]}>
              <View style={[styles.sectionHeader, { backgroundColor: theme.burgundy }]}>
                <MaterialCommunityIcons name="cash" size={16} color="#ffffff" />
                <Text style={[styles.sectionTitle, { fontFamily }]}>Cash Drawer Interface</Text>
              </View>
              <View style={{ padding: 10, gap: 6 }}>
                <View style={{ flexDirection: "row", gap: 16 }}>
                  <RadioOption
                    label="Printer"
                    selected={cashDrawerInterface === "P"}
                    onPress={() => {
                      setCashDrawerInterface("P");
                      setDrawerPortNo("");
                    }}
                    theme={theme}
                  />
                  <RadioOption
                    label="Serial"
                    selected={cashDrawerInterface === "S"}
                    onPress={() => setCashDrawerInterface("S")}
                    theme={theme}
                  />
                </View>
                <Field label="Port" error={errors.drawerPortNo}>
                  <CompactSelect value={drawerPortNo} onChange={setDrawerPortNo} options={COM_PORTS} disabled={cashDrawerInterface !== "S"} />
                </Field>
              </View>
            </View>
          </View>

          {/* BarCode + Printer */}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={[styles.card, { flex: 1, padding: 0, overflow: "hidden", gap: 0 }]}>
              <View style={[styles.sectionHeader, { backgroundColor: theme.burgundy }]}>
                <MaterialCommunityIcons name="barcode-scan" size={16} color="#ffffff" />
                <Text style={[styles.sectionTitle, { fontFamily }]}>BarCode</Text>
              </View>
              <View style={{ padding: 10, gap: 6 }}>
                <CheckRow
                  label="BarCode Printer"
                  value={barCodeRequired}
                  onChange={(v) => {
                    setBarCodeRequired(v);
                    if (!v) {
                      setBarCodePortNo("");
                      setBarcodeType("");
                    }
                  }}
                  theme={theme}
                />
                <View style={styles.grid2}>
                  <Field label="Port">
                    <CompactSelect value={barCodePortNo} onChange={setBarCodePortNo} options={COM_PORTS} disabled={!barCodeRequired} />
                  </Field>
                  <Field label="Type">
                    <CompactSelect
                      value={barcodeType}
                      onChange={setBarcodeType}
                      options={barcodeTypes.map((b) => ({ value: String(b.ID), label: b.BarCodeType }))}
                      disabled={!barCodeRequired}
                    />
                  </Field>
                </View>
              </View>
            </View>

            <View style={[styles.card, { flex: 1, padding: 0, overflow: "hidden", gap: 0 }]}>
              <View style={[styles.sectionHeader, { backgroundColor: theme.burgundy }]}>
                <MaterialCommunityIcons name="printer-outline" size={16} color="#ffffff" />
                <Text style={[styles.sectionTitle, { fontFamily }]}>Printer</Text>
              </View>
              <View style={{ padding: 10, gap: 6 }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                  <CheckRow
                    label="Printer Attached"
                    value={printerRequired}
                    onChange={(v) => {
                      setPrinterRequired(v);
                      if (!v) setPrinterName("");
                    }}
                    theme={theme}
                  />
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <Text style={styles.fieldLabel}>Printer Type</Text>
                    <RadioOption label="USB" selected={printerType === "USB:"} onPress={() => printerRequired && setPrinterType("USB:")} theme={theme} disabled={!printerRequired} />
                    <RadioOption label="LPT1" selected={printerType === "LPT1:"} onPress={() => printerRequired && setPrinterType("LPT1:")} theme={theme} disabled={!printerRequired} />
                  </View>
                </View>
                <Field label="Printer Name">
                  <TextInput ref={printerNameRef} value={printerName} onChangeText={setPrinterName} editable={printerRequired} style={[styles.input, !printerRequired && readonlyStyle]} />
                </Field>
              </View>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

function CheckRow({ label, value, onChange, theme }: { label: string; value: boolean; onChange: (v: boolean) => void; theme: any }) {
  return (
    <TouchableOpacity style={{ flexDirection: "row", alignItems: "center", gap: 6 }} onPress={() => onChange(!value)}>
      <MaterialCommunityIcons
        name={value ? "checkbox-marked" : "checkbox-blank-outline"}
        size={18}
        color={value ? theme.burgundy : "#64748b"}
      />
      <Text style={{ fontSize: 12, fontWeight: "700", color: "#334155" }}>{label}</Text>
    </TouchableOpacity>
  );
}

function RadioOption({ label, selected, onPress, theme, disabled }: { label: string; selected: boolean; onPress: () => void; theme: any; disabled?: boolean }) {
  return (
    <TouchableOpacity style={{ flexDirection: "row", alignItems: "center", gap: 5, opacity: disabled ? 0.5 : 1 }} onPress={onPress} disabled={disabled}>
      <MaterialCommunityIcons name={selected ? "radiobox-marked" : "radiobox-blank"} size={16} color={selected ? theme.burgundy : "#64748b"} />
      <Text style={{ fontSize: 12, fontWeight: "700", color: "#334155" }}>{label}</Text>
    </TouchableOpacity>
  );
}

function CompactSelect({
  value,
  onChange,
  options,
  disabled,
}: {
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
}) {
  if (Platform.OS === "web") {
    return (
      <select
        value={value}
        disabled={disabled}
        onChange={(e: any) => onChange(e.target.value)}
        style={{
          height: 22,
          borderRadius: 5,
          border: "1px solid #cbd5e1",
          padding: "0 6px",
          fontSize: 11,
          color: "#0f172a",
          backgroundColor: disabled ? "#f1f5f9" : "#ffffff",
          width: "100%",
        }}
      >
        <option value="">----select----</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }
  return (
    <View style={styles.chipRow}>
      {options.map((o) => (
        <TouchableOpacity key={o.value} disabled={disabled} onPress={() => onChange(o.value)} style={[styles.chip, value === o.value && styles.chipActive]}>
          <Text style={[styles.chipText, value === o.value && styles.chipTextActive]}>{o.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Text style={[styles.fieldLabel, { width: 112 }]}>{label}</Text>
        <View style={{ flex: 1 }}>{children}</View>
      </View>
      {error ? <Text style={{ fontSize: 10, color: "#dc2626", marginLeft: 118, marginTop: 1 }}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 10, gap: 6 },
  centerBox: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  toast: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  toastOk: { backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" },
  toastErr: { backgroundColor: "#fef2f2", borderColor: "#fecaca" },
  card: { backgroundColor: "#ffffff", borderRadius: 10, borderWidth: 1, borderColor: "#e2e8f0", padding: 10, gap: 8 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 5 },
  sectionTitle: { fontSize: 13, fontWeight: "800", color: "#ffffff" },
  searchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" },
  pagerRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 2 },
  pagerBtn: { fontSize: 14, fontWeight: "800", paddingHorizontal: 4 },
  tableHead: { flexDirection: "row", paddingVertical: 7, paddingHorizontal: 6, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  thCell: { flex: 1, fontSize: 11, fontWeight: "800" },
  tableRow: { flexDirection: "row", alignItems: "center", paddingVertical: 6, paddingHorizontal: 6, borderBottomWidth: 1, borderBottomColor: "#f1f5f9" },
  tableRowAlt: { backgroundColor: "#f8fafc" },
  tdCell: { flex: 1, fontSize: 11, color: "#0f172a", textAlign: "center" },
  editIconBtn: { padding: 5, borderRadius: 6 },
  grid2: { flexDirection: "row", gap: 8 },
  grid3: { flexDirection: "row", gap: 8 },
  grid4: { flexDirection: "row", gap: 8 },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: "#334155" },
  input: { height: 22, borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 5, paddingHorizontal: 6, fontSize: 11, color: "#0f172a", backgroundColor: "#ffffff" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  chip: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: "#cbd5e1", backgroundColor: "#ffffff" },
  chipActive: { backgroundColor: "#7c1d3a", borderColor: "#7c1d3a" },
  chipText: { fontSize: 11, color: "#334155", fontWeight: "600" },
  chipTextActive: { color: "#ffffff" },
  primaryBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8 },
  primaryBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
  clearBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: "#cbd5e1", backgroundColor: "#ffffff" },
});
