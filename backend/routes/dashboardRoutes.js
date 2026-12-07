// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: routes/dashboardRoutes.js
// Description: Self-contained authenticated Dashboard routes with direct MS SQL
//              Server queries migrated from Welcome.aspx.cs & Welcome_Outlet.aspx.cs.
// ==============================================================================

const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();
const { sql, getPool } = require("../config/db");
const { requireAuth } = require("../middlewares/authMiddleware");
const {
  getParamsByCodes,
  checkParamMasterAccess,
} = require("../services/paramMasterService");

function readRuntimeWebConfig() {
  try {
    const filePath = path.join(__dirname, "..", "config", "backofficeSettings.json");
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8")) || {};
    }
  } catch {
    // ignore
  }
  return {};
}

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const SITE_MASTER_MENU = [
  {
    label: "Administrator",
    hqOnly: true,
    subItems: [
      { formCode: "liCompany", label: "Company" },
      { formCode: "liCountry", label: "Country" },
      { formCode: "liRegion", label: "Region" },
      { formCode: "liLocation", label: "Location" },
      { formCode: "liTerminal", label: "Terminal" },
      { formCode: "liMerchandise", label: "Merchandise" },
      { formCode: "liWarehouse", label: "WareHouse" },
      { formCode: "liParamMaster", label: "Param Master" },
    ],
  },
  {
    label: "Inventory",
    subItems: [
      { formCode: "liDepartment", label: "Department" },
      { formCode: "liCategory", label: "Category" },
      { formCode: "liBrand", label: "Brand" },
      { formCode: "liBin", label: "Bin" },
      { formCode: "liUOM", label: "UOM" },
      { formCode: "liUomConvMaster", label: "UOM Conversion" },
      { formCode: "liOrigin", label: "Origin" },
      { formCode: "liInventoryPRM", label: "Inventory" },
      { formCode: "liInventorySearch", label: "Inventory Search" },
      { formCode: "liLowestCostPurchaseItem", label: "Inventory CostDetails" },
      { formCode: "liQuickItemGroup", label: "Quick Item Group" },
      { formCode: "liQuickItemList", label: "Quick Item List" },
      { formCode: "liSelfTag", label: "Price/Shelf Tag Printing" },
      { formCode: "liBarCode", label: "Barcode Printing" },
      { formCode: "liInventoryReport", label: "Report" },
    ],
  },
  {
    label: "SalesMan",
    subItems: [
      { formCode: "liSalesManMaster", label: "SalesMan Master" },
      { formCode: "liSalesManMonthlyTarget", label: "SalesMan Monthly Target" },
      { formCode: "liSalesManCommissionBrand", label: "Commission In Department" },
      { formCode: "liSalesManCommissionItemWise", label: "Commission In Itemwise" },
      { formCode: "liCommissionReport", label: "Report" },
    ],
  },
  {
    label: "Business Partner",
    subItems: [
      { formCode: "liCustomerGroup", label: "Customer Group" },
      { formCode: "liCustomer", label: "Customer" },
      { formCode: "liCustomerPricing", label: "Customer Pricing" },
      { formCode: "liVendor", label: "Vendor" },
      { formCode: "liVendorPricing", label: "Vendor Pricing" },
      { formCode: "liPaymode", label: "Paymode" },
      { formCode: "liTerms", label: "Terms" },
      { formCode: "liInvoiceDiscount", label: "Invoice Discount" },
      { formCode: "liInvoiceCharges", label: "Invoice Charges" },
      { formCode: "liBank", label: "Bank" },
      { formCode: "liTax", label: "Tax" },
      { formCode: "liAgent", label: "Agent" },
      { formCode: "liMachine", label: "Machine" },
      { formCode: "liBusinessPartnerReport", label: "Report" },
    ],
  },
  {
    label: "Promotion",
    subItems: [
      { formCode: "liPromotion", label: "Promotion" },
      { formCode: "liEventMaster", label: "Event Master" },
      { formCode: "liPromotionReport", label: "Promotion Report" },
    ],
  },
  {
    label: "Purchase",
    subItems: [
      { formCode: "liDirectPurchase", label: "Direct Purchase" },
      { formCode: "liPurchaseOrder", label: "Purchase Order" },
      { formCode: "liGIDPurchase", label: "GID" },
      { formCode: "liPurchaseReturn", label: "Purchase Return" },
      { formCode: "liRepair", label: "Repair" },
      { formCode: "liPurchaseReports", label: "Report" },
    ],
  },
  {
    label: "Sales",
    subItems: [
      { formCode: "liSalesOrder", label: "Sales Order" },
      { formCode: "liDeliveryOrder", label: "Delivery Order" },
      { formCode: "liSalesInvoice", label: "Sales Invoice" },
      { formCode: "liSalesReturn", label: "Sales Return" },
      { formCode: "liSalesReport", label: "Report" },
      { formCode: "liPOSSalesReports", label: "POS Sales Report" },
    ],
  },
  {
    label: "Stock",
    subItems: [
      { formCode: "liStockAdjustmentMaster", label: "Stock Adj Master" },
      { formCode: "liStockAdjustment", label: "Stock Adjustment" },
      { formCode: "liDownloadStockTake", label: "Download Stock Take" },
      { formCode: "liStockTake", label: "Stock Take" },
      { formCode: "liStockTakeUpdation", label: "Stock Take Updation" },
      { formCode: "liStockReport", label: "Report" },
      { formCode: "liStockTakeReport", label: "StockTake Report" },
    ],
  },
  {
    label: "Management",
    subItems: [
      { formCode: "liProfitReport", label: "Profit Report" },
      { formCode: "liSalesPerformance", label: "Sales Performance Report" },
      { formCode: "liSalesAnalysis", label: "Sales Analysis" },
      { formCode: "liGraphicalSalesAnalysis", label: "Graphical Sales Analysis" },
      { formCode: "liOutletConsolidatedReport", label: "Outlet Consolidated Report" },
    ],
  },
  {
    label: "Daily Procedure",
    subItems: [
      { formCode: "liDayEndProcess", label: "Day End Process" },
      { formCode: "liProcessMemberTransaction", label: "Process Member Transaction" },
      { formCode: "liMallMangement", label: "Mall Management" },
    ],
  },
  {
    label: "Security",
    subItems: [
      { formCode: "liUserGroup", label: "User Group" },
      { formCode: "liCashierGroup", label: "Cashier Group" },
      { formCode: "liUserMaster", label: "User Master" },
      { formCode: "liUserPermission", label: "User Permission" },
      { formCode: "liEmailSettings", label: "Email Settings" },
      { formCode: "liPOSUserPermission", label: "Cashier Permission" },
      { formCode: "liUserPermissionReport", label: "Report" },
      { formCode: "liSettings", label: "Setting" },
    ],
  },
  {
    label: "Utility",
    subItems: [
      { formCode: "limonthendstock", label: "Month End Stock" },
    ],
  },
  {
    label: "Issue Registration",
    hqOnly: true,
    subItems: [
      { formCode: "liIssueRegistration", label: "Issue Registration" },
    ],
  },
];

