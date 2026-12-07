// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: frontend/src/config/configTypes.ts
// Description: Live Backoffice Configuration types matching GET /api/config.
// ==============================================================================

export interface BackofficeServerInfo {
  port: number;
  dbServer: string;
  dbPort: number;
  dbName: string;
  sqlServerReachable: boolean;
}

export interface BackofficeCompanyInfo {
  companyCode: string;
  companyShortCode: string;
  companyName: string;
  locationCode: string;
  mainLocationCode: string;
  hqOrOutlet: "HQ" | "Outlet" | "";
}

export interface BackofficeParams {
  DEFAULTCURRENCY: string;
  UNIPROERP_VERSION: string;
  COMPANYTYPE: string;
  SALESDECIMALROUNDOFF: string;
  PURCHASEDECIMALROUNDOFF: string;
  HAVE_MEMBER_MODULE: string;
  TRANSFER_FOR_MULTIPLE_LOCATION: string;
  ALLOWBUSSINESSPARTNERINOUTLET: string;
  ALLOWPROMOTIONOUTLET: string;
}

export interface BackofficeLicenseInfo {
  version: string;
  expiryDate: string;
  workstationLimit: number;
  terminalCount: number;
}

export interface BackofficeWebConfig {
  gridPageSize: number;
  yearMode: "CurYear" | "CumYear" | string;
  purchasePriceBlock: string;
  salesUploadToHQ: string;
  salesUploadToMall: string;
  salesUploadToMallForUser: string;
  machineId: string;
  ftpIp: string;
  ftpPort: number;
  ftpFolder: string;
  adaptiveUrl: string;
  sessionTimeoutMinutes: number;
}

export interface BackofficeConfigState {
  server: BackofficeServerInfo;
  company: BackofficeCompanyInfo;
  params: BackofficeParams;
  license: BackofficeLicenseInfo;
  webConfig: BackofficeWebConfig;
}

export interface BackofficeConfigApiResponse extends BackofficeConfigState {
  success: boolean;
  message?: string;
}
