// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: frontend/src/config/ConfigContext.tsx
// Description: React Context providing live Backoffice Configuration from SQL Server.
// ==============================================================================

import { createContext, useContext } from "react";
import {
  BackofficeCompanyInfo,
  BackofficeConfigState,
  BackofficeLicenseInfo,
  BackofficeServerInfo,
  BackofficeWebConfig,
} from "./configTypes";
import { EMPTY_BACKOFFICE_CONFIG } from "./appConfig";

export interface ConfigContextValue {
  config: BackofficeConfigState;
  isLoading: boolean;
  error: string | null;
  refreshConfig: (customBaseUrl?: string) => Promise<void>;
  updateParams: (
    updates: Record<string, string>,
    token?: string,
    companyName?: string,
    webConfig?: Partial<BackofficeWebConfig>,
    license?: Partial<Pick<BackofficeLicenseInfo, "version" | "expiryDate" | "workstationLimit">>,
    company?: Partial<Pick<BackofficeCompanyInfo, "companyShortCode" | "locationCode" | "mainLocationCode">>,
    server?: Partial<Pick<BackofficeServerInfo, "dbServer" | "dbPort" | "dbName">>
  ) => Promise<{ ok: boolean; message?: string }>;
}

export const ConfigContext = createContext<ConfigContextValue>({
  config: EMPTY_BACKOFFICE_CONFIG,
  isLoading: false,
  error: null,
  refreshConfig: async () => {},
  updateParams: async () => ({ ok: false }),
});

export function useAppConfig(): ConfigContextValue {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error("useAppConfig must be used within a ConfigProvider");
  }
  return context;
}