function trimStr(val) {
  return val === null || val === undefined ? "" : String(val).trim();
}

function toNumber(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function validateFilters(query = {}, user = {}) {
  const now = new Date();
  const rawMonth = query.month !== undefined ? parseInt(query.month, 10) : now.getMonth() + 1;
  const rawYear = query.year !== undefined ? parseInt(query.year, 10) : now.getFullYear();

  if (Number.isNaN(rawMonth) || rawMonth < 1 || rawMonth > 12) {
    const err = new Error("Invalid month parameter. Must be between 1 and 12.");
    err.statusCode = 400;
    throw err;
  }

  if (Number.isNaN(rawYear) || rawYear < 1950 || rawYear > 2100) {
    const err = new Error("Invalid year parameter. Must be between 1950 and 2100.");
    err.statusCode = 400;
    throw err;
  }

  const maxDayInMonth = new Date(rawYear, rawMonth, 0).getDate();
  let asOfDate = new Date(
    Date.UTC(
      rawYear,
      rawMonth - 1,
      Math.min(now.getDate(), maxDayInMonth)
    )
  );

  if (query.date) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(query.date).trim());
    if (!m) {
      const err = new Error("Invalid date parameter. Expected YYYY-MM-DD.");
      err.statusCode = 400;
      throw err;
    }
    const y = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10);
    const d = parseInt(m[3], 10);
    const maxD = new Date(y, mo, 0).getDate();
    if (mo < 1 || mo > 12 || d < 1 || d > maxD) {
      const err = new Error("Invalid calendar date.");
      err.statusCode = 400;
      throw err;
    }
    asOfDate = new Date(Date.UTC(y, mo - 1, d));
  } else if (query.day !== undefined) {
    const rawDay = parseInt(query.day, 10);
    if (Number.isNaN(rawDay) || rawDay < 1 || rawDay > maxDayInMonth) {
      const err = new Error(`Invalid day parameter. Must be between 1 and ${maxDayInMonth}.`);
      err.statusCode = 400;
      throw err;
    }
    asOfDate = new Date(Date.UTC(rawYear, rawMonth - 1, rawDay));
  }

  const parseIsoDate = (rawVal, label) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(rawVal).trim());
    if (!m) {
      const err = new Error(`Invalid ${label} parameter. Expected YYYY-MM-DD.`);
      err.statusCode = 400;
      throw err;
    }
    const y = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10);
    const d = parseInt(m[3], 10);
    const maxD = new Date(y, mo, 0).getDate();
    if (y < 1950 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > maxD) {
      const err = new Error(`Invalid ${label} calendar date.`);
      err.statusCode = 400;
      throw err;
    }
    return new Date(Date.UTC(y, mo - 1, d));
  };

  let fromDate = asOfDate;
  let toDate = asOfDate;
  let hasCustomRange = false;
  let effectiveMonth = rawMonth;
  let effectiveYear = rawYear;

  if (query.fromDate || query.toDate) {
    hasCustomRange = true;
    fromDate = query.fromDate ? parseIsoDate(query.fromDate, "fromDate") : parseIsoDate(query.toDate, "toDate");
    toDate = query.toDate ? parseIsoDate(query.toDate, "toDate") : fromDate;
    if (fromDate.getTime() > toDate.getTime()) {
      const err = new Error("From Date cannot be later than To Date.");
      err.statusCode = 400;
      throw err;
    }
    asOfDate = toDate;
    effectiveMonth = toDate.getUTCMonth() + 1;
    effectiveYear = toDate.getUTCFullYear();
  }

  const isHQ = trimStr(user.hqOrOutlet).toUpperCase() === "HQ";
  const userLoc = trimStr(user.locationCode);
  let locationCode = trimStr(query.locationCode || "--All--");
  if (!locationCode) locationCode = "--All--";

  // Enforce branch isolation for non-HQ (Outlet) users
  if (!isHQ) {
    if (locationCode !== "--All--" && locationCode !== userLoc) {
      const err = new Error("Access denied: you are not authorized to view another branch's data.");
      err.statusCode = 403;
      throw err;
    }
    locationCode = userLoc || "--All--";
  }

  return {
    month: effectiveMonth,
    year: effectiveYear,
    asOfDate,
    fromDate,
    toDate,
    hasCustomRange,
    locationCode,
    isAllLocations: locationCode === "--All--",
    isHQ,
  };
}

