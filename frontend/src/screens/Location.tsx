// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: src/screens/Location.tsx
// Description: Unipro ERP Location Master screen with List View, Search,
//              Add/Modify, Region dropdown, and Price/Cost Control lookups.
// Tables Used:
//   - dbo.tblMaLocation (LocationCode, LocationName, RegionCode, CompanyCode,
//     Address1-3, TelePhone, Fax, ShortCode, EODDate, PriceControl, CostControl,
//     IsActive, CreateUser, CreateDate, ModifyUser, ModifyDate) -> Main records
//   - dbo.tblMaRegion (RegionCode, RegionName) -> Region dropdown
//   - dbo.tblMaCompany (CompanyCode, CompanyName) -> Company lookup
// ==============================================================================

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { getBackendBaseUrl } from "../config/appConfig";

export interface LocationRecord {
  LocationCode: string;
  LocationName: string;
  RegionCode?: string;
  RegionName?: string;
  CompanyCode?: string;
  CompanyName?: string;
  Address1?: string;
  Address2?: string;
  Address3?: string;
  TelePhone?: string;
  Fax?: string;
  ShortCode?: string;
  Eod?: string;
  EODDate?: string;
  ModifyUser?: string;
  PriceControl?: string;
  CostControl?: string;
  IsActive?: boolean | number | string;
}

export interface RegionOption {
  RegionCode: string;
  RegionName: string;
}

interface LocationMasterScreenProps {
  token: string;
  theme: any;
  fontFamily?: string;
  activeTab?: "list" | "form";
  onTabChange?: (tab: "list" | "form") => void;
}

