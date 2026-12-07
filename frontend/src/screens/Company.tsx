// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: src/screens/Company.tsx
// Description: Unipro ERP Company Master screen with List View, Add/Modify,
//              Bill Messages, Company Logo upload, and Email configuration.
// Tables Used:
//   - dbo.tblMaCompany (CompanyCode, CompanyName, CompanyShortCode, Address1-3,
//     Country, PostalCode, Phone, Fax, Email, URL, LocationCode, MainLocationCode,
//     BizRegNo, TaxRegNo, TaxType, PurchaseTaxType, SalesTaxType, POSTaxType,
//     TaxPerc, Server, DisplayName, FromEmailId, Password, SSL, Port, EODDate,
//     DisplayMessage1-2, Remarks, MaxDiscountAllowed, MaxPriceChangeAllowed, CompanyLogo)
//   - dbo.tblMaLocation (LocationCode, LocationName) -> Location dropdowns
//   - dbo.tblMaTax (ID/TaxCode, TaxType/TaxName) -> Tax Type dropdowns
//   - dbo.tblReceiptPrintMessage (MessageText) -> Bill Messages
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

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000";

interface CompanyRecord {
  CompanyCode: string;
  CompanyName: string;
  CompanyShortCode: string;
  Address1?: string;
  Address2?: string;
  Address3?: string;
  Country?: string;
  PostalCode?: string;
  Phone?: string;
  Fax?: string;
  Email?: string;
  URL?: string;
  LocationCode?: string;
  LocationName?: string;
  MainLocationCode?: string;
  BizRegNo?: string;
  TaxRegNo?: string;
  TaxType?: string;
  PurchaseTaxType?: string;
  SalesTaxType?: string;
  POSTaxType?: string;
  TaxPerc1?: number | string;
  Server?: string;
  DisplayName?: string;
  FromEmailId?: string;
  Password?: string;
  SSL?: string;
  Port?: string;
  EODDate1?: string;
  DisplayMessage1?: string;
  DisplayMessage2?: string;
  Remarks?: string;
  MaxDiscountAllowed?: string;
  MaxPriceChangeAllowed?: string;
}

interface LocationOption {
  LocationCode: string;
  LocationName: string;
}

interface TaxTypeOption {
  ID: number | string;
  TaxType: string;
}

interface Props {
  token: string;
  activeTab?: "list" | "form";
  onTabChange?: (tab: "list" | "form") => void;
  theme?: any;
  fontFamily?: string;
  canAdd?: boolean;
  canUpdate?: boolean;
  isMainLocation?: boolean;
  onBackHome: () => void;
}

const EMAIL_REGEX = /^([\w.\-]+)@([\w\-]+)((\.(\w){2,3})+)$/;
const ALPHANUM_REGEX = /^[a-zA-Z0-9]+$/;
const PHONE_FAX_POSTAL_REGEX = /^[a-zA-Z0-9\s\-&]+$/;
const DECIMAL_REGEX = /^\d+(\.\d+)?$/;

function mapTaxCode(val: string): string {
  const v = String(val || "").trim();
  if (v === "1") return "I";
  if (v === "2") return "E";
  if (v === "3") return "Z";
  return v || "Z";
}