// EXEC dbo.sp_Load_UserValidation @UserCode
async function getUserDashboardPermissions(pool, user) {
  const userCode = trimStr(user?.userCode);
  if (!userCode) {
    return { canViewSales: false, canViewPurchase: false, showCost: false };
  }

  const result = await pool
    .request()
    .input("UserCode", sql.VarChar(10), userCode)
    .execute("sp_Load_UserValidation");

  if (!result.recordsets || result.recordsets.length < 2) {
    return { canViewSales: false, canViewPurchase: false, showCost: false };
  }

  const rawShowCost = Boolean(result.recordsets[0]?.[0]?.ShowCost);
  const runtimeCfg = readRuntimeWebConfig();
  const purchasePriceBlock = String(
    runtimeCfg.purchasePriceBlock ?? process.env.PURCHASE_PRICE_BLOCK ?? "1"
  );
  const showCost = purchasePriceBlock === "1" && !user?.isAdmin ? false : rawShowCost;
  const perms = result.recordsets[1] || [];
  const hasRead = (formCode) =>
    perms.some(
      (p) =>
        trimStr(p.FormCode).toLowerCase() === formCode.toLowerCase() &&
        trimStr(p.AllowRead).toUpperCase() === "Y"
    );

  return {
    // RBAC restrictions deferred until all screens are complete
    canViewSales: true,
    canViewPurchase: true,
    showCost,
  };
}

async function queryMetadata(pool, user) {
  const isHQ = trimStr(user?.hqOrOutlet).toUpperCase() === "HQ";
  const userLoc = trimStr(user?.locationCode);
  const userCode = trimStr(user?.userCode);

  const [companyRes, paramMap, locRes, yearsRes, perms, paramMasterAccess, formsRes] = await Promise.all([
    pool.request().query(`
      SELECT TOP 1
        RTRIM(LTRIM(CompanyCode)) AS CompanyCode,
        RTRIM(LTRIM(CompanyShortCode)) AS CompanyShortCode,
        RTRIM(LTRIM(CompanyName)) AS CompanyName,
        RTRIM(LTRIM(LocationCode)) AS LocationCode,
        RTRIM(LTRIM(MainLocationCode)) AS MainLocationCode
      FROM dbo.tblMaCompany
    `),
    getParamsByCodes(pool, [
      "DEFAULTCURRENCY",
      "UNIPROERP VERSION",
      "COMPANYTYPE",
      "SALESDECIMALROUNDOFF",
      "PURCHASEDECIMALROUNDOFF",
      "HAVE MEMBER MODULE",
      "TRANSFER FOR MULTIPLE LOCATION",
      "ALLOWBUSSINESSPARTNERINOUTLET",
      "ALLOWPROMOTIONOUTLET",
    ]),
    pool
      .request()
      .input("LocCode", sql.VarChar(20), userLoc)
      .query(
        isHQ
          ? `SELECT RTRIM(LTRIM(LocationCode)) AS locationCode, RTRIM(LTRIM(LocationName)) AS locationName FROM dbo.tblMaLocation ORDER BY LocationName`
          : `SELECT RTRIM(LTRIM(LocationCode)) AS locationCode, RTRIM(LTRIM(LocationName)) AS locationName FROM dbo.tblMaLocation WHERE RTRIM(LTRIM(LocationCode)) = @LocCode ORDER BY LocationName`
      ),
    pool.request().query(`
      SELECT DISTINCT YEAR(OrderDate) AS yr
      FROM dbo.SalesPurchase
      WHERE OrderDate IS NOT NULL
      ORDER BY yr DESC
    `),
    getUserDashboardPermissions(pool, user),
    checkParamMasterAccess(pool, user, "read"),
    pool
      .request()
      .input("UserCode", sql.VarChar(50), userCode)
      .query(`
        SELECT
          RTRIM(LTRIM(F.Module)) AS moduleName,
          RTRIM(LTRIM(F.FormName)) AS formCode,
          RTRIM(LTRIM(ISNULL(NULLIF(F.FormDescription, ''), F.FormName))) AS formDescription,
          RTRIM(LTRIM(ISNULL(F.FormUrl, ''))) AS formUrl,
          ISNULL(F.STANDARD, 0) AS isStandard,
          ISNULL(F.PREMIUM, 0) AS isPremium,
          UPPER(RTRIM(LTRIM(ISNULL(P.AllowRead, 'N')))) AS allowRead
        FROM dbo.tblMaForms F
        LEFT JOIN dbo.tblMaUserPermission P
          ON RTRIM(LTRIM(P.FormCode)) = RTRIM(LTRIM(F.FormName))
         AND P.UserGroupCode = (
           SELECT TOP 1 UserGroupCode FROM dbo.tblMaUserMaster WHERE UserCode = @UserCode
         )
        WHERE NULLIF(RTRIM(LTRIM(ISNULL(F.Module, ''))), '') IS NOT NULL
        ORDER BY F.Module, F.FormDescription
      `),
  ]);

  const runtimeCfg = readRuntimeWebConfig();
  const licenseVersion = String(
    runtimeCfg.licenseVersion || process.env.LICENSE_VERSION || "PRM"
  ).toUpperCase();
  const isStandardEdition = licenseVersion === "STD";

  // Group ALL eligible dbo.tblMaForms records dynamically by Module (preserving Site.Master order)
  const moduleOrderMap = new Map();
  const hqOnlyModules = new Set();
  SITE_MASTER_MENU.forEach((m, idx) => {
    const key = m.label.toLowerCase();
    moduleOrderMap.set(key, {
      order: idx,
      label: m.label,
      subOrder: new Map(m.subItems.map((s, sIdx) => [s.formCode.toLowerCase(), sIdx])),
    });
    if (m.hqOnly) hqOnlyModules.add(key);
  });

  const groupedByModule = new Map();
  for (const row of formsRes.recordset || []) {
    const modName = trimStr(row.moduleName);
    const code = trimStr(row.formCode);
    if (!modName || !code) continue;

    const enabledForEdition = isStandardEdition
      ? Boolean(row.isStandard)
      : Boolean(row.isPremium);
    if (!enabledForEdition) continue;

    const modKey = modName.toLowerCase();
    if (!isHQ) {
      if (hqOnlyModules.has(modKey)) continue;
      if (modKey === "promotion" && paramMap.ALLOWPROMOTIONOUTLET !== "1") continue;
      if (modKey === "business partner" && paramMap.ALLOWBUSSINESSPARTNERINOUTLET !== "1") continue;
    }

    if (!groupedByModule.has(modKey)) {
      const known = moduleOrderMap.get(modKey);
      groupedByModule.set(modKey, {
        key: modKey.replace(/[^a-z0-9]+/g, "_"),
        label: known ? known.label : modName,
        order: known ? known.order : 999,
        seenCodes: new Set(),
        subItems: [],
      });
    }

    const bucket = groupedByModule.get(modKey);
    const codeLower = code.toLowerCase();
    if (!bucket.seenCodes.has(codeLower)) {
      bucket.seenCodes.add(codeLower);
      bucket.subItems.push({
        formCode: code,
        label: trimStr(row.formDescription) || code,
        formUrl: trimStr(row.formUrl),
      });
    }
  }

  // Ensure Param Master is accessible under Administrator for HQ Admin even if not seeded in tblMaForms
  if (isHQ && Boolean(user?.isAdmin)) {
    const adminBucket = groupedByModule.get("administrator");
    if (adminBucket && !adminBucket.seenCodes.has("liparammaster")) {
      adminBucket.seenCodes.add("liparammaster");
      adminBucket.subItems.push({
        formCode: "liParamMaster",
        label: "Param Master",
        formUrl: "~/ParamMaster.aspx",
      });
    }
  }

  const sortedSidebarModules = Array.from(groupedByModule.values())
    .filter((m) => m.subItems.length > 0)
    .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label))
    .map((m) => {
      const known = moduleOrderMap.get(m.label.toLowerCase());
      const subItems = [...m.subItems].sort((a, b) => {
        const oa = known?.subOrder.get(a.formCode.toLowerCase()) ?? 999;
        const ob = known?.subOrder.get(b.formCode.toLowerCase()) ?? 999;
        return oa - ob || a.label.localeCompare(b.label);
      });
      return { key: m.key, label: m.label, subItems };
    });

  const companyRow = companyRes.recordset?.[0] || {};
  const locations = locRes.recordset || [];
  const availableYears = (yearsRes.recordset || [])
    .map((r) => Number(r.yr))
    .filter((y) => !Number.isNaN(y));
  const currentYear = new Date().getFullYear();
  if (!availableYears.includes(currentYear)) {
    availableYears.unshift(currentYear);
  }

  const parsedSalesDecimals = parseInt(paramMap.SALESDECIMALROUNDOFF, 10);
  const parsedPurDecimals = parseInt(paramMap.PURCHASEDECIMALROUNDOFF, 10);

  return {
    company: {
      companyCode: trimStr(companyRow.CompanyCode),
      companyShortCode: trimStr(companyRow.CompanyShortCode),
      companyName: trimStr(companyRow.CompanyName),
      locationCode: trimStr(companyRow.LocationCode),
      mainLocationCode: trimStr(companyRow.MainLocationCode),
    },
    currency: paramMap.DEFAULTCURRENCY || "SGD",
    salesDecimalRoundOff: Number.isFinite(parsedSalesDecimals) ? parsedSalesDecimals : 2,
    purchaseDecimalRoundOff: Number.isFinite(parsedPurDecimals) ? parsedPurDecimals : 4,
    yearMode: String(readRuntimeWebConfig().yearMode ?? process.env.YEAR_MODE ?? "CurYear"),
    purchasePriceBlock: String(
      readRuntimeWebConfig().purchasePriceBlock ?? process.env.PURCHASE_PRICE_BLOCK ?? "1"
    ),
    erpVersion: paramMap["UNIPROERP VERSION"] || "",
    locations,
    allowAllLocations: isHQ && locations.length > 0,
    availableYears,
    permissions: {
      ...perms,
      canAccessParamMaster: Boolean(paramMasterAccess?.allowed),
    },
    sidebarModules: sortedSidebarModules,
  };
}