function todayDDMMYYYY(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatDDMMYYYY(val?: string | null): string {
  const s = String(val || "").trim();
  if (!s) return "";
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  return s;
}

export function LocationMasterScreen({
  token,
  theme,
  fontFamily,
  activeTab: controlledTab,
  onTabChange,
}: LocationMasterScreenProps) {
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

  const [locations, setLocations] = useState<LocationRecord[]>([]);
  const [regions, setRegions] = useState<RegionOption[]>([]);
  const [companyCode, setCompanyCode] = useState("1");
  const [nextShortCode, setNextShortCode] = useState("0");

  // Search & Pagination
  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Form state
  const [isEditing, setIsEditing] = useState(false);
  const [locationCode, setLocationCode] = useState("");
  const [locationName, setLocationName] = useState("");
  const [address1, setAddress1] = useState("");
  const [address2, setAddress2] = useState("");
  const [address3, setAddress3] = useState("");
  const [telePhone, setTelePhone] = useState("");
  const [fax, setFax] = useState("");
  const [regionCode, setRegionCode] = useState("");
  const [eodDate, setEodDate] = useState(todayDDMMYYYY());
  const [priceControl, setPriceControl] = useState("");
  const [costControl, setCostControl] = useState("");
  const [shortCode, setShortCode] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Price/Cost Control selector modal
  const [controlModal, setControlModal] = useState<"price" | "cost" | null>(null);

  // Refs for Enter-key navigation
  const locCodeRef = useRef<any>(null);
  const locNameRef = useRef<any>(null);
  const addr1Ref = useRef<any>(null);
  const addr2Ref = useRef<any>(null);
  const addr3Ref = useRef<any>(null);
  const phoneRef = useRef<any>(null);
  const faxRef = useRef<any>(null);
  const shortCodeRef = useRef<any>(null);

  const loadData = useCallback(async (search = "") => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(`${API_BASE_URL}/api/location${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load locations");
      }
      setLocations(json.locations || []);
      setRegions(json.regions || []);
      if (json.company?.CompanyCode) setCompanyCode(String(json.company.CompanyCode).trim());
      if (json.nextShortCode !== undefined) setNextShortCode(String(json.nextShortCode));
      setCurrentPage(1);
    } catch (e: any) {
      setToast({ type: "error", text: e.message || "Failed to load locations" });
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

  const totalPages = Math.max(1, Math.ceil(locations.length / pageSize));
  const pagedLocations = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return locations.slice(start, start + pageSize);
  }, [locations, currentPage]);

  const handleClear = () => {
    setIsEditing(false);
    setLocationCode("");
    setLocationName("");
    setAddress1("");
    setAddress2("");
    setAddress3("");
    setTelePhone("");
    setFax("");
    setRegionCode("");
    setEodDate(todayDDMMYYYY());
    setPriceControl("");
    setCostControl("");
    setShortCode(nextShortCode || "0");
    setIsActive(true);
    setErrors({});
  };

  const handleEditLocation = (l: LocationRecord) => {
    setIsEditing(true);
    setLocationCode(String(l.LocationCode || "").trim());
    setLocationName(String(l.LocationName || "").trim());
    setAddress1(l.Address1 || "");
    setAddress2(l.Address2 || "");
    setAddress3(l.Address3 || "");
    setTelePhone(l.TelePhone || "");
    setFax(l.Fax || "");
    setRegionCode(String(l.RegionCode || "").trim());
    setEodDate(formatDDMMYYYY(l.Eod || l.EODDate) || todayDDMMYYYY());
    setPriceControl(l.PriceControl || "");
    setCostControl(l.CostControl || "");
    setShortCode(l.ShortCode !== undefined && l.ShortCode !== null ? String(l.ShortCode) : "0");
    setIsActive(l.IsActive === true || l.IsActive === 1 || l.IsActive === "1" || String(l.IsActive).toLowerCase() === "true");
    setErrors({});
    setActiveTab("form");
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!locationCode.trim()) next.locationCode = "Enter Location Code";
    if (!locationName.trim()) next.locationName = "Enter Location Name";
    if (!regionCode.trim()) next.regionCode = "Enter Region Name";
    if (shortCode.trim() && !/^\d+$/.test(shortCode.trim())) {
      next.shortCode = "Sort Code must be numeric";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      if (next.locationCode) locCodeRef.current?.focus();
      else if (next.locationName) locNameRef.current?.focus();
      setToast({ type: "error", text: Object.values(next)[0] });
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/location`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          isEditing,
          LocationCode: locationCode.trim(),
          LocationName: locationName.trim(),
          RegionCode: regionCode.trim(),
          CompanyCode: companyCode,
          Address1: address1.trim(),
          Address2: address2.trim(),
          Address3: address3.trim(),
          TelePhone: telePhone.trim(),
          Fax: fax.trim(),
          ShortCode: shortCode.trim() || "0",
          Eod: eodDate.trim(),
          PriceControl: priceControl.trim(),
          CostControl: costControl.trim(),
          IsActive: isActive,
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
      const res = await fetch(`${API_BASE_URL}/api/location/${encodeURIComponent(code)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Error deleting location");
      }
      setToast({ type: "success", text: json.message || "Deleted Successfully." });
      await loadData(searchText);
    } catch (e: any) {
      setToast({ type: "error", text: e.message || "Error deleting location" });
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
          <Text style={{ marginTop: 8, color: "#64748b" }}>Loading locations...</Text>
        </View>
      ) : activeTab === "list" ? (
        <View style={styles.card}>
          {/* Search & Add Row */}
          <View style={styles.searchRow}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1, maxWidth: 420 }}>
              <TextInput
                value={searchText}
                onChangeText={setSearchText}
                placeholder="Location Code, Location Name"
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

          {/* Pagination */}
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

          {/* Table */}
          <View style={{ width: "100%" }}>
              <View style={[styles.tableHead, { backgroundColor: theme.burgundy }]}>
                {["Code", "Loc Name", "Region", "Company", "Address1", "Phone", "Fax", "Sort", "EOD Date", "EOD By", "Price Ctrl", "Cost Ctrl", "Active", ""].map((h, i) => (
                  <Text key={h || `col-${i}`} numberOfLines={1} style={[styles.thCell, { color: "#ffffff", textAlign: "center" }]}>
                    {h}
                  </Text>
                ))}
              </View>
              {pagedLocations.length === 0 ? (
                <Text style={{ padding: 20, textAlign: "center", color: "#64748b" }}>No Records Found</Text>
              ) : (
                pagedLocations.map((l, idx) => (
                  <View key={l.LocationCode + idx} style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}>
                    <Text style={styles.tdCell}>{l.LocationCode}</Text>
                    <Text style={[styles.tdCell, { fontWeight: "700" }]}>{l.LocationName}</Text>
                    <Text style={styles.tdCell}>{l.RegionName || "—"}</Text>
                    <Text style={styles.tdCell}>{l.CompanyName || "—"}</Text>
                    <Text style={styles.tdCell}>{l.Address1 || "—"}</Text>
                    <Text style={styles.tdCell}>{l.TelePhone || "—"}</Text>
                    <Text style={styles.tdCell}>{l.Fax || "—"}</Text>
                    <Text style={styles.tdCell}>{l.ShortCode ?? "0"}</Text>
                    <Text style={styles.tdCell}>{formatDDMMYYYY(l.Eod || l.EODDate) || "—"}</Text>
                    <Text style={styles.tdCell}>{l.ModifyUser || "—"}</Text>
                    <Text style={styles.tdCell}>{l.PriceControl || "—"}</Text>
                    <Text style={styles.tdCell}>{l.CostControl || "—"}</Text>
                    <Text style={styles.tdCell}>{l.IsActive ? "Yes" : "No"}</Text>
                    <View style={[styles.tdCell, { flexDirection: "row", justifyContent: "center", gap: 6 }]}>
                      <TouchableOpacity style={[styles.editIconBtn, { backgroundColor: theme.blushBg }]} onPress={() => handleEditLocation(l)}>
                        <MaterialCommunityIcons name="pencil-outline" size={15} color={theme.burgundy} />
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.editIconBtn, { backgroundColor: "#fee2e2" }]} onPress={() => handleDelete(l.LocationCode)}>
                        <MaterialCommunityIcons name="delete-outline" size={15} color="#dc2626" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, flexDirection: "column", gap: 10 }}>
          <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 10 }}>
            <TouchableOpacity style={[styles.clearBtn, { paddingVertical: 6 }]} onPress={handleClear} disabled={saving}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: "#334155" }}>Clear</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.primaryBtn, { paddingVertical: 6, backgroundColor: theme.burgundy }]} onPress={handleSave} disabled={saving}>
              {saving ? <ActivityIndicator size="small" color="#ffffff" /> : <MaterialCommunityIcons name="content-save-outline" size={15} color="#ffffff" />}
              <Text style={styles.primaryBtnText}>{saving ? "Saving..." : "Save"}</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.card, { width: "100%", padding: 0, overflow: "hidden", gap: 0 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: theme.burgundy, paddingHorizontal: 12, paddingVertical: 7 }}>
              <MaterialCommunityIcons name="map-marker-outline" size={16} color="#ffffff" />
              <Text style={{ fontSize: 13, fontWeight: "800", color: "#ffffff", fontFamily }}>Location Details</Text>
            </View>
            <View style={{ padding: 10, gap: 6 }}>
              <View style={styles.grid3}>
                <Field label="Location Code *" error={errors.locationCode}>
                  <TextInput ref={locCodeRef} value={locationCode} onChangeText={setLocationCode} maxLength={10} editable={!isEditing} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => locNameRef.current?.focus()} style={[styles.input, isEditing && readonlyStyle]} />
                </Field>
                <Field label="Location Name *" error={errors.locationName}>
                  <TextInput ref={locNameRef} value={locationName} onChangeText={setLocationName} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => addr1Ref.current?.focus()} style={styles.input} />
                </Field>
                <Field label="Region Name *" error={errors.regionCode}>
                  <CompactSelect
                    value={regionCode}
                    onChange={setRegionCode}
                    options={regions.map((r) => ({ value: String(r.RegionCode).trim(), label: r.RegionName }))}
                  />
                </Field>
              </View>

              <View style={styles.grid3}>
                <Field label="Address 1">
                  <TextInput ref={addr1Ref} value={address1} onChangeText={setAddress1} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => addr2Ref.current?.focus()} style={styles.input} />
                </Field>
                <Field label="Address 2">
                  <TextInput ref={addr2Ref} value={address2} onChangeText={setAddress2} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => addr3Ref.current?.focus()} style={styles.input} />
                </Field>
                <Field label="Address 3">
                  <TextInput ref={addr3Ref} value={address3} onChangeText={setAddress3} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => phoneRef.current?.focus()} style={styles.input} />
                </Field>
              </View>

              <View style={styles.grid3}>
                <Field label="Phone">
                  <TextInput ref={phoneRef} value={telePhone} onChangeText={setTelePhone} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => faxRef.current?.focus()} style={styles.input} />
                </Field>
                <Field label="Fax">
                  <TextInput ref={faxRef} value={fax} onChangeText={setFax} maxLength={50} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => shortCodeRef.current?.focus()} style={styles.input} />
                </Field>
                <Field label="EOD Date">
                  <TextInput value={eodDate} editable={false} style={[styles.input, readonlyStyle]} />
                </Field>
              </View>

              <View style={styles.grid3}>
                <Field label="Price Control">
                  <View style={{ flexDirection: "row", gap: 4, alignItems: "center" }}>
                    <TextInput value={priceControl} onChangeText={setPriceControl} editable={!isEditing} style={[styles.input, { flex: 1 }, isEditing && readonlyStyle]} />
                    <TouchableOpacity disabled={isEditing} onPress={() => setControlModal("price")} style={[styles.searchIconBtn, { backgroundColor: theme.blushBg, borderColor: theme.border }]}>
                      <MaterialCommunityIcons name="magnify" size={14} color={theme.burgundy} />
                    </TouchableOpacity>
                  </View>
                </Field>
                <Field label="Cost Control">
                  <View style={{ flexDirection: "row", gap: 4, alignItems: "center" }}>
                    <TextInput value={costControl} onChangeText={setCostControl} editable={!isEditing} style={[styles.input, { flex: 1 }, isEditing && readonlyStyle]} />
                    <TouchableOpacity disabled={isEditing} onPress={() => setControlModal("cost")} style={[styles.searchIconBtn, { backgroundColor: theme.blushBg, borderColor: theme.border }]}>
                      <MaterialCommunityIcons name="magnify" size={14} color={theme.burgundy} />
                    </TouchableOpacity>
                  </View>
                </Field>
                <Field label="Sort Code" error={errors.shortCode}>
                  <TextInput ref={shortCodeRef} value={shortCode} onChangeText={setShortCode} maxLength={10} keyboardType="numeric" returnKeyType="done" style={styles.input} />
                </Field>
              </View>

              <View style={styles.grid3}>
                <Field label="Active">
                  <Switch value={isActive} onValueChange={setIsActive} />
                </Field>
                <View style={{ flex: 1 }} />
                <View style={{ flex: 1 }} />
              </View>
            </View>
          </View>

        </View>
      )}

      {/* Price / Cost Control Location Selector Modal */}
      <Modal visible={controlModal !== null} transparent animationType="fade" onRequestClose={() => setControlModal(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: "800", color: theme.burgundyDark }}>
                {controlModal === "price" ? "Select Price Control Location" : "Select Cost Control Location"}
              </Text>
              <TouchableOpacity onPress={() => setControlModal(null)}>
                <MaterialCommunityIcons name="close" size={18} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 260 }}>
              {locations.map((loc) => (
                <TouchableOpacity
                  key={loc.LocationCode}
                  style={styles.modalRow}
                  onPress={() => {
                    if (controlModal === "price") setPriceControl(loc.LocationCode);
                    else setCostControl(loc.LocationCode);
                    setControlModal(null);
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#0f172a" }}>{loc.LocationCode}</Text>
                  <Text style={{ fontSize: 12, color: "#475569" }}>{loc.LocationName}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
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
          borderRadius: 5,
          border: "1px solid #cbd5e1",
          padding: "0 6px",
          fontSize: 11,
          color: "#0f172a",
          backgroundColor: "#ffffff",
          width: "100%",
        }}
      >
        <option value="">----Select----</option>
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
        <TouchableOpacity key={o.value} onPress={() => onChange(o.value)} style={[styles.chip, value === o.value && styles.chipActive]}>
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
        <Text style={[styles.fieldLabel, { width: 132 }]}>{label}</Text>
        <View style={{ flex: 1 }}>{children}</View>
      </View>
      {error ? <Text style={{ fontSize: 10, color: "#dc2626", marginLeft: 138, marginTop: 1 }}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 12, gap: 10 },
  centerBox: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  toast: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  toastOk: { backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" },
  toastErr: { backgroundColor: "#fef2f2", borderColor: "#fecaca" },
  card: { backgroundColor: "#ffffff", borderRadius: 10, borderWidth: 1, borderColor: "#e2e8f0", padding: 12, gap: 10 },
  searchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" },
  pagerRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 2 },
  pagerBtn: { fontSize: 14, fontWeight: "800", paddingHorizontal: 4 },
  tableHead: { flexDirection: "row", paddingVertical: 7, paddingHorizontal: 6, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  thCell: { flex: 1, fontSize: 11, fontWeight: "800" },
  tableRow: { flexDirection: "row", alignItems: "center", paddingVertical: 6, paddingHorizontal: 6, borderBottomWidth: 1, borderBottomColor: "#f1f5f9" },
  tableRowAlt: { backgroundColor: "#f8fafc" },
  tdCell: { flex: 1, fontSize: 11, color: "#0f172a", textAlign: "center" },
  editIconBtn: { padding: 5, borderRadius: 6 },
  grid3: { flexDirection: "row", gap: 8 },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: "#334155" },
  input: { height: 22, borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 5, paddingHorizontal: 6, fontSize: 11, color: "#0f172a", backgroundColor: "#ffffff" },
  searchIconBtn: { height: 22, width: 24, borderRadius: 5, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  chip: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: "#cbd5e1", backgroundColor: "#ffffff" },
  chipActive: { backgroundColor: "#7c1d3a", borderColor: "#7c1d3a" },
  chipText: { fontSize: 11, color: "#334155", fontWeight: "600" },
  chipTextActive: { color: "#ffffff" },
  primaryBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8 },
  primaryBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
  clearBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: "#cbd5e1", backgroundColor: "#ffffff" },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center", padding: 16 },
  modalCard: { backgroundColor: "#ffffff", borderRadius: 10, padding: 14, width: "100%", maxWidth: 420 },
  modalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#f1f5f9" },
});