export function CompanyMasterScreen({
  token,
  activeTab: controlledTab,
  onTabChange,
  theme: propTheme,
  fontFamily,
  canAdd = true,
  canUpdate = true,
  isMainLocation = true,
  onBackHome,
}: Props) {
  const theme = propTheme || {
    burgundy: "#7a0e3b",
    burgundyDark: "#5b092b",
    blushBg: "#fff1f5",
    border: "#f1d5df",
    pageBg: "#fff8fa",
  };
  const [internalTab, setInternalTab] = useState<"list" | "form">("list");
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab: "list" | "form") => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [companies, setCompanies] = useState<CompanyRecord[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [taxTypes, setTaxTypes] = useState<TaxTypeOption[]>([]);
  const [billMessages, setBillMessages] = useState<string[]>([]);
  const [newBillMsg, setNewBillMsg] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  // Form fields
  const [companyCode, setCompanyCode] = useState("");
  const [companyShortCode, setCompanyShortCode] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [address1, setAddress1] = useState("");
  const [address2, setAddress2] = useState("");
  const [address3, setAddress3] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("");
  const [phone, setPhone] = useState("");
  const [fax, setFax] = useState("");
  const [email, setEmail] = useState("");
  const [url, setUrl] = useState("");
  const [locationCode, setLocationCode] = useState("");
  const [mainLocationCode, setMainLocationCode] = useState("");
  const [maxPriceChange, setMaxPriceChange] = useState("0");
  const [maxDiscount, setMaxDiscount] = useState("0");
  const [bizRegNo, setBizRegNo] = useState("");
  const [taxRegNo, setTaxRegNo] = useState("");
  const [posTaxType, setPosTaxType] = useState("Z");
  const [purchaseTaxType, setPurchaseTaxType] = useState("Z");
  const [salesTaxType, setSalesTaxType] = useState("Z");
  const [taxPerc, setTaxPerc] = useState("");
  const [remarks, setRemarks] = useState("");
  const [displayMsg1, setDisplayMsg1] = useState("");
  const [displayMsg2, setDisplayMsg2] = useState("");
  const [lastEodDate, setLastEodDate] = useState("");
  const [logoBase64, setLogoBase64] = useState("");
  const [logoName, setLogoName] = useState("");

  // Email configuration
  const [server, setServer] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [fromEmailId, setFromEmailId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [port, setPort] = useState("");
  const [ssl, setSsl] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const compCodeRef = useRef<any>(null);
  const compShortRef = useRef<any>(null);
  const compNameRef = useRef<any>(null);
  const emailRef = useRef<any>(null);
  const fromEmailRef = useRef<any>(null);
  const taxPercRef = useRef<any>(null);
  const address1Ref = useRef<any>(null);
  const address2Ref = useRef<any>(null);
  const address3Ref = useRef<any>(null);
  const postalCodeRef = useRef<any>(null);
  const countryRef = useRef<any>(null);
  const phoneRef = useRef<any>(null);
  const faxRef = useRef<any>(null);
  const urlRef = useRef<any>(null);
  const maxPriceChangeRef = useRef<any>(null);
  const maxDiscountRef = useRef<any>(null);
  const bizRegNoRef = useRef<any>(null);
  const taxRegNoRef = useRef<any>(null);
  const displayMsg1Ref = useRef<any>(null);
  const displayMsg2Ref = useRef<any>(null);
  const remarksRef = useRef<any>(null);
  const serverRef = useRef<any>(null);
  const displayNameRef = useRef<any>(null);
  const portRef = useRef<any>(null);
  const passwordRef = useRef<any>(null);
  const confirmPasswordRef = useRef<any>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/company`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load company data");
      }
      setCompanies(json.companies || []);
      setLocations(json.locations || []);
      setTaxTypes(json.taxTypes || []);
      setBillMessages(json.billMessages || []);
    } catch (e: any) {
      setToast({ type: "error", text: e.message || "Failed to load company data" });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const handleClear = () => {
    setIsEditing(false);
    setCompanyCode("");
    setCompanyShortCode("");
    setCompanyName("");
    setAddress1("");
    setAddress2("");
    setAddress3("");
    setPostalCode("");
    setCountry("");
    setPhone("");
    setFax("");
    setEmail("");
    setUrl("");
    setLocationCode("");
    setMainLocationCode("");
    setMaxPriceChange("0");
    setMaxDiscount("0");
    setBizRegNo("");
    setTaxRegNo("");
    setPosTaxType("Z");
    setPurchaseTaxType("Z");
    setSalesTaxType("Z");
    setTaxPerc("");
    setRemarks("");
    setDisplayMsg1("");
    setDisplayMsg2("");
    setLastEodDate("");
    setLogoBase64("");
    setLogoName("");
    setServer("");
    setDisplayName("");
    setFromEmailId("");
    setPassword("");
    setConfirmPassword("");
    setPort("");
    setSsl(false);
    setErrors({});
  };

  const handleEditCompany = (c: CompanyRecord) => {
    setIsEditing(true);
    setCompanyCode(c.CompanyCode || "");
    setCompanyShortCode(c.CompanyShortCode || "");
    setCompanyName(c.CompanyName || "");
    setAddress1(c.Address1 || "");
    setAddress2(c.Address2 || "");
    setAddress3(c.Address3 || "");
    setPostalCode(c.PostalCode || "");
    setCountry(c.Country || "");
    setPhone(c.Phone || "");
    setFax(c.Fax || "");
    setEmail(c.Email || "");
    setUrl(c.URL || "");
    setLocationCode(c.LocationCode || "");
    setMainLocationCode(c.MainLocationCode || "");
    setMaxPriceChange(String(c.MaxPriceChangeAllowed ?? "0"));
    setMaxDiscount(String(c.MaxDiscountAllowed ?? "0"));
    setBizRegNo(c.BizRegNo || "");
    setTaxRegNo(c.TaxRegNo || "");
    setPosTaxType(mapTaxCode(c.POSTaxType || "Z"));
    setPurchaseTaxType(mapTaxCode(c.PurchaseTaxType || "Z"));
    setSalesTaxType(mapTaxCode(c.SalesTaxType || "Z"));
    setTaxPerc(c.TaxPerc1 !== undefined && c.TaxPerc1 !== null ? String(c.TaxPerc1) : "");
    setRemarks(c.Remarks || "");
    setDisplayMsg1(c.DisplayMessage1 || "");
    setDisplayMsg2(c.DisplayMessage2 || "");
    setLastEodDate(c.EODDate1 || "");
    setServer(c.Server || "");
    setDisplayName(c.DisplayName || "");
    setFromEmailId(c.FromEmailId || "");
    setPassword(c.Password || "");
    setConfirmPassword(c.Password || "");
    setPort(c.Port !== undefined && c.Port !== null ? String(c.Port) : "");
    setSsl(c.SSL === "1");
    setErrors({});
    setActiveTab("form");
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!companyCode.trim()) next.companyCode = "Enter Company Code";
    if (!companyShortCode.trim()) next.companyShortCode = "Enter Company Short Code";
    if (!companyName.trim()) next.companyName = "Enter Company Name";
    if (!locationCode.trim()) next.locationCode = "Select Location Name";
    if (!purchaseTaxType.trim()) next.purchaseTaxType = "Select Purchase Tax Type";
    if (!salesTaxType.trim()) next.salesTaxType = "Select Sales Tax Type";
    if (!taxPerc.trim()) {
      next.taxPerc = "Enter Tax Perc";
    } else if (!DECIMAL_REGEX.test(taxPerc.trim())) {
      next.taxPerc = "Enter valid decimal Tax Percentage";
    }

    if (companies.length > 0 && String(companies[0].CompanyCode || "").trim() !== companyCode.trim()) {
      next.companyCode = "Cannot create more than one company. Please contact system administrator.";
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      next.email = "Please provide a valid email address";
    }
    if (!EMAIL_REGEX.test(fromEmailId.trim())) {
      next.fromEmailId = "Please provide a valid From Email Id";
    }
    if (password !== confirmPassword) {
      next.confirmPassword = "Password & Confirm Password doesn't match";
    }
    if (bizRegNo.trim() && !ALPHANUM_REGEX.test(bizRegNo.trim())) {
      next.bizRegNo = "Only AlphaNumeric characters allowed in Biz Reg No";
    }
    if (taxRegNo.trim() && !ALPHANUM_REGEX.test(taxRegNo.trim())) {
      next.taxRegNo = "Only AlphaNumeric characters allowed in Tax Reg No";
    }
    if (phone.trim() && !PHONE_FAX_POSTAL_REGEX.test(phone.trim())) {
      next.phone = "Only AlphaNumeric, Space, - and & allowed in Phone";
    }
    if (fax.trim() && !PHONE_FAX_POSTAL_REGEX.test(fax.trim())) {
      next.fax = "Only AlphaNumeric, Space, - and & allowed in Fax";
    }
    if (postalCode.trim() && !PHONE_FAX_POSTAL_REGEX.test(postalCode.trim())) {
      next.postalCode = "Only AlphaNumeric, Space, - and & allowed in Postal Code";
    }
    const portStr = String(port ?? "").trim();
    if (portStr && !/^\d+$/.test(portStr)) {
      next.port = "Port must be numeric";
    }

    setErrors(next);
    if (Object.keys(next).length > 0) {
      if (next.companyCode) compCodeRef.current?.focus();
      else if (next.companyShortCode) compShortRef.current?.focus();
      else if (next.companyName) compNameRef.current?.focus();
      else if (next.email) emailRef.current?.focus();
      else if (next.taxPerc) taxPercRef.current?.focus();
      else if (next.fromEmailId) fromEmailRef.current?.focus();
      setToast({ type: "error", text: Object.values(next)[0] });
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    setToast(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/company`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          CompanyCode: companyCode.trim(),
          CompanyName: companyName.trim(),
          CompanyShortCode: companyShortCode.trim(),
          Address1: address1.trim(),
          Address2: address2.trim(),
          Address3: address3.trim(),
          Country: country.trim(),
          PostalCode: postalCode.trim(),
          Phone: phone.trim(),
          Fax: fax.trim(),
          Email: email.trim(),
          URL: url.trim(),
          LocationCode: locationCode,
          MainLocationCode: mainLocationCode,
          BizRegNo: bizRegNo.trim(),
          TaxRegNo: taxRegNo.trim(),
          POSTaxType: mapTaxCode(posTaxType),
          PurchaseTaxType: mapTaxCode(purchaseTaxType),
          SalesTaxType: mapTaxCode(salesTaxType),
          TaxPerc: Number(taxPerc),
          Server: server.trim(),
          DisplayName: displayName.trim(),
          FromEmailId: fromEmailId.trim(),
          Password: password,
          SSL: ssl,
          Port: String(port ?? "").trim(),
          DisplayMessage1: displayMsg1.trim(),
          DisplayMessage2: displayMsg2.trim(),
          Remarks: remarks.trim(),
          MaxDiscountAllowed: maxDiscount.trim() || "0",
          MaxPriceChangeAllowed: maxPriceChange.trim() || "0",
          CompanyLogoBase64: logoBase64 || undefined,
          billMessages,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to save company");
      }
      setToast({ type: "success", text: json.message || "Company details saved successfully." });
      await loadData();
      setActiveTab("list");
    } catch (e: any) {
      setToast({ type: "error", text: e.message || "Failed to save company" });
    } finally {
      setSaving(false);
    }
  };

  const handlePickLogo = () => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/jpg";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        setToast({ type: "error", text: "Logo file size must be under 2 MB." });
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setLogoBase64(String(reader.result || ""));
        setLogoName(file.name);
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.CompanyCode.toLowerCase().includes(q) ||
        c.CompanyName.toLowerCase().includes(q) ||
        (c.LocationName || "").toLowerCase().includes(q)
    );
  }, [companies, search]);

  const canSave = isMainLocation && (isEditing ? canUpdate : canAdd);

  return (
    <View style={[styles.container, { backgroundColor: theme.pageBg }, fontFamily ? ({ "--app-font": fontFamily } as any) : null]}>
      {/* Top Bar (only when not controlled by header) */}
      {!controlledTab ? (
        <View style={[styles.headerBar, { justifyContent: "flex-start" }]}>
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === "list" && styles.tabBtnActive]}
              onPress={() => setActiveTab("list")}
            >
              <Text style={[styles.tabText, activeTab === "list" && styles.tabTextActive]}>
                List View
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === "form" && styles.tabBtnActive]}
              onPress={() => {
                if (!isEditing && companies.length === 0) handleClear();
                setActiveTab("form");
              }}
            >
              <Text style={[styles.tabText, activeTab === "form" && styles.tabTextActive]}>
                Add / Modify
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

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
          <ActivityIndicator size="large" color="#1d4ed8" />
          <Text style={{ marginTop: 8, color: "#64748b" }}>Loading company data...</Text>
        </View>
      ) : activeTab === "list" ? (
        <View style={styles.card}>
          <View style={styles.searchRow}>
            {canAdd && companies.length === 0 ? (
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  handleClear();
                  setActiveTab("form");
                }}
              >
                <MaterialCommunityIcons name="plus" size={16} color="#ffffff" />
                <Text style={styles.primaryBtnText}>Add Company</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={{ width: "100%" }}>
            <View style={[styles.tableHead, { backgroundColor: theme.burgundy, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }]}>
              {["Code", "Name", "Loc Name", "Loc Code", "Biz Reg", "Tax Reg", "Tax", "Pur Tax", "Sales Tax", "Tax %", "Short", ""].map((h, i) => (
                <Text key={h || `col-${i}`} numberOfLines={1} style={[styles.thCell, { color: "#ffffff", textAlign: "center" }]}>
                  {h}
                </Text>
              ))}
            </View>
            {filteredCompanies.length === 0 ? (
              <Text style={{ padding: 20, textAlign: "center", color: "#64748b" }}>
                No company records found.
              </Text>
            ) : (
              filteredCompanies.map((c, idx) => (
                <View key={c.CompanyCode + idx} style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}>
                  <Text style={styles.tdCell}>{c.CompanyCode}</Text>
                  <Text style={[styles.tdCell, { fontWeight: "700" }]}>{c.CompanyName}</Text>
                  <Text style={styles.tdCell}>{c.LocationName || c.LocationCode}</Text>
                  <Text style={styles.tdCell}>{c.LocationCode}</Text>
                  <Text style={styles.tdCell}>{c.BizRegNo || "—"}</Text>
                  <Text style={styles.tdCell}>{c.TaxRegNo || "—"}</Text>
                  <Text style={styles.tdCell}>{c.TaxType || "—"}</Text>
                  <Text style={styles.tdCell}>{c.PurchaseTaxType}</Text>
                  <Text style={styles.tdCell}>{c.SalesTaxType}</Text>
                  <Text style={styles.tdCell}>{c.TaxPerc1 ?? "0"}%</Text>
                  <Text style={styles.tdCell}>{c.CompanyShortCode}</Text>
                  <View style={[styles.tdCell, { alignItems: "center" }]}>
                    {canUpdate ? (
                      <TouchableOpacity style={[styles.editIconBtn, { backgroundColor: theme.blushBg, alignSelf: "center" }]} onPress={() => handleEditCompany(c)}>
                        <MaterialCommunityIcons name="pencil-outline" size={16} color={theme.burgundy} />
                      </TouchableOpacity>
                    ) : (
                      <Text style={{ color: "#94a3b8", fontSize: 11 }}>—</Text>
                    )}
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, justifyContent: "space-between", gap: 6 }}>
          <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
            <TouchableOpacity style={[styles.clearBtn, { paddingVertical: 6 }]} onPress={handleClear} disabled={saving}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: "#334155" }}>Clear</Text>
            </TouchableOpacity>
            {canSave ? (
              <TouchableOpacity style={[styles.primaryBtn, { paddingVertical: 6, backgroundColor: theme.burgundy }]} onPress={handleSave} disabled={saving}>
                {saving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <MaterialCommunityIcons name="content-save-outline" size={15} color="#ffffff" />
                )}
                <Text style={styles.primaryBtnText}>{saving ? "Saving..." : "Save"}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <View style={{ flex: 1, flexDirection: "column", gap: 10 }}>
            {/* Top: Company, Location, Tax & Additional Details */}
            <View style={[styles.card, { width: "100%", padding: 0, overflow: "hidden", gap: 0 }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: theme.burgundy, paddingHorizontal: 12, paddingVertical: 7 }}>
                <MaterialCommunityIcons name="office-building-outline" size={16} color="#ffffff" />
                <Text style={{ fontSize: 13, fontWeight: "800", color: "#ffffff" }}>Company Details</Text>
              </View>
              <View style={{ flex: 1, padding: 8, gap: 4, justifyContent: "space-between" }}>
                <View style={styles.grid2}>
                  <Field label="Company Code *" error={errors.companyCode}>
                    <TextInput ref={compCodeRef} value={companyCode} onChangeText={setCompanyCode} maxLength={10} editable={!isEditing} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => compShortRef.current?.focus()} style={[styles.input, isEditing && { backgroundColor: theme.pageBg, borderColor: theme.border, color: "#475569" }]} />
                  </Field>
                  <Field label="Company Short Code *" error={errors.companyShortCode}>
                    <TextInput ref={compShortRef} value={companyShortCode} onChangeText={setCompanyShortCode} maxLength={10} editable={!isEditing} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => compNameRef.current?.focus()} style={[styles.input, isEditing && { backgroundColor: theme.pageBg, borderColor: theme.border, color: "#475569" }]} />
                  </Field>
                  <Field label="Company Name *" error={errors.companyName}>
                    <TextInput ref={compNameRef} value={companyName} onChangeText={setCompanyName} maxLength={50} editable={!isEditing} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => address1Ref.current?.focus()} style={[styles.input, isEditing && { backgroundColor: theme.pageBg, borderColor: theme.border, color: "#475569" }]} />
                  </Field>
                </View>
                <View style={styles.grid2}>
                  <Field label="Address 1">
                    <TextInput ref={address1Ref} value={address1} onChangeText={setAddress1} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => address2Ref.current?.focus()} style={styles.input} />
                  </Field>
                  <Field label="Address 2">
                    <TextInput ref={address2Ref} value={address2} onChangeText={setAddress2} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => address3Ref.current?.focus()} style={styles.input} />
                  </Field>
                  <Field label="Address 3">
                    <TextInput ref={address3Ref} value={address3} onChangeText={setAddress3} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => postalCodeRef.current?.focus()} style={styles.input} />
                  </Field>
                </View>
                <View style={styles.grid2}>
                  <Field label="Postal Code" error={errors.postalCode}>
                    <TextInput ref={postalCodeRef} value={postalCode} onChangeText={setPostalCode} maxLength={20} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => countryRef.current?.focus()} style={styles.input} />
                  </Field>
                  <Field label="Country">
                    <TextInput ref={countryRef} value={country} onChangeText={setCountry} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => phoneRef.current?.focus()} style={styles.input} />
                  </Field>
                  <Field label="Phone" error={errors.phone}>
                    <TextInput ref={phoneRef} value={phone} onChangeText={setPhone} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => faxRef.current?.focus()} style={styles.input} />
                  </Field>
                </View>
                <View style={styles.grid2}>
                  <Field label="Fax" error={errors.fax}>
                    <TextInput ref={faxRef} value={fax} onChangeText={setFax} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => emailRef.current?.focus()} style={styles.input} />
                  </Field>
                  <Field label="Email" error={errors.email}>
                    <TextInput ref={emailRef} value={email} onChangeText={setEmail} maxLength={50} keyboardType="email-address" returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => urlRef.current?.focus()} style={styles.input} />
                  </Field>
                  <Field label="Website URL">
                    <TextInput ref={urlRef} value={url} onChangeText={setUrl} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => bizRegNoRef.current?.focus()} style={styles.input} />
                  </Field>
                </View>
                <View style={styles.grid2}>
                  <Field label="Location Name *" error={errors.locationCode}>
                    <View style={styles.chipRow}>
                      {locations.map((loc) => (
                        <TouchableOpacity key={loc.LocationCode} disabled={isEditing} onPress={() => setLocationCode(loc.LocationCode)} style={[styles.chip, locationCode === loc.LocationCode && styles.chipActive, isEditing && { opacity: 0.65 }]}>
                          <Text style={[styles.chipText, locationCode === loc.LocationCode && styles.chipTextActive]}>{loc.LocationName}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </Field>
                  <Field label="Main Location">
                    <View style={styles.chipRow}>
                      {locations.map((loc) => (
                        <TouchableOpacity key={loc.LocationCode} disabled={isEditing} onPress={() => setMainLocationCode(loc.LocationCode)} style={[styles.chip, mainLocationCode === loc.LocationCode && styles.chipActive, isEditing && { opacity: 0.65 }]}>
                          <Text style={[styles.chipText, mainLocationCode === loc.LocationCode && styles.chipTextActive]}>{loc.LocationName}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </Field>
                  <View style={{ flex: 1 }} />
                </View>
                <View style={styles.grid2}>
                  <Field label="Max Price Change">
                    <TextInput ref={maxPriceChangeRef} value={maxPriceChange} onChangeText={setMaxPriceChange} maxLength={2} keyboardType="numeric" editable={false} style={[styles.input, { backgroundColor: theme.pageBg, borderColor: theme.border, color: "#475569" }]} />
                  </Field>
                  <Field label="Max Discount">
                    <TextInput ref={maxDiscountRef} value={maxDiscount} onChangeText={setMaxDiscount} maxLength={2} keyboardType="numeric" editable={false} style={[styles.input, { backgroundColor: theme.pageBg, borderColor: theme.border, color: "#475569" }]} />
                  </Field>
                  <View style={{ flex: 1 }} />
                </View>
                <View style={styles.grid2}>
                  <Field label="Biz Reg No" error={errors.bizRegNo}>
                    <TextInput ref={bizRegNoRef} value={bizRegNo} onChangeText={setBizRegNo} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => taxRegNoRef.current?.focus()} style={styles.input} />
                  </Field>
                  <Field label="Tax Reg No" error={errors.taxRegNo}>
                    <TextInput ref={taxRegNoRef} value={taxRegNo} onChangeText={setTaxRegNo} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => taxPercRef.current?.focus()} style={styles.input} />
                  </Field>
                  <Field label="Tax Perc *" error={errors.taxPerc}>
                    <TextInput ref={taxPercRef} value={taxPerc} onChangeText={setTaxPerc} maxLength={5} keyboardType="decimal-pad" returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => displayMsg1Ref.current?.focus()} style={styles.input} />
                  </Field>
                </View>
                <View style={styles.grid2}>
                  <Field label="POS Tax Type">
                    <CompactSelect
                      value={posTaxType}
                      onChange={setPosTaxType}
                      options={taxTypes.map((t) => ({ value: mapTaxCode(String(t.ID)), label: t.TaxType }))}
                    />
                  </Field>
                  <Field label="Purchase Tax Type *" error={errors.purchaseTaxType}>
                    <CompactSelect
                      value={purchaseTaxType}
                      onChange={setPurchaseTaxType}
                      options={taxTypes.map((t) => ({ value: mapTaxCode(String(t.ID)), label: t.TaxType }))}
                    />
                  </Field>
                  <Field label="Sales Tax Type *" error={errors.salesTaxType}>
                    <CompactSelect
                      value={salesTaxType}
                      onChange={setSalesTaxType}
                      options={taxTypes.map((t) => ({ value: mapTaxCode(String(t.ID)), label: t.TaxType }))}
                    />
                  </Field>
                </View>
                <View style={styles.grid2}>
                  <Field label="Display Message 1">
                    <TextInput ref={displayMsg1Ref} value={displayMsg1} onChangeText={setDisplayMsg1} maxLength={20} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => displayMsg2Ref.current?.focus()} style={styles.input} />
                  </Field>
                  <Field label="Display Message 2">
                    <TextInput ref={displayMsg2Ref} value={displayMsg2} onChangeText={setDisplayMsg2} maxLength={20} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => remarksRef.current?.focus()} style={styles.input} />
                  </Field>
                  <Field label="Remarks">
                    <TextInput ref={remarksRef} value={remarks} onChangeText={setRemarks} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => serverRef.current?.focus()} style={styles.input} />
                  </Field>
                </View>
                <View style={styles.grid2}>
                  <Field label="Company Logo">
                    <TouchableOpacity style={[styles.uploadBtn, { height: 24, backgroundColor: theme.blushBg, borderColor: theme.burgundy }]} onPress={handlePickLogo}>
                      <MaterialCommunityIcons name="upload" size={14} color={theme.burgundy} />
                      <Text style={{ fontSize: 11, fontWeight: "700", color: theme.burgundy }} numberOfLines={1}>
                        {logoName || "Choose Logo (PNG/JPG)"}
                      </Text>
                    </TouchableOpacity>
                  </Field>
                  <Field label="Last EOD Date">
                    <TextInput value={lastEodDate || "—"} editable={false} style={[styles.input, { backgroundColor: theme.pageBg, borderColor: theme.border, color: "#475569" }]} />
                  </Field>
                  <View style={{ flex: 1 }} />
                </View>
              </View>
            </View>

            {/* Bottom Row: Bill Messages (Left) + Configure Email (Right) */}
            <View style={{ flex: 1, flexDirection: "row", gap: 10 }}>
              <View style={[styles.card, { flex: 1, padding: 0, overflow: "hidden", gap: 0 }]}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: theme.burgundy, paddingHorizontal: 12, paddingVertical: 7 }}>
                  <MaterialCommunityIcons name="receipt-text-outline" size={16} color="#ffffff" />
                  <Text style={{ fontSize: 13, fontWeight: "800", color: "#ffffff" }}>Bill Messages</Text>
                </View>
                <View style={{ flex: 1, padding: 8, gap: 6 }}>
                  <View style={{ flex: 1 }}>
                    {billMessages.map((msg, i) => (
                      <View key={i} style={[styles.billMsgRow, { paddingVertical: 4, marginTop: 3 }]}>
                        <Text style={{ flex: 1, fontSize: 11, color: "#0f172a" }} numberOfLines={1}>{msg}</Text>
                        <TouchableOpacity onPress={() => setBillMessages((prev) => prev.filter((_, idx) => idx !== i))}>
                          <MaterialCommunityIcons name="delete-outline" size={15} color="#dc2626" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <TextInput value={newBillMsg} onChangeText={setNewBillMsg} maxLength={50} placeholder="Enter bill message..." style={[styles.input, { flex: 1 }]} />
                    <TouchableOpacity
                      style={[styles.primaryBtn, { paddingVertical: 5, paddingHorizontal: 12, backgroundColor: theme.burgundy }]}
                      onPress={() => {
                        if (newBillMsg.trim()) {
                          setBillMessages((prev) => [...prev, newBillMsg.trim()]);
                          setNewBillMsg("");
                        }
                      }}
                    >
                      <Text style={styles.primaryBtnText}>Add</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View style={[styles.card, { flex: 1, padding: 0, overflow: "hidden", gap: 0 }]}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: theme.burgundy, paddingHorizontal: 12, paddingVertical: 7 }}>
                  <MaterialCommunityIcons name="email-outline" size={16} color="#ffffff" />
                  <Text style={{ fontSize: 13, fontWeight: "800", color: "#ffffff" }}>Configure Email</Text>
                </View>
                <View style={{ padding: 6, gap: 4 }}>
                  <View style={styles.grid2}>
                    <Field label="SMTP Server">
                      <TextInput ref={serverRef} value={server} onChangeText={setServer} maxLength={100} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => displayNameRef.current?.focus()} style={styles.input} />
                    </Field>
                    <Field label="Display Name">
                      <TextInput ref={displayNameRef} value={displayName} onChangeText={setDisplayName} maxLength={100} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => fromEmailRef.current?.focus()} style={styles.input} />
                    </Field>
                  </View>
                  <View style={styles.grid2}>
                    <Field label="From Email Id" error={errors.fromEmailId}>
                      <TextInput ref={fromEmailRef} value={fromEmailId} onChangeText={setFromEmailId} maxLength={100} keyboardType="email-address" returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => portRef.current?.focus()} style={styles.input} />
                    </Field>
                    <Field label="Port" error={errors.port}>
                      <TextInput ref={portRef} value={port} onChangeText={setPort} maxLength={4} keyboardType="numeric" returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => passwordRef.current?.focus()} style={styles.input} />
                    </Field>
                  </View>
                  <View style={styles.grid2}>
                    <Field label="Password">
                      <TextInput ref={passwordRef} value={password} onChangeText={setPassword} secureTextEntry returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => confirmPasswordRef.current?.focus()} style={styles.input} />
                    </Field>
                    <Field label="Confirm Password" error={errors.confirmPassword}>
                      <TextInput ref={confirmPasswordRef} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry returnKeyType="done" style={styles.input} />
                    </Field>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text style={styles.fieldLabel}>SSL</Text>
                    <Switch value={ssl} onValueChange={setSsl} />
                  </View>
                </View>
              </View>
            </View>

          </View>
        </View>
      )
      }
    </View >
  );
}

function CompactSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
}) {
  if (Platform.OS === "web") {
    return (
      <select
        value={value}
        onChange={(e: any) => onChange(e.target.value)}
        style={{
          height: 22,
          width: "100%",
          borderWidth: 1,
          borderStyle: "solid",
          borderColor: "#cbd5e1",
          borderRadius: 5,
          paddingLeft: 6,
          paddingRight: 6,
          fontSize: 11,
          color: "#0f172a",
          backgroundColor: "#ffffff",
        }}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    );
  }
  const current = options.find((o) => o.value === value) || options[0];
  return (
    <TouchableOpacity
      style={[styles.input, { justifyContent: "center" }]}
      onPress={() => {
        if (options.length === 0) return;
        const idx = options.findIndex((o) => o.value === value);
        onChange(options[(idx + 1) % options.length].value);
      }}
    >
      <Text style={{ fontSize: 11, color: "#0f172a" }}>{current?.label || "Select"}</Text>
    </TouchableOpacity>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={{ flex: 1, minWidth: 190, gap: 1 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Text style={[styles.fieldLabel, { width: 132 }]}>{label}</Text>
        <View style={{ flex: 1 }}>{children}</View>
      </View>
      {error ? <Text style={{ fontSize: 9.5, color: "#dc2626", fontWeight: "600", marginLeft: 100 }}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc", padding: 6, gap: 4, overflow: "hidden" },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    backgroundColor: "#ffffff",
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#eff6ff",
  },
  backBtnText: { fontSize: 13, fontWeight: "700", color: "#1e3a8a" },
  title: { fontSize: 17, fontWeight: "800", color: "#0f172a" },
  subtitle: { fontSize: 11, color: "#64748b" },
  tabRow: { flexDirection: "row", gap: 6 },
  tabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: "#f1f5f9",
  },
  tabBtnActive: { backgroundColor: "#1d4ed8" },
  tabText: { fontSize: 12, fontWeight: "700", color: "#334155" },
  tabTextActive: { color: "#ffffff" },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  toastOk: { backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" },
  toastErr: { backgroundColor: "#fef2f2", borderColor: "#fecaca" },
  centerBox: { flex: 1, justifyContent: "center", alignItems: "center" },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 6,
  },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  searchBox: {
    flex: 1,
    minWidth: 220,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
    backgroundColor: "#f8fafc",
  },
  searchInput: { flex: 1, fontSize: 13, color: "#0f172a" },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#7a0e3b",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
  },
  primaryBtnText: { fontSize: 13, fontWeight: "700", color: "#ffffff" },
  clearBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    backgroundColor: "#ffffff",
  },
  tableHead: {
    flexDirection: "row",
    backgroundColor: "#fff1f5",
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  thCell: { flex: 1, fontSize: 11, fontWeight: "800", color: "#5b092b", paddingHorizontal: 4 },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  tableRowAlt: { backgroundColor: "#f8fafc" },
  tdCell: { flex: 1, fontSize: 12, color: "#0f172a", paddingHorizontal: 4, textAlign: "center" },
  editIconBtn: { padding: 4, borderRadius: 6, backgroundColor: "#eff6ff", alignSelf: "flex-start" },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    paddingBottom: 6,
  },
  sectionTitle: { fontSize: 14, fontWeight: "800", color: "#5b092b" },
  grid2: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: "#334155" },
  input: {
    height: 22,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 5,
    paddingHorizontal: 6,
    fontSize: 11,
    color: "#0f172a",
    backgroundColor: "#ffffff",
  },
  inputReadonly: { backgroundColor: "#e2e8f0", color: "#475569" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  chip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    backgroundColor: "#f8fafc",
  },
  chipActive: { backgroundColor: "#7a0e3b", borderColor: "#7a0e3b" },
  chipText: { fontSize: 10, fontWeight: "600", color: "#334155" },
  chipTextActive: { color: "#ffffff" },
  uploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 38,
    borderWidth: 1,
    borderColor: "#93c5fd",
    borderStyle: "dashed",
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: "#eff6ff",
  },
  billMsgRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginTop: 6,
  },
});