async function querySummary(pool, filters, perms) {
  const { month, year, asOfDate, fromDate, toDate, hasCustomRange, locationCode, isAllLocations } = filters;
  const salesLocFilter = isAllLocations ? "" : " AND RTRIM(LTRIM(LocationCode)) = @LocCode";
  const purLocFilter = isAllLocations ? "" : " AND RTRIM(LTRIM(ToLocation)) = @LocCode";
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevMonthYear = month === 1 ? year - 1 : year;
  const salesTodayCond = hasCustomRange
    ? "CAST(InvoiceDate AS DATE) BETWEEN CAST(@FromDate AS DATE) AND CAST(@ToDate AS DATE)"
    : "CAST(InvoiceDate AS DATE) = CAST(@AsOfDate AS DATE)";
  const purTodayCond = hasCustomRange
    ? "CAST(GidDate AS DATE) BETWEEN CAST(@FromDate AS DATE) AND CAST(@ToDate AS DATE)"
    : "CAST(GidDate AS DATE) = CAST(@AsOfDate AS DATE)";

  const query = `
    SELECT
      (SELECT ISNULL(SUM(NetTotal), 0) FROM dbo.vwSalesHeader
       WHERE ${salesTodayCond}${salesLocFilter}) AS TodaySales,

      (SELECT ISNULL(SUM(NetTotal), 0) FROM dbo.vwSalesHeader
       WHERE CAST(InvoiceDate AS DATE) BETWEEN DATEADD(DAY, -DATEPART(WEEKDAY, @AsOfDate) + 1, CAST(@AsOfDate AS DATE))
         AND CAST(@AsOfDate AS DATE)${salesLocFilter}) AS CurrentWeekSales,

      (SELECT ISNULL(SUM(NetTotal), 0) FROM dbo.vwSalesHeader
       WHERE CAST(InvoiceDate AS DATE) BETWEEN DATEADD(DAY, -DATEPART(WEEKDAY, @AsOfDate) - 6, CAST(@AsOfDate AS DATE))
         AND DATEADD(DAY, -DATEPART(WEEKDAY, @AsOfDate), CAST(@AsOfDate AS DATE))${salesLocFilter}) AS PrevWeekSales,

      (SELECT ISNULL(SUM(NetTotal), 0) FROM dbo.vwSalesHeader
       WHERE 1=1${salesLocFilter}) AS TotalSales,

      (SELECT ISNULL(SUM(NetTotal), 0) FROM dbo.vwSalesHeader
       WHERE MONTH(InvoiceDate) = @Month AND YEAR(InvoiceDate) = @Year${salesLocFilter}) AS MonthSales,

      (SELECT ISNULL(SUM(NetTotal), 0) FROM dbo.vwSalesHeader
       WHERE MONTH(InvoiceDate) = @PrevMonth AND YEAR(InvoiceDate) = @PrevMonthYear${salesLocFilter}) AS PrevMonthSales,

      (SELECT ISNULL(SUM(NetTotal), 0) FROM dbo.tblPurchaseGidHeader
       WHERE ${purTodayCond} AND isPosted = 1${purLocFilter}) AS TodayPurchase,

      (SELECT ISNULL(SUM(NetTotal), 0) FROM dbo.tblPurchaseGidHeader
       WHERE CAST(GidDate AS DATE) BETWEEN DATEADD(DAY, -DATEPART(WEEKDAY, @AsOfDate) + 1, CAST(@AsOfDate AS DATE))
         AND CAST(@AsOfDate AS DATE) AND isPosted = 1${purLocFilter}) AS CurrentWeekPurchase,

      (SELECT ISNULL(SUM(NetTotal), 0) FROM dbo.tblPurchaseGidHeader
       WHERE isPosted = 1${purLocFilter}) AS TotalPurchase,

      (SELECT ISNULL(SUM(NetTotal), 0) FROM dbo.tblPurchaseGidHeader
       WHERE MONTH(GidDate) = @Month AND YEAR(GidDate) = @Year AND isPosted = 1${purLocFilter}) AS MonthPurchase
  `;

  const req = pool
    .request()
    .input("Month", sql.Int, month)
    .input("Year", sql.Int, year)
    .input("PrevMonth", sql.Int, prevMonth)
    .input("PrevMonthYear", sql.Int, prevMonthYear)
    .input("AsOfDate", sql.Date, asOfDate)
    .input("FromDate", sql.Date, fromDate)
    .input("ToDate", sql.Date, toDate);

  if (!isAllLocations) req.input("LocCode", sql.VarChar(20), locationCode);

  const res = await req.query(query);
  const row = res.recordset?.[0] || {};

  const todaySales = perms.canViewSales ? toNumber(row.TodaySales) : 0;
  const currentWeekSales = perms.canViewSales ? toNumber(row.CurrentWeekSales) : 0;
  const prevWeekSales = perms.canViewSales ? toNumber(row.PrevWeekSales) : 0;
  const totalSales = perms.canViewSales ? toNumber(row.TotalSales) : 0;
  const monthSales = perms.canViewSales ? toNumber(row.MonthSales) : 0;
  const prevMonthSales = perms.canViewSales ? toNumber(row.PrevMonthSales) : 0;

  const todayPurchase = perms.canViewPurchase ? toNumber(row.TodayPurchase) : 0;
  const currentWeekPurchase = perms.canViewPurchase ? toNumber(row.CurrentWeekPurchase) : 0;
  const totalPurchase = perms.canViewPurchase ? toNumber(row.TotalPurchase) : 0;
  const monthPurchase = perms.canViewPurchase ? toNumber(row.MonthPurchase) : 0;

  const calcGrowthPct = (curr, prev) => {
    if (!prev || prev === 0) return curr > 0 ? 100 : 0;
    return Number((((curr - prev) / Math.abs(prev)) * 100).toFixed(2));
  };

  return {
    todaySales,
    currentWeekSales,
    weekSalesGrowthPct: calcGrowthPct(currentWeekSales, prevWeekSales),
    monthSales,
    monthSalesGrowthPct: calcGrowthPct(monthSales, prevMonthSales),
    totalSales,
    todayPurchase,
    currentWeekPurchase,
    monthPurchase,
    totalPurchase,
  };
}

