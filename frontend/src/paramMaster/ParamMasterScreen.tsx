// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: frontend/src/paramMaster/ParamMasterScreen.tsx
// Description: Param Master screen migrated from ParamMaster.aspx &
//              ParamMaster.aspx.cs with exact C# validations, List View,
//              Search, Column Sorting, Add / Modify, and Delete confirmation.
// ==============================================================================

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAppTheme } from "../context/ThemeContext";
import { useAppConfig } from "../config/ConfigContext";
import {
  deleteParamMaster,
  fetchParamMasterCompanies,
  fetchParamMasterList,
  ParamMasterCompany,
  ParamMasterItem,
  saveParamMaster,
} from "./paramMasterApi";

interface ParamMasterScreenProps {
  token: string;
  onBackHome: () => void;
}

type SortField = "paramCode" | "companyName" | "description" | "value";

export function ParamMasterScreen({ token, onBackHome }: ParamMasterScreenProps) {
  const { theme, fontFamily } = useAppTheme();
  const { refreshConfig } = useAppConfig();

  const [activeTab, setActiveTab] = useState<"list" | "form">("list");
  const [items, setItems] = useState<ParamMasterItem[]>([]);
  const [companies, setCompanies] = useState<ParamMasterCompany[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  // Search & Sort (dg_parammaster_Sorting + btn_search_Click)
  const [searchText, setSearchText] = useState<string>("");
  const [sortField, setSortField] = useState<SortField>("paramCode");
  const [sortDir, setSortDir] = useState<"ASC" | "DESC">("ASC");

  // Form state (tab2)
  const [selectedCompanyCode, setSelectedCompanyCode] = useState<string>("");
  const [paramCode, setParamCode] = useState<string>("");
  const [paramValue, setParamValue] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [isEditingCode, setIsEditingCode] = useState<boolean>(false);
  const [showCompanyPicker, setShowCompanyPicker] = useState<boolean>(false);

  // Feedback banner
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusOk, setStatusOk] = useState<boolean>(true);

  const loadAll = useCallback(
    async (search = "") => {
      setLoading(true);
      try {
        const [list, comps] = await Promise.all([
          fetchParamMasterList(token, search),
          fetchParamMasterCompanies(token),
        ]);
        setItems(list);
        setCompanies(comps);
      } catch (err: any) {
        setStatusOk(false);
        setStatusMsg(err?.message || "Failed to load Param Master.");
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadAll("");
  }, [loadAll]);

  const sortedItems = useMemo(() => {
    const copy = [...items];
    copy.sort((a, b) => {
      const av = (a[sortField] || "").toLowerCase();
      const bv = (b[sortField] || "").toLowerCase();
      if (av < bv) return sortDir === "ASC" ? -1 : 1;
      if (av > bv) return sortDir === "ASC" ? 1 : -1;
      return 0;
    });
    return copy;
  }, [items, sortField, sortDir]);

  const toggleSort = (field: SortField) => {
    if (sortField !== field) {
      setSortField(field);
      setSortDir("ASC");
    } else {
      setSortDir((prev) => (prev === "ASC" ? "DESC" : "ASC"));
    }
  };

  // Exact C# fun_clear()
  const handleClear = () => {
    setParamCode("");
    setSelectedCompanyCode("");
    setDescription("");
    setParamValue("");
    setIsEditingCode(false);
  };

  // Exact C# fun_val_txt() client-side validation
  const validateForm = (): string | null => {
    const missing: string[] = [];
    if (!paramCode.trim()) missing.push("ParamCode");
    if (!paramValue.trim()) missing.push("ParamValue");
    if (!selectedCompanyCode.trim()) missing.push("CompanyName");

    if (missing.length > 0) {
      return `Enter ${missing.join(", ")} ..!`;
    }
    if (!isEditingCode && paramCode.trim().length > 20) {
      return "ParamCode must be 20 characters or fewer.";
    }
    if (paramValue.trim().length > 50) {
      return "ParamValue must be 50 characters or fewer.";
    }
    if (description.trim().length > 100) {
      return "Description must be 100 characters or fewer.";
    }
    return null;
  };

  // Exact C# btn_save_Click()
  const handleSave = async () => {
    const errMsg = validateForm();
    if (errMsg) {
      setStatusOk(false);
      setStatusMsg(errMsg);
      return;
    }

    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await saveParamMaster(token, {
        paramCode: paramCode.trim(),
        paramValue: paramValue.trim(),
        companyCode: selectedCompanyCode.trim(),
        description: description.trim(),
        isEditing: isEditingCode,
      });
      if (res.ok) {
        setStatusOk(true);
        setStatusMsg("Saved successfully.");
        handleClear();
        await Promise.all([loadAll(searchText), refreshConfig()]);
      } else {
        setStatusOk(false);
        setStatusMsg(res.message);
      }
    } catch (err: any) {
      setStatusOk(false);
      setStatusMsg(err?.message || "Failed to save Param Master.");
    } finally {
      setSaving(false);
    }
  };

  // Exact C# dg_parammaster_SelectedIndexChanged()
  const handleSelectEdit = (item: ParamMasterItem) => {
    setParamCode(item.paramCode);
    setParamValue(item.value);
    setDescription(item.description);
    setSelectedCompanyCode(item.companyCode);
    setIsEditingCode(true);
    setStatusMsg(null);
    setActiveTab("form");
  };

  // Exact C# ConfirmOnDelete() + dg_parammaster_RowDeleting()
  const handleDelete = (item: ParamMasterItem) => {
    const runDelete = async () => {
      try {
        const res = await deleteParamMaster(token, item.paramCode);
        if (res.ok) {
          setStatusOk(true);
          setStatusMsg(`Deleted ${item.paramCode}.`);
          await Promise.all([loadAll(searchText), refreshConfig()]);
        } else {
          setStatusOk(false);
          setStatusMsg(res.message);
        }
      } catch (err: any) {
        setStatusOk(false);
        setStatusMsg(err?.message || "Delete failed.");
      }
    };

    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (window.confirm(`Are you sure to delete: ${item.paramCode}?`)) {
        runDelete();
      }
      return;
    }

    Alert.alert(
      "Confirm Delete",
      `Are you sure to delete: ${item.paramCode}?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: runDelete },
      ]
    );
  };

  const selectedCompanyLabel =
    companies.find((c) => c.companyCode === selectedCompanyCode)?.companyName ||
    "----Select----";

  return (
    <View style={[styles.container, { backgroundColor: theme.pageBg }]}>
      {/* Header */}
      <View style={[styles.headerCard, { borderColor: theme.border }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={[styles.backBtn, { backgroundColor: theme.blushBg }]}
            onPress={onBackHome}
          >
            <MaterialCommunityIcons name="arrow-left" size={18} color={theme.burgundy} />
          </TouchableOpacity>
          <View>
            <Text style={[styles.title, { color: theme.burgundyDark, fontFamily }]}>
              Param Master
            </Text>
          </View>
        </View>

        {/* Tabs: List View / Add / Modify */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[
              styles.tabBtn,
              {
                backgroundColor: activeTab === "list" ? theme.burgundy : theme.blushBg,
              },
            ]}
            onPress={() => setActiveTab("list")}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === "list" ? "#ffffff" : theme.burgundyDark, fontFamily },
              ]}
            >
              List View
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabBtn,
              {
                backgroundColor: activeTab === "form" ? theme.burgundy : theme.blushBg,
              },
            ]}
            onPress={() => setActiveTab("form")}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === "form" ? "#ffffff" : theme.burgundyDark, fontFamily },
              ]}
            >
              Add / Modify
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {statusMsg ? (
        <View
          style={[
            styles.statusBanner,
            {
              backgroundColor: statusOk ? "#ecfdf5" : "#fef2f2",
              borderColor: statusOk ? "#86efac" : "#fecaca",
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              { color: statusOk ? "#166534" : "#991b1b", fontFamily },
            ]}
          >
            {statusMsg}
          </Text>
        </View>
      ) : null}

      {activeTab === "list" ? (
        <View style={[styles.panel, { borderColor: theme.border }]}>
          {/* Search Bar (txt_search + btn_search) */}
          <View style={styles.searchRow}>
            <TextInput
              style={[
                styles.searchInput,
                { borderColor: theme.border, color: theme.textDark, fontFamily },
              ]}
              placeholder="ParamCode, CompanyName, Description"
              placeholderTextColor="#94a3b8"
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={() => loadAll(searchText)}
            />
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.burgundy }]}
              onPress={() => loadAll(searchText)}
            >
              <MaterialCommunityIcons name="magnify" size={16} color="#ffffff" />
              <Text style={[styles.primaryBtnText, { fontFamily }]}>Search</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={theme.burgundy} />
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator
              contentContainerStyle={{ flexGrow: 1 }}
            >
              <View style={{ minWidth: 560, width: "100%", flex: 1 }}>
                {/* Table Header (Sortable) */}
                <View style={[styles.tableHeader, { backgroundColor: theme.burgundy }]}>
                  {(
                    [
                      ["paramCode", "Param Code", 1.4, 120],
                      ["companyName", "Company Name", 1.2, 110],
                      ["description", "Description", 2.0, 160],
                      ["value", "Param Value", 0.8, 80],
                    ] as [SortField, string, number, number][]
                  ).map(([field, label, flex, minWidth]) => (
                    <TouchableOpacity
                      key={field}
                      style={[styles.thCell, { flex, minWidth }]}
                      onPress={() => toggleSort(field)}
                    >
                      <Text style={[styles.thText, { fontFamily }]}>
                        {label}{" "}
                        {sortField === field ? (sortDir === "ASC" ? "▲" : "▼") : ""}
                      </Text>
                    </TouchableOpacity>
                  ))}
                  <View style={[styles.thCell, { width: 90 }]}>
                    <Text style={[styles.thText, { fontFamily }]}>Actions</Text>
                  </View>
                </View>

                <ScrollView style={{ maxHeight: 460 }}>
                  {sortedItems.length === 0 ? (
                    <View style={styles.centerBox}>
                      <Text style={{ color: theme.textMuted, fontFamily }}>
                        No records found.
                      </Text>
                    </View>
                  ) : (
                    sortedItems.map((item, idx) => (
                      <View
                        key={`${item.paramCode}-${idx}`}
                        style={[
                          styles.trRow,
                          {
                            backgroundColor: idx % 2 === 1 ? theme.pageBg : "#ffffff",
                            borderBottomColor: theme.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.tdCell,
                            { flex: 1.4, minWidth: 120, fontWeight: "600", fontFamily },
                          ]}
                        >
                          {item.paramCode}
                        </Text>
                        <Text style={[styles.tdCell, { flex: 1.2, minWidth: 110, fontFamily }]}>
                          {item.companyName || item.companyCode}
                        </Text>
                        <Text style={[styles.tdCell, { flex: 2.0, minWidth: 160, fontFamily }]}>
                          {item.description}
                        </Text>
                        <Text
                          style={[
                            styles.tdCell,
                            { flex: 0.8, minWidth: 80, fontWeight: "600", fontFamily },
                          ]}
                        >
                          {item.value}
                        </Text>
                        <View style={[styles.actionCell, { width: 90 }]}>
                          <TouchableOpacity
                            style={styles.iconAction}
                            onPress={() => handleSelectEdit(item)}
                          >
                            <MaterialCommunityIcons
                              name="pencil-outline"
                              size={17}
                              color={theme.burgundy}
                            />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.iconAction}
                            onPress={() => handleDelete(item)}
                          >
                            <MaterialCommunityIcons
                              name="delete-outline"
                              size={17}
                              color="#dc2626"
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))
                  )}
                </ScrollView>
              </View>
            </ScrollView>
          )}
        </View>
      ) : (
        <ScrollView style={[styles.panel, { borderColor: theme.border }]}>
          <Text style={[styles.fieldLabel, { color: theme.burgundyDark, fontFamily }]}>
            Company Name *
          </Text>
          <TouchableOpacity
            style={[styles.inputBox, { borderColor: theme.border }]}
            onPress={() => setShowCompanyPicker(true)}
          >
            <Text
              style={{
                color: selectedCompanyCode ? theme.textDark : "#94a3b8",
                fontFamily,
              }}
            >
              {selectedCompanyLabel}
            </Text>
            <MaterialCommunityIcons name="chevron-down" size={18} color={theme.textMuted} />
          </TouchableOpacity>

          <Text style={[styles.fieldLabel, { color: theme.burgundyDark, fontFamily }]}>
            Param Code * (Max 20 chars)
          </Text>
          <TextInput
            style={[
              styles.inputBox,
              {
                borderColor: theme.border,
                color: theme.textDark,
                backgroundColor: isEditingCode ? "#f1f5f9" : "#ffffff",
                fontFamily,
              },
            ]}
            value={paramCode}
            onChangeText={setParamCode}
            maxLength={20}
            editable={!isEditingCode}
            placeholder="Enter ParamCode"
            placeholderTextColor="#94a3b8"
          />

          <Text style={[styles.fieldLabel, { color: theme.burgundyDark, fontFamily }]}>
            Param Value * (Max 50 chars)
          </Text>
          <TextInput
            style={[
              styles.inputBox,
              { borderColor: theme.border, color: theme.textDark, fontFamily },
            ]}
            value={paramValue}
            onChangeText={setParamValue}
            maxLength={50}
            placeholder="Enter ParamValue"
            placeholderTextColor="#94a3b8"
          />

          <Text style={[styles.fieldLabel, { color: theme.burgundyDark, fontFamily }]}>
            Description (Max 100 chars)
          </Text>
          <TextInput
            style={[
              styles.inputBox,
              { borderColor: theme.border, color: theme.textDark, fontFamily },
            ]}
            value={description}
            onChangeText={setDescription}
            maxLength={100}
            placeholder="Enter Description"
            placeholderTextColor="#94a3b8"
          />

          <View style={styles.formBtnRow}>
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.burgundy }]}
              onPress={handleSave}
              disabled={saving}
            >
              <Text style={[styles.primaryBtnText, { fontFamily }]}>
                {saving ? "Saving..." : "Save"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryBtn, { borderColor: theme.border }]}
              onPress={() => {
                handleClear();
                setStatusMsg(null);
              }}
            >
              <Text style={[{ color: theme.textDark, fontWeight: "600", fontFamily }]}>
                Clear
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* Company Dropdown Modal */}
      <Modal
        visible={showCompanyPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCompanyPicker(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.burgundyDark, fontFamily }]}>
              Select Company
            </Text>
            <ScrollView style={{ maxHeight: 260 }}>
              <TouchableOpacity
                style={styles.companyOption}
                onPress={() => {
                  setSelectedCompanyCode("");
                  setShowCompanyPicker(false);
                }}
              >
                <Text style={{ color: theme.textMuted, fontFamily }}>----Select----</Text>
              </TouchableOpacity>
              {companies.map((c) => (
                <TouchableOpacity
                  key={c.companyCode}
                  style={styles.companyOption}
                  onPress={() => {
                    setSelectedCompanyCode(c.companyCode);
                    setShowCompanyPicker(false);
                  }}
                >
                  <Text style={{ color: theme.textDark, fontWeight: "600", fontFamily }}>
                    {c.companyName} ({c.companyCode})
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  headerCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 18, fontWeight: "700" },
  subtitle: { fontSize: 12 },
  tabRow: { flexDirection: "row", gap: 8 },
  tabBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  tabText: { fontSize: 13, fontWeight: "600" },
  statusBanner: { borderWidth: 1, borderRadius: 10, padding: 10 },
  statusText: { fontSize: 13, fontWeight: "600" },
  panel: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  searchRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  primaryBtnText: { color: "#ffffff", fontWeight: "600", fontSize: 13 },
  secondaryBtn: {
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  tableHeader: { flexDirection: "row", alignItems: "center", borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  thCell: { padding: 10, alignItems: "center", justifyContent: "center" },
  thText: { color: "#ffffff", fontSize: 12, fontWeight: "700", textAlign: "center" },
  trRow: { flexDirection: "row", alignItems: "center", borderBottomWidth: 1 },
  tdCell: { padding: 10, fontSize: 12, color: "#1e293b", textAlign: "center" },
  actionCell: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, padding: 8 },
  iconAction: { padding: 4 },
  centerBox: { padding: 32, alignItems: "center", justifyContent: "center" },
  fieldLabel: { fontSize: 13, fontWeight: "700", marginTop: 10, marginBottom: 6 },
  inputBox: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  formBtnRow: { flexDirection: "row", gap: 10, marginTop: 18 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  modalTitle: { fontSize: 15, fontWeight: "700", marginBottom: 10 },
  companyOption: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#f1f5f9" },
});
