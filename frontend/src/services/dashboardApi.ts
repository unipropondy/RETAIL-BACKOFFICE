// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: src/services/dashboardApi.ts
// Description: Authenticated Dashboard API client with AbortSignal support.
// ==============================================================================

import { getBackendBaseUrl } from "../config/appConfig";
import { DashboardAllResponse } from "../types/dashboard";

export class UnauthorizedError extends Error {
  constructor(message = "Session expired. Please login again.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export interface DashboardFilterParams {
  month: number;
  year: number;
  date?: string;
  fromDate?: string;
  toDate?: string;
  locationCode: string;
}

export async function fetchDashboardAll(
  token: string,
  filters: DashboardFilterParams,
  signal?: AbortSignal
): Promise<DashboardAllResponse> {
  const baseUrl = getBackendBaseUrl();
  const params = new URLSearchParams({
    month: String(filters.month),
    year: String(filters.year),
    locationCode: filters.locationCode || "--All--",
    _t: String(Date.now()),
  });
  if (filters.date) {
    params.set("date", filters.date);
  }
  if (filters.fromDate) {
    params.set("fromDate", filters.fromDate);
  }
  if (filters.toDate) {
    params.set("toDate", filters.toDate);
  }

  const response = await fetch(`${baseUrl}/api/dashboard/all?${params.toString()}`, {
    method: "GET",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    signal,
  });

  if (response.status === 401) {
    const errBody = await response.json().catch(() => ({}));
    throw new UnauthorizedError(errBody?.message || "Session expired. Please login again.");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to load dashboard (${response.status})`);
  }

  return data as DashboardAllResponse;
}