async function queryLocationWiseSales(pool, filters, perms) {
  if (!perms.canViewSales) return [];
  const { asOfDate, fromDate, toDate, hasCustomRange, locationCode, isAllLocations } = filters;
  const locFilter = isAllLocations ? "" : " AND RTRIM(LTRIM(H.LocationCode)) = @LocCode";
  const dateCond = hasCustomRange
    ? "CAST(H.invoiceDate AS DATE) BETWEEN CAST(@FromDate AS DATE) AND CAST(@ToDate AS DATE)"
    : "CAST(H.invoiceDate AS DATE) = CAST(@AsOfDate AS DATE)";

  const query = `
    SELECT
      RTRIM(LTRIM(ISNULL(H.LocationCode, ''))) AS locationCode,
      RTRIM(LTRIM(COALESCE(NULLIF(L.LocationName, ''), H.LocationCode, 'Unknown'))) AS locationName,
      ISNULL(SUM(H.NetTotal), 0) AS totalSales
    FROM dbo.vwSalesHeader H
    LEFT JOIN dbo.tblMaLocation L
      ON RTRIM(LTRIM(H.LocationCode)) = RTRIM(LTRIM(L.LocationCode))
    WHERE ${dateCond}${locFilter}
    GROUP BY H.LocationCode, L.LocationName
    ORDER BY totalSales DESC
  `;

  const req = pool
    .request()
    .input("AsOfDate", sql.Date, asOfDate)
    .input("FromDate", sql.Date, fromDate)
    .input("ToDate", sql.Date, toDate);
  if (!isAllLocations) req.input("LocCode", sql.VarChar(20), locationCode);
  const res = await req.query(query);

  return (res.recordset || []).map((r) => ({
    locationCode: trimStr(r.locationCode),
    locationName: trimStr(r.locationName) || trimStr(r.locationCode),
    totalSales: toNumber(r.totalSales),
  }));
}

