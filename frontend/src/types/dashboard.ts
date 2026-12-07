// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: src/types/dashboard.ts
// Description: TypeScript interfaces for the migrated Unipro ERP Dashboard API.
// ==============================================================================

export interface DashboardCompany {
  companyCode: string;
  companyShortCode: string;
  companyName: string;
  locationCode: string;
  mainLocationCode: string;
}

export interface DashboardLocation {
  locationCode: string;
  locationName: string;
}

export interface DashboardPermissions {
  canViewSales: boolean;
  canViewPurchase: boolean;
  showCost: boolean;
  canAccessParamMaster?: boolean;
}

export interface SidebarSubItem {
  formCode: string;
  label: string;
  formUrl: string;
}

export interface SidebarModuleDto {
  key: string;
  label: string;
  subItems: SidebarSubItem[];
}

export interface DashboardMetadata {
  company: DashboardCompany;
  currency: string;
  salesDecimalRoundOff: number;
  purchaseDecimalRoundOff: number;
  erpVersion: string;
  locations: DashboardLocation[];
  allowAllLocations: boolean;
  availableYears: number[];
  permissions: DashboardPermissions;
  sidebarModules?: SidebarModuleDto[];
}

export interface DashboardSummary {
  todaySales: number;
  currentWeekSales: number;
  weekSalesGrowthPct: number;
  monthSales: number;
  monthSalesGrowthPct: number;
  totalSales: number;
  todayPurchase: number;
  currentWeekPurchase: number;
  monthPurchase: number;
  totalPurchase: number;
}

export interface LocationSale {
  locationCode: string;
  locationName: string;
  totalSales: number;
}

export interface PaymodeSale {
  payMode: string;
  totalSales: number;
  percentage: number;
}

export interface MonthlySalesPurchase {
  monthNumber: number;
  monthName: string;
  totalSales: number;
  totalPurchase: number;
}

export interface TopItem {
  rank: number;
  itemCode: string;
  itemName: string;
  qty: number;
  amount: number;
}

export interface OutletWeeklyData {
  posSales: Record<string, unknown>[];
  cashSales: Record<string, unknown>[];
  purchase: Record<string, unknown>[];
}

export interface DashboardAllResponse {
  success: boolean;
  filters: {
    month: number;
    year: number;
    locationCode: string;
    isHQ: boolean;
  };
  metadata: DashboardMetadata;
  summary: DashboardSummary;
  locationWiseSales: LocationSale[];
  paymodeWiseSales: PaymodeSale[];
  paymentSummary: PaymodeSale[];
  monthlySalesPurchases: MonthlySalesPurchase[];
  topSalesItems: TopItem[];
  topPurchaseItems: TopItem[];
  outletWeekly: OutletWeeklyData | null;
  generatedAt: string;
}
