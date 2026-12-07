// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: frontend/src/paramMaster/paramMasterApi.ts
// Description: API client for ParamMaster CRUD, Search, and Company dropdown.
// ==============================================================================

import { getBackendBaseUrl } from "../config/appConfig";

export interface ParamMasterItem {
  paramCode: string;
  companyCode: string;
  companyName: string;
  description: string;
  value: string;
}

export interface ParamMasterCompany {
  companyCode: string;
  companyName: string;
}

export async function fetchParamMasterCompanies(token: string): Promise<ParamMasterCompany[]> {
  const baseUrl = getBackendBaseUrl();
  const res = await fetch(`${baseUrl}/api/param-master/companies`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok || !data?.success) {
    throw new Error(data?.message || "Failed to load companies.");
  }
  return data.companies || [];
}

export async function fetchParamMasterList(
  token: string,
  search = ""
): Promise<ParamMasterItem[]> {
  const baseUrl = getBackendBaseUrl();
  const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
  const res = await fetch(`${baseUrl}/api/param-master${q}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok || !data?.success) {
    throw new Error(data?.message || "Failed to load Param Master list.");
  }
  return data.items || [];
}

export async function saveParamMaster(
  token: string,
  payload: {
    paramCode: string;
    paramValue: string;
    companyCode: string;
    description: string;
    isEditing?: boolean;
  }
): Promise<{ ok: boolean; message: string }> {
  const baseUrl = getBackendBaseUrl();
  const res = await fetch(`${baseUrl}/api/param-master`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  return {
    ok: Boolean(res.ok && data?.success),
    message: data?.message || (res.ok ? "Saved successfully." : `HTTP ${res.status}`),
  };
}

export async function deleteParamMaster(
  token: string,
  paramCode: string
): Promise<{ ok: boolean; message: string }> {
  const baseUrl = getBackendBaseUrl();
  const res = await fetch(
    `${baseUrl}/api/param-master/${encodeURIComponent(paramCode)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  const data = await res.json().catch(() => ({}));
  return {
    ok: Boolean(res.ok && data?.success),
    message: data?.message || (res.ok ? "Deleted successfully." : `HTTP ${res.status}`),
  };
}