async function queryPaymodeWiseSales(pool, filters, perms) {
  if (!perms.canViewSales) return [];
  const { asOfDate, fromDate, toDate, hasCustomRange, locationCode, isAllLocations } = filters;
  const locFilter = isAllLocations ? "" : " AND RTRIM(LTRIM(B.LocationCode)) = @LocCode";
  const dateCond = hasCustomRange
    ? "CAST(A.InvoiceDate AS DATE) BETWEEN CAST(@FromDate AS DATE) AND CAST(@ToDate AS DATE)"
    : "CAST(A.InvoiceDate AS DATE) = CAST(@AsOfDate AS DATE)";

  const query = `
    SELECT
      RTRIM(LTRIM(ISNULL(A.PayMode, 'Other'))) AS payMode,
      ISNULL(SUM(A.Amount), 0) AS totalSales
    FROM dbo.vwPayModeDetail A
    INNER JOIN dbo.vwSalesHeader B ON A.InvoiceNo = B.InvoiceNo
    WHERE ${dateCond}${locFilter}
    GROUP BY A.PayMode
    ORDER BY SUM(A.Amount) DESC
  `;

  const req = pool
    .request()
    .input("AsOfDate", sql.Date, asOfDate)
    .input("FromDate", sql.Date, fromDate)
    .input("ToDate", sql.Date, toDate);
  if (!isAllLocations) req.input("LocCode", sql.VarChar(20), locationCode);
  const res = await req.query(query);

  const rows = (res.recordset || []).map((r) => ({
    payMode: trimStr(r.payMode) || "Other",
    totalSales: toNumber(r.totalSales),
  }));
  const grandTotal = rows.reduce((acc, r) => acc + r.totalSales, 0);
  return rows.map((r) => ({
    ...r,
    percentage: grandTotal > 0 ? Number(((r.totalSales / grandTotal) * 100).toFixed(1)) : 0,
  }));
}

async function queryPaymentSummary(pool, filters, perms) {
  if (!perms.canViewSales) return [];
  const { month, year, fromDate, toDate, hasCustomRange, locationCode, isAllLocations } = filters;
  const locFilter = isAllLocations ? "" : " AND RTRIM(LTRIM(B.LocationCode)) = @LocCode";
  const dateCond = hasCustomRange
    ? "CAST(A.InvoiceDate AS DATE) BETWEEN CAST(@FromDate AS DATE) AND CAST(@ToDate AS DATE)"
    : "MONTH(A.InvoiceDate) = @Month AND YEAR(A.InvoiceDate) = @Year";

  const query = `
    SELECT
      RTRIM(LTRIM(ISNULL(A.PayMode, 'Other'))) AS payMode,
      ISNULL(SUM(A.Amount), 0) AS totalSales
    FROM dbo.vwPayModeDetail A
    INNER JOIN dbo.vwSalesHeader B ON A.InvoiceNo = B.InvoiceNo
    WHERE ${dateCond}${locFilter}
    GROUP BY A.PayMode
    ORDER BY SUM(A.Amount) DESC
  `;

  const req = pool
    .request()
    .input("Month", sql.Int, month)
    .input("Year", sql.Int, year)
    .input("FromDate", sql.Date, fromDate)
    .input("ToDate", sql.Date, toDate);
  if (!isAllLocations) req.input("LocCode", sql.VarChar(20), locationCode);
  const res = await req.query(query);

  const rows = (res.recordset || []).map((r) => ({
    payMode: trimStr(r.payMode) || "Other",
    totalSales: toNumber(r.totalSales),
  }));
  const grandTotal = rows.reduce((acc, r) => acc + r.totalSales, 0);
  return rows.map((r) => ({
    ...r,
    percentage: grandTotal > 0 ? Number(((r.totalSales / grandTotal) * 100).toFixed(1)) : 0,
  }));
}

async function queryMonthlySalesPurchases(pool, filters, perms) {
  if (!perms.canViewSales && !perms.canViewPurchase) {
    return MONTH_NAMES.map((m, idx) => ({
      monthNumber: idx + 1,
      monthName: m,
      totalSales: 0,
      totalPurchase: 0,
    }));
  }

  const { year, locationCode, isAllLocations } = filters;
  const locFilter = isAllLocations ? "" : " AND RTRIM(LTRIM(Loc)) = @LocCode";
  const salesSelect = perms.canViewSales ? "ISNULL(SUM(SalesAmount), 0)" : "0";
  const purSelect = perms.canViewPurchase ? "ISNULL(SUM(PurchaseAmount), 0)" : "0";

  const runtimeCfg = readRuntimeWebConfig();
  const yearMode = String(runtimeCfg.yearMode ?? process.env.YEAR_MODE ?? "CurYear");
  const yearOperator = yearMode === "CumYear" ? "<=" : "=";

  const query = `
    SELECT
      MONTH(OrderDate) AS monthNumber,
      ${salesSelect} AS totalSales,
      ${purSelect} AS totalPurchase
    FROM dbo.SalesPurchase
    WHERE YEAR(OrderDate) ${yearOperator} @Year${locFilter}
    GROUP BY MONTH(OrderDate)
    ORDER BY MONTH(OrderDate)
  `;

  const req = pool.request().input("Year", sql.Int, year);
  if (!isAllLocations) req.input("LocCode", sql.VarChar(20), locationCode);
  const res = await req.query(query);

  const byMonth = new Map();
  for (const r of res.recordset || []) {
    byMonth.set(Number(r.monthNumber), {
      totalSales: toNumber(r.totalSales),
      totalPurchase: toNumber(r.totalPurchase),
    });
  }

  return MONTH_NAMES.map((name, idx) => {
    const mNum = idx + 1;
    const found = byMonth.get(mNum) || { totalSales: 0, totalPurchase: 0 };
    return {
      monthNumber: mNum,
      monthName: name,
      totalSales: found.totalSales,
      totalPurchase: found.totalPurchase,
    };
  });
}

