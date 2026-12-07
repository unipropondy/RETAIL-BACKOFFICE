// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: frontend/src/config/ConfigProvider.tsx
// Description: Global React Context Provider fetching live Backoffice config
//              from GET /api/config (SQL Server + .env).
// ==============================================================================

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ConfigContext, ConfigContextValue } from "./ConfigContext";
import {
  BackofficeCompanyInfo,
  BackofficeConfigApiResponse,
  BackofficeConfigState,
  BackofficeLicenseInfo,
  BackofficeServerInfo,
  BackofficeWebConfig,
} from "./configTypes";
import { EMPTY_BACKOFFICE_CONFIG, getBackendBaseUrl } from "./appConfig";

interface ConfigProviderProps {
  children: React.ReactNode;
}

export const ConfigProvider: React.FC<ConfigProviderProps> = ({ children }) => {
  const [config, setConfig] = useState<BackofficeConfigState>(EMPTY_BACKOFFICE_CONFIG);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshConfig = useCallback(async (customBaseUrl?: string) => {
    setIsLoading(true);
    setError(null);
    const baseUrl = (customBaseUrl || getBackendBaseUrl()).replace(/\/+$/, "");
    try {
      const res = await fetch(`${baseUrl}/api/config`, { cache: "no-store" });
      const data: BackofficeConfigApiResponse = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Server returned HTTP ${res.status}`);
      }
      setConfig({
        server: data.server,
        company: data.company,
        params: data.params,
        license: data.license,
        webConfig: data.webConfig || EMPTY_BACKOFFICE_CONFIG.webConfig,
      });
    } catch (err: any) {
      setError(err?.message || "Failed to load Backoffice configuration.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshConfig();
  }, [refreshConfig]);

  const updateParams = useCallback(
    async (
      updates: Record<string, string>,
      token?: string,
      companyName?: string,
      webConfig?: Partial<BackofficeWebConfig>,
      license?: Partial<Pick<BackofficeLicenseInfo, "version" | "expiryDate" | "workstationLimit">>,
      company?: Partial<Pick<BackofficeCompanyInfo, "companyShortCode" | "locationCode" | "mainLocationCode">>,
      server?: Partial<Pick<BackofficeServerInfo, "dbServer" | "dbPort" | "dbName">>
    ): Promise<{ ok: boolean; message?: string }> => {
      const baseUrl = getBackendBaseUrl();
      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
        const res = await fetch(`${baseUrl}/api/config`, {
          method: "PUT",
          headers,
          body: JSON.stringify({
            params: updates,
            companyName,
            webConfig,
            license,
            company,
            server,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          return { ok: false, message: data?.message || `HTTP ${res.status}` };
        }
        await refreshConfig(baseUrl);
        return { ok: true, message: data?.message };
      } catch (err: any) {
        return { ok: false, message: err?.message || "Update failed." };
      }
    },
    [refreshConfig]
  );

  const value: ConfigContextValue = useMemo(
    () => ({
      config,
      isLoading,
      error,
      refreshConfig,
      updateParams,
    }),
    [config, isLoading, error, refreshConfig, updateParams]
  );

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
};
