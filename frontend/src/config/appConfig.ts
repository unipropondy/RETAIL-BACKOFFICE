// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: frontend/src/config/appConfig.ts
// Description: Backend endpoint resolution & empty initial Backoffice config state.
// ==============================================================================

import { Platform } from "react-native";
import { BackofficeConfigState } from "./configTypes";

export const CLOUD_BACKEND_URL = "https://retail-pos-production-b9e3.up.railway.app";
export const SERVER_URL_STORAGE_KEY = "@pos_backend_server_url";

export function getBackendBaseUrl(): string {
  // 0. User-configured override in web localStorage (from Config modal)
  if (Platform.OS === "web" && typeof window !== "undefined" && window.localStorage) {
    try {
      const stored = window.localStorage.getItem(SERVER_URL_STORAGE_KEY);
      if (stored && stored.trim()) {
        return stored.trim().replace(/\/+$/, "");
      }
    } catch {
      // ignore storage errors
    }
  }

  // 1. Explicit environment variable override
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, "");
  }

  // 2. Web browser on localhost or LAN IP
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location) {
    const host = window.location.hostname || "localhost";
    const isLocal =
      host === "localhost" ||
      host === "127.0.0.1" ||
      host.startsWith("192.168.") ||
      host.startsWith("10.") ||
      host.startsWith("172.16.") ||
      host.endsWith(".local");

    if (isLocal) {
      return `http://${host}:5000`;
    }

    return CLOUD_BACKEND_URL;
  }

  return CLOUD_BACKEND_URL;
}

export const BACKEND_URL = getBackendBaseUrl();

export const EMPTY_BACKOFFICE_CONFIG: BackofficeConfigState = {
  server: {
    port: 5000,
    dbServer: "",
    dbPort: 0,
    dbName: "",
    sqlServerReachable: false,
  },
  company: {
    companyCode: "",
    companyShortCode: "",
    companyName: "",
    locationCode: "",
    mainLocationCode: "",
    hqOrOutlet: "",
  },
  params: {
    DEFAULTCURRENCY: "SGD",
    UNIPROERP_VERSION: "",
    COMPANYTYPE: "",
    SALESDECIMALROUNDOFF: "2",
    PURCHASEDECIMALROUNDOFF: "4",
    HAVE_MEMBER_MODULE: "0",
    TRANSFER_FOR_MULTIPLE_LOCATION: "0",
    ALLOWBUSSINESSPARTNERINOUTLET: "0",
    ALLOWPROMOTIONOUTLET: "0",
  },
  license: {
    version: "",
    expiryDate: "",
    workstationLimit: 0,
    terminalCount: 0,
  },
  webConfig: {
    gridPageSize: 50,
    yearMode: "CurYear",
    purchasePriceBlock: "1",
    salesUploadToHQ: "0",
    salesUploadToMall: "0",
    salesUploadToMallForUser: "1",
    machineId: "",
    ftpIp: "",
    ftpPort: 21,
    ftpFolder: "/Mall Mgmt/",
    adaptiveUrl: "",
    sessionTimeoutMinutes: 200,
  },
};