async function queryTopSalesItems(pool, filters, perms) {
  if (!perms.canViewSales) return [];
  const { month, year, fromDate, toDate, hasCustomRange, locationCode, isAllLocations } = filters;
  const locFilter = isAllLocations ? "" : " AND RTRIM(LTRIM(b.LocationCode)) = @LocCode";
  const dateCond = hasCustomRange
    ? "CAST(b.invoiceDate AS DATE) BETWEEN CAST(@FromDate AS DATE) AND CAST(@ToDate AS DATE)"
    : "MONTH(b.invoiceDate) = @Month AND YEAR(b.invoiceDate) = @Year";

  const query = `
    SELECT TOP 10
      MAX(RTRIM(LTRIM(ISNULL(a.InventoryCode, '')))) AS itemCode,
      RTRIM(LTRIM(ISNULL(a.Description, ''))) AS itemName,
      ISNULL(SUM(a.NetAmount), 0) AS amount,
      ISNULL(SUM(a.Qty), 0) AS qty
    FROM dbo.vwSalesDetail a
    INNER JOIN dbo.vwSalesHeader b ON a.InvoiceNo = b.InvoiceNo
    WHERE ${dateCond}${locFilter}
    GROUP BY a.Description
    ORDER BY SUM(a.NetAmount) DESC
  `;

  const req = pool
    .request()
    .input("Month", sql.Int, month)
    .input("Year", sql.Int, year)
    .input("FromDate", sql.Date, fromDate)
    .input("ToDate", sql.Date, toDate);
  if (!isAllLocations) req.input("LocCode", sql.VarChar(20), locationCode);
  const res = await req.query(query);

  return (res.recordset || []).map((r, idx) => ({
    rank: idx + 1,
    itemCode: trimStr(r.itemCode),
    itemName: trimStr(r.itemName),
    qty: toNumber(r.qty),
    amount: toNumber(r.amount),
  }));
}

async function queryTopPurchaseItems(pool, filters, perms) {
  if (!perms.canViewPurchase) return [];
  const { month, year, fromDate, toDate, hasCustomRange, locationCode, isAllLocations } = filters;
  const locFilter = isAllLocations ? "" : " AND RTRIM(LTRIM(b.ToLocation)) = @LocCode";
  const dateCond = hasCustomRange
    ? "CAST(b.GidDate AS DATE) BETWEEN CAST(@FromDate AS DATE) AND CAST(@ToDate AS DATE)"
    : "MONTH(b.GidDate) = @Month AND YEAR(b.GidDate) = @Year";

  const query = `
    SELECT TOP 10
      MAX(RTRIM(LTRIM(ISNULL(a.InventoryCode, '')))) AS itemCode,
      RTRIM(LTRIM(ISNULL(a.Description, ''))) AS itemName,
      ISNULL(SUM(a.TotalValue), 0) AS amount,
      ISNULL(SUM(ISNULL(a.LReceiptQty, 0) + ISNULL(a.WReceiptQty, 0) + ISNULL(a.FOCReceiptQty, 0)), 0) AS qty
    FROM dbo.tblPurchaseGidDetail a
    INNER JOIN dbo.tblPurchaseGidHeader b ON a.GidNo = b.GidNo
    WHERE ${dateCond} AND b.isPosted = 1${locFilter}
    GROUP BY a.Description
    ORDER BY SUM(a.TotalValue) DESC
  `;

  const req = pool
    .request()
    .input("Month", sql.Int, month)
    .input("Year", sql.Int, year)
    .input("FromDate", sql.Date, fromDate)
    .input("ToDate", sql.Date, toDate);
  if (!isAllLocations) req.input("LocCode", sql.VarChar(20), locationCode);
  const res = await req.query(query);

  return (res.recordset || []).map((r, idx) => ({
    rank: idx + 1,
    itemCode: trimStr(r.itemCode),
    itemName: trimStr(r.itemName),
    qty: toNumber(r.qty),
    amount: toNumber(r.amount),
  }));
}

async function queryOutletWeeklyData(pool) {
  const [posRes, cashRes, purRes] = await Promise.all([
    pool.request().query(`SELECT * FROM dbo.tblwtemppossales`),
    pool.request().query(`SELECT * FROM dbo.tblwtempcashsales`),
    pool.request().query(`SELECT * FROM dbo.tblwtempPurchase`),
  ]);

  return {
    posSales: posRes.recordset || [],
    cashSales: cashRes.recordset || [],
    purchase: purRes.recordset || [],
  };
}

function handleRouteError(res, error, context) {
  const status = error.statusCode || 500;
  console.error(`❌ [DASHBOARD ${context} ERROR]:`, error.message);
  return res.status(status).json({
    success: false,
    message: error.message || "Failed to load dashboard data.",
  });
}

async function withDbFiltersAndPerms(req, res, context, handler) {
  try {
    const pool = await getPool();
    if (!pool) {
      return res.status(503).json({
        success: false,
        message: "Database connection unavailable. Please check SQL Server.",
      });
    }
    const filters = validateFilters(req.query, req.user);
    const perms = await getUserDashboardPermissions(pool, req.user);
    const data = await handler(pool, filters, perms);
    return res.status(200).json({
      success: true,
      filters: {
        month: filters.month,
        year: filters.year,
        locationCode: filters.locationCode,
      },
      data,
    });
  } catch (error) {
    return handleRouteError(res, error, context);
  }
}

module.exports = function (jwtSecret) {
  router.use(requireAuth(jwtSecret));

  router.get("/all", async (req, res) => {
    try {
      const pool = await getPool();
      if (!pool) {
        return res.status(503).json({
          success: false,
          message: "Database connection unavailable. Please check SQL Server.",
        });
      }

      const filters = validateFilters(req.query, req.user);
      const metadata = await queryMetadata(pool, req.user);
      const perms = metadata.permissions;

      const [
        summary,
        locationWiseSales,
        paymodeWiseSales,
        paymentSummary,
        monthlySalesPurchases,
        topSalesItems,
        topPurchaseItems,
        outletWeekly,
      ] = await Promise.all([
        querySummary(pool, filters, perms),
        queryLocationWiseSales(pool, filters, perms),
        queryPaymodeWiseSales(pool, filters, perms),
        queryPaymentSummary(pool, filters, perms),
        queryMonthlySalesPurchases(pool, filters, perms),
        queryTopSalesItems(pool, filters, perms),
        queryTopPurchaseItems(pool, filters, perms),
        filters.isHQ ? Promise.resolve(null) : queryOutletWeeklyData(pool),
      ]);

      return res.status(200).json({
        success: true,
        filters: {
          month: filters.month,
          year: filters.year,
          fromDate: filters.fromDate.toISOString().slice(0, 10),
          toDate: filters.toDate.toISOString().slice(0, 10),
          hasCustomRange: filters.hasCustomRange,
          locationCode: filters.locationCode,
          isHQ: filters.isHQ,
        },
        metadata,
        summary,
        locationWiseSales,
        paymodeWiseSales,
        paymentSummary,
        monthlySalesPurchases,
        topSalesItems,
        topPurchaseItems,
        outletWeekly,
        generatedAt: new Date().toISOString(),
      });
    } catch (error) {
      return handleRouteError(res, error, "ALL");
    }
  });

  router.get("/metadata", async (req, res) => {
    try {
      const pool = await getPool();
      if (!pool) {
        return res.status(503).json({
          success: false,
          message: "Database connection unavailable. Please check SQL Server.",
        });
      }
      const metadata = await queryMetadata(pool, req.user);
      return res.status(200).json({ success: true, metadata });
    } catch (error) {
      return handleRouteError(res, error, "METADATA");
    }
  });

  router.get("/summary", (req, res) =>
    withDbFiltersAndPerms(req, res, "SUMMARY", querySummary)
  );

  router.get("/current-sales", (req, res) =>
    withDbFiltersAndPerms(req, res, "CURRENT_SALES", async (pool, filters, perms) => {
      const summary = await querySummary(pool, filters, perms);
      return { todaySales: summary.todaySales };
    })
  );

  router.get("/week-sales", (req, res) =>
    withDbFiltersAndPerms(req, res, "WEEK_SALES", async (pool, filters, perms) => {
      const summary = await querySummary(pool, filters, perms);
      return {
        currentWeekSales: summary.currentWeekSales,
        weekSalesGrowthPct: summary.weekSalesGrowthPct,
      };
    })
  );

  router.get("/month-sales", (req, res) =>
    withDbFiltersAndPerms(req, res, "MONTH_SALES", async (pool, filters, perms) => {
      const summary = await querySummary(pool, filters, perms);
      return {
        monthSales: summary.monthSales,
        monthSalesGrowthPct: summary.monthSalesGrowthPct,
      };
    })
  );

  router.get("/purchases-summary", (req, res) =>
    withDbFiltersAndPerms(req, res, "PURCHASES_SUMMARY", async (pool, filters, perms) => {
      const summary = await querySummary(pool, filters, perms);
      return {
        todayPurchase: summary.todayPurchase,
        currentWeekPurchase: summary.currentWeekPurchase,
        monthPurchase: summary.monthPurchase,
        totalPurchase: summary.totalPurchase,
      };
    })
  );

  router.get("/location-wise-sales", (req, res) =>
    withDbFiltersAndPerms(req, res, "LOCATION_WISE_SALES", queryLocationWiseSales)
  );

  router.get("/paymode-wise-sales", (req, res) =>
    withDbFiltersAndPerms(req, res, "PAYMODE_WISE_SALES", queryPaymodeWiseSales)
  );

  router.get("/monthly-sales-purchases", (req, res) =>
    withDbFiltersAndPerms(req, res, "MONTHLY_SALES_PURCHASES", queryMonthlySalesPurchases)
  );

  router.get("/sales-vs-purchase", (req, res) =>
    withDbFiltersAndPerms(req, res, "SALES_VS_PURCHASE", queryMonthlySalesPurchases)
  );

  router.get("/top-sales-items", (req, res) =>
    withDbFiltersAndPerms(req, res, "TOP_SALES_ITEMS", queryTopSalesItems)
  );

  router.get("/top-purchase-items", (req, res) =>
    withDbFiltersAndPerms(req, res, "TOP_PURCHASE_ITEMS", queryTopPurchaseItems)
  );

  router.get("/payment-summary", (req, res) =>
    withDbFiltersAndPerms(req, res, "PAYMENT_SUMMARY", queryPaymentSummary)
  );

  router.get("/outlet-weekly", (req, res) =>
    withDbFiltersAndPerms(req, res, "OUTLET_WEEKLY", (pool) => queryOutletWeeklyData(pool))
  );

  return router;
};
