// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: routes/loginRoutes.js
// Description: Complete Unipro ERP Login APIs:
//   GET  /api/auth/company
//   GET  /api/auth/terminal
//   GET  /api/auth/license
//   POST /api/auth/login
//   GET  /api/auth/permissions
//   GET  /api/auth/theme
//   POST /api/auth/logout
// ==============================================================================

const os = require("os");
const fs = require("fs");
const path = require("path");
const express = require("express");
const jwt = require("jsonwebtoken");
const { sql, getPool } = require("../config/db");
const { requireAuth, revokeToken } = require("../middlewares/authMiddleware");
const { getParamValue } = require("../services/paramMasterService");

const ALLOWED_REDIRECTS = new Set(["HQDashboard", "OutletDashboard"]);
const DEFAULT_THEME_FALLBACK = "~/Theme/Theme_Yellow.css";

function firstVal(v) {
  return Array.isArray(v) ? v[0] : v;
}

function trimStr(v) {
  const val = firstVal(v);
  return val === null || val === undefined ? "" : String(val).trim();
}

function parseLicenseDate(dateStr) {
  if (!dateStr || !String(dateStr).trim()) return null;
  const s = String(dateStr).trim();
  const parts = s.split(/[\/\-\.]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 23, 59, 59);
    }
    if (parts[2].length === 4) {
      return new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10), 23, 59, 59);
    }
  }
  const parsed = new Date(s);
  return isNaN(parsed.getTime()) ? null : parsed;
}

async function loadCompany(pool) {
  const result = await pool.request().query(`
    SELECT *, CONVERT(varchar(10), com.EODDate, 103) AS EODDate1, CAST(TAXPERC AS INT) AS TaxPerc
    FROM dbo.tblMaCompany com
    INNER JOIN dbo.tblMaLocation loc ON com.LocationCode = loc.LocationCode
  `);
  const row = result.recordset?.[0];
  if (!row) return null;

  const locationCode = trimStr(row.LocationCode);
  const mainLocationCode = trimStr(row.MainLocationCode);
  const companyName = trimStr(row.CompanyName);

  return {
    companyCode: trimStr(row.CompanyCode),
    companyShortCode: trimStr(row.CompanyShortCode),
    companyName,
    locationCode,
    mainLocationCode,
    taxPerc: Number(firstVal(row.TaxPerc) || 0),
    taxType: trimStr(row.TaxType) || "0",
    purchaseTaxType: trimStr(row.PurchaseTaxType) || "0",
    salesTaxType: trimStr(row.SalesTaxType) || "0",
    posTaxType: trimStr(row.POSTAXTYPE) || "0",
    priceControl: trimStr(row.PriceControl) || "0",
    costControl: trimStr(row.CostControl) || "0",
    validateDate: trimStr(row.ValidateDate),
    hqOrOutlet: locationCode === mainLocationCode ? "HQ" : "Outlet",
    licensedTo: `Licensed to-${companyName}-${locationCode}`,
  };
}

async function loadTerminal(pool) {
  const result = await pool.request().query(`
    SELECT *
    FROM dbo.tblMaTerminal tm
    INNER JOIN dbo.tblMaLocation loc ON tm.locationCode = loc.LocationCode
  `);
  const rows = result.recordset || [];
  const terminals = rows.map((r) => ({
    terminalCode: trimStr(r.TerminalCode),
    terminalName: trimStr(r.TerminalName),
    locationCode: trimStr(r.LocationCode),
    computerName: trimStr(r.ComputerName),
    printerName: trimStr(r.PrinterName),
    printerType: trimStr(r.PrinterType),
  }));

  return {
    terminalCount: terminals.length,
    primaryTerminalCode: terminals[0]?.terminalCode || "",
    terminals,
  };
}

function matchCurrentTerminal(terminalData, overrideComputerName) {
  const computerName = String(overrideComputerName || os.hostname())
    .trim()
    .toUpperCase();

  const matched = (terminalData?.terminals || []).find(
    (t) => t.computerName.toUpperCase() === computerName
  );

  return {
    configured: Boolean(matched),
    computerName,
    terminal: matched || null,
  };
}

async function loadParamMasterFlags(pool) {
  try {
    const [transfer, memberModule] = await Promise.all([
      getParamValue(pool, "TRANSFER FOR MULTIPLE LOCATION", {
        type: "boolean",
        defaultValue: true,
      }),
      getParamValue(pool, "HAVE MEMBER MODULE", {
        type: "boolean",
        defaultValue: true,
      }),
    ]);
    return { transfer, memberModule };
  } catch {
    return { transfer: true, memberModule: true };
  }
}

function readRuntimeLicenseOverrides() {
  try {
    const filePath = path.join(__dirname, "..", "config", "backofficeSettings.json");
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8")) || {};
    }
  } catch {
    // ignore parse errors
  }
  return {};
}

function validateLicense(company, terminalData, overrides = {}) {
  if (!terminalData) {
    return { valid: false, code: "LICENSE_ERROR", message: "Error in License..!" };
  }

  const runtime = readRuntimeLicenseOverrides();

  const expiryRaw =
    overrides.expiryDate !== undefined
      ? overrides.expiryDate
      : runtime.licenseExpiryDate || process.env.LICENSE_EXPIRY_DATE || company?.validateDate || "";

  const expiryDate = parseLicenseDate(expiryRaw);
  if (!expiryRaw || !expiryDate) {
    return {
      valid: false,
      code: "LICENSE_EXPIRED",
      message: "License Expired, Please Contact Administrator..!",
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (today.getTime() > expiryDate.getTime()) {
    return {
      valid: false,
      code: "LICENSE_EXPIRED",
      message: "License Expired, Please Contact Administrators..!",
    };
  }

  const workstationLimit =
    overrides.workstationLimit !== undefined
      ? Number(overrides.workstationLimit)
      : Number(runtime.licenseWorkstationLimit ?? process.env.LICENSE_MAX_WORKSTATIONS ?? 50);

  if (terminalData.terminalCount > workstationLimit) {
    return {
      valid: false,
      code: "LICENSE_CONFLICT",
      message: `License Conflict, You Have only ${workstationLimit} WorkStation License, Please Contact Administrator..!`,
    };
  }

  return {
    valid: true,
    expiryDate: expiryRaw,
    workstationLimit,
    terminalCount: terminalData.terminalCount,
    version: runtime.licenseVersion || process.env.LICENSE_VERSION || "PRM",
    transfer: overrides.transfer !== undefined ? Boolean(overrides.transfer) : true,
    memberModule: overrides.memberModule !== undefined ? Boolean(overrides.memberModule) : true,
    mobServiceEntry: false,
  };
}

async function authenticateUser(pool, username, password) {
  const result = await pool
    .request()
    .input("usercode", sql.VarChar(50), String(username).trim())
    .input("password", sql.VarChar(50), String(password).trim())
    .query(`
      SELECT *, ExpiryDate AS Expdate
      FROM dbo.tblMaUserMaster UM
      LEFT JOIN dbo.tblMaUserGroup UG ON UM.UserGroupCode = UG.UserGroupCode
      LEFT JOIN dbo.tblInvCashierGroup CG ON UM.CashierGroupCode = CG.CashierGroupCode
      WHERE UserCode = @usercode AND Password = @password
    `);

  if (!result.recordset || result.recordset.length === 0) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_CREDENTIALS",
      message: "Invalid username or password.",
    };
  }

  const row = result.recordset[0];

  if (row.IsActive === false || row.IsActive === 0) {
    return {
      ok: false,
      status: 403,
      code: "USER_INACTIVE",
      message: "User account is inactive. Please contact Administrator.",
    };
  }

  if (row.Expdate) {
    const expDate = new Date(row.Expdate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (!isNaN(expDate.getTime()) && expDate.getTime() < today.getTime()) {
      return {
        ok: false,
        status: 403,
        code: "USER_EXPIRED",
        message: "User account has expired. Please contact Administrator.",
      };
    }
  }

  return {
    ok: true,
    user: {
      unid: trimStr(row.unid),
      userCode: trimStr(row.UserCode),
      userName: trimStr(row.UserName),
      userGroupCode: trimStr(row.UserGroupCode),
      userGroupName: trimStr(row.UserGroupName),
      isAdmin: Boolean(row.IsAdmin),
      isCashier: Boolean(row.IsCashier),
      isSalesMan: Boolean(row.IsSalesMan),
    },
  };
}

async function loadUserValidation(pool, userCode) {
  const code = trimStr(userCode);
  const [costRes, permRes] = await Promise.all([
    pool
      .request()
      .input("UserCode", sql.VarChar(10), code)
      .query(`
        SELECT ShowCost
        FROM dbo.tblMaUserGroup UG
        INNER JOIN dbo.tblMaUserMaster UM ON UM.UserGroupCode = UG.UserGroupCode
        WHERE UM.UserCode = @UserCode
      `),
    pool
      .request()
      .input("UserCode", sql.VarChar(10), code)
      .query(`
        SELECT P.UserGroupCode, P.FormCode, F.STANDARD, F.PREMIUM,
               P.AllowRead, P.AllowAdd, P.AllowUpdate, P.AllowDelete, P.AllowView
        FROM dbo.TBLMAUSERPERMISSION P
        INNER JOIN dbo.TBLMAFORMS F ON P.FORMCODE = F.FormName
        WHERE USERGROUPCODE = (
          SELECT USERGROUPCODE FROM dbo.TBLMAUSERMASTER WHERE USERCODE = @UserCode
        )
      `),
  ]);

  const showCostRow = costRes.recordset?.[0];
  const showCost = showCostRow ? Boolean(showCostRow.ShowCost) : false;

  const userPermission = (permRes.recordset || []).map((p) => ({
    userGroupCode: trimStr(p.UserGroupCode),
    formCode: trimStr(p.FormCode),
    standard: Boolean(p.STANDARD),
    premium: Boolean(p.PREMIUM),
    allowRead: trimStr(p.AllowRead),
    allowAdd: trimStr(p.AllowAdd),
    allowUpdate: trimStr(p.AllowUpdate),
    allowDelete: trimStr(p.AllowDelete),
    allowView: trimStr(p.AllowView),
  }));

  return { showCost, userPermission };
}

async function loadUserTheme(pool, userCode) {
  const result = await pool
    .request()
    .input("usercode", sql.VarChar(50), trimStr(userCode))
    .query(`
      SELECT THEME
      FROM dbo.TBLMAUSERMASTER
      WHERE UserCode = @usercode
    `);

  const rawTheme = trimStr(result.recordset?.[0]?.THEME);
  return rawTheme || DEFAULT_THEME_FALLBACK;
}

function resolveNavigation(company, requestedRedirect) {
  const defaultTarget =
    company.hqOrOutlet === "HQ" ? "HQDashboard" : "OutletDashboard";
  if (requestedRedirect && ALLOWED_REDIRECTS.has(requestedRedirect)) {
    return requestedRedirect;
  }
  return defaultTarget;
}

const authService = {
  loadCompany,
  loadTerminal,
  matchCurrentTerminal,
  validateLicense,
  authenticateUser,
  loadUserValidation,
  loadUserTheme,
  resolveNavigation,
  DEFAULT_THEME_FALLBACK,
};

module.exports = function (jwtSecret) {
  const router = express.Router();
  const authGuard = requireAuth(jwtSecret);

  // GET /api/auth/company
  router.get("/company", async (req, res) => {
    try {
      const pool = await getPool();
      if (!pool) {
        return res.status(503).json({
          success: false,
          code: "DB_UNAVAILABLE",
          message: "Database is currently unreachable. Please check network/VPN.",
        });
      }

      const company = await authService.loadCompany(pool);
      if (!company) {
        return res.status(500).json({
          success: false,
          code: "COMPANY_LOAD_ERROR",
          message: "Loading Company Error: Company Load null Please check Company load..",
        });
      }

      return res.status(200).json({ success: true, company });
    } catch (err) {
      console.error("❌ [AUTH COMPANY ERROR]:", err.message);
      return res.status(500).json({
        success: false,
        code: "COMPANY_LOAD_ERROR",
        message: "Loading Company Error: Unable to load company details.",
      });
    }
  });

  // GET /api/auth/terminal
  router.get("/terminal", async (req, res) => {
    try {
      const pool = await getPool();
      if (!pool) {
        return res.status(503).json({
          success: false,
          code: "DB_UNAVAILABLE",
          message: "Database is currently unreachable. Please check network/VPN.",
        });
      }

      const terminalData = await authService.loadTerminal(pool);
      const match = authService.matchCurrentTerminal(
        terminalData,
        req.query.computerName
      );

      if (!match.configured) {
        return res.status(403).json({
          success: false,
          configured: false,
          code: "TERMINAL_NOT_CONFIGURED",
          computerName: match.computerName,
          terminalCount: terminalData.terminalCount,
          message: `Terminal not configured for this PC (${match.computerName}). Please contact system administrator.`,
        });
      }

      return res.status(200).json({
        success: true,
        configured: true,
        computerName: match.computerName,
        primaryTerminalCode: match.terminal.terminalCode,
        terminal: match.terminal,
        terminalCount: terminalData.terminalCount,
        terminals: terminalData.terminals,
      });
    } catch (err) {
      console.error("❌ [AUTH TERMINAL ERROR]:", err.message);
      return res.status(500).json({
        success: false,
        code: "TERMINAL_LOAD_ERROR",
        message: "Unable to load terminal configuration.",
      });
    }
  });

  // GET /api/auth/license
  router.get("/license", async (req, res) => {
    try {
      const pool = await getPool();
      if (!pool) {
        return res.status(503).json({
          success: false,
          code: "DB_UNAVAILABLE",
          message: "Database is currently unreachable.",
        });
      }

      const company = await authService.loadCompany(pool);
      if (!company) {
        return res.status(500).json({
          success: false,
          code: "COMPANY_LOAD_ERROR",
          message: "Loading Company Error: Company Load null Please check Company load..",
        });
      }

      const [terminalData, paramFlags] = await Promise.all([
        authService.loadTerminal(pool),
        loadParamMasterFlags(pool),
      ]);
      const license = authService.validateLicense(company, terminalData, paramFlags);
      if (!license.valid) {
        return res.status(403).json({
          success: false,
          code: license.code,
          message: license.message,
        });
      }

      return res.status(200).json({ success: true, license });
    } catch (err) {
      console.error("❌ [AUTH LICENSE ERROR]:", err.message);
      return res.status(500).json({
        success: false,
        code: "LICENSE_ERROR",
        message: "Error in License..!",
      });
    }
  });

  // GET /api/auth/users — List eligible login users from dbo.tblMaUserMaster (no passwords/hashes)
  router.get("/users", async (req, res) => {
    try {
      const pool = await getPool();
      if (!pool) {
        return res.status(503).json({
          success: false,
          message: "Database connection unavailable.",
          users: [],
        });
      }
      const result = await pool.request().query(`
        SELECT
          RTRIM(LTRIM(UserCode)) AS userId,
          RTRIM(LTRIM(UserCode)) AS userCode,
          RTRIM(LTRIM(ISNULL(NULLIF(UserName, ''), UserCode))) AS userName
        FROM dbo.tblMaUserMaster
        WHERE NULLIF(RTRIM(LTRIM(UserCode)), '') IS NOT NULL
        ORDER BY UserCode
      `);
      return res.status(200).json({
        success: true,
        users: result.recordset || [],
      });
    } catch (err) {
      console.error("❌ [AUTH USERS ERROR]:", err.message);
      return res.status(500).json({
        success: false,
        message: "Unable to load users from database.",
        users: [],
      });
    }
  });

  // POST /api/auth/login (7-step Unipro ERP login flow)
  router.post("/login", async (req, res) => {
    try {
      const { username, password, redirectUrl } = req.body || {};
      if (!username || !password || !String(username).trim() || !String(password).trim()) {
        return res.status(400).json({
          success: false,
          code: "MISSING_CREDENTIALS",
          message: "Please enter both Username and Password.",
        });
      }

      const pool = await getPool();
      if (!pool) {
        return res.status(503).json({
          success: false,
          code: "DB_UNAVAILABLE",
          message: "Database is currently unreachable. Please verify SQL Server and network/VPN.",
        });
      }

      // Step 1: Company Loading
      const company = await authService.loadCompany(pool);
      if (!company) {
        return res.status(500).json({
          success: false,
          code: "COMPANY_LOAD_ERROR",
          message: "Loading Company Error: Company Load null Please check Company load..",
        });
      }

      // Step 2: Terminal Loading & Hostname Validation
      const terminalData = await authService.loadTerminal(pool);
      const terminalMatch = authService.matchCurrentTerminal(
        terminalData,
        req.body?.computerName
      );
      if (!terminalMatch.configured) {
        return res.status(403).json({
          success: false,
          code: "TERMINAL_NOT_CONFIGURED",
          computerName: terminalMatch.computerName,
          message: `Terminal not configured for this PC (${terminalMatch.computerName}). Please contact system administrator.`,
        });
      }

      // Step 3: License Validation (with live tblMaParamMaster flags)
      const paramFlags = await loadParamMasterFlags(pool);
      const license = authService.validateLicense(company, terminalData, paramFlags);
      if (!license.valid) {
        return res.status(403).json({
          success: false,
          code: license.code,
          message: license.message,
        });
      }

      // Step 4: User Authentication (sp_load_Usermaster_new)
      const authResult = await authService.authenticateUser(pool, username, password);
      if (!authResult.ok) {
        return res.status(authResult.status).json({
          success: false,
          code: authResult.code,
          message: authResult.message,
        });
      }

      const user = authResult.user;

      // Step 5: User Permission Loading (sp_Load_UserValidation)
      const validation = await authService.loadUserValidation(pool, user.userCode);
      if (!validation) {
        return res.status(500).json({
          success: false,
          code: "PERMISSION_LOAD_ERROR",
          message: "User Permission Loading Error - UserPermission Null, Please check UserPermission load",
        });
      }

      // Step 6: User Theme Loading (sp_load_UserTheme)
      const userTheme = await authService.loadUserTheme(pool, user.userCode);

      // Step 7: HQ / Outlet Identification & Safe Redirect
      const redirectTarget = authService.resolveNavigation(company, redirectUrl);
      const runtimeSettings = readRuntimeLicenseOverrides();
      const rawTimeout = Number(
        runtimeSettings.sessionTimeoutMinutes ?? process.env.SESSION_TIMEOUT_MINUTES ?? 200
      );
      const sessionTimeoutMinutes =
        Number.isInteger(rawTimeout) && rawTimeout >= 5 && rawTimeout <= 2880 ? rawTimeout : 200;

      const token = jwt.sign(
        {
          userCode: user.userCode,
          userName: user.userName,
          userGroupCode: user.userGroupCode,
          isAdmin: user.isAdmin,
          locationCode: company.locationCode,
          hqOrOutlet: company.hqOrOutlet,
        },
        jwtSecret,
        { expiresIn: sessionTimeoutMinutes * 60 }
      );

      return res.status(200).json({
        success: true,
        message: "Login successful",
        token,
        sessionTimeoutMinutes,
        userCode: user.userCode,
        userName: user.userName,
        userGroupCode: user.userGroupCode,
        userGroupName: user.userGroupName,
        isAdmin: user.isAdmin,
        companyShortCode: company.companyShortCode,
        companyName: company.companyName,
        locationCode: company.locationCode,
        mainLocationCode: company.mainLocationCode,
        taxPerc: company.taxPerc,
        taxType: company.taxType,
        purchaseTaxType: company.purchaseTaxType,
        salesTaxType: company.salesTaxType,
        posTaxType: company.posTaxType,
        priceControl: company.priceControl,
        costControl: company.costControl,
        terminalCode: terminalMatch.terminal.terminalCode,
        computerName: terminalMatch.computerName,
        terminalCount: terminalData.terminalCount,
        hqOrOutlet: company.hqOrOutlet,
        redirectTarget,
        showCost: validation.showCost,
        userPermission: validation.userPermission,
        userTheme,
        license,
        licensedTo: company.licensedTo,
      });
    } catch (err) {
      console.error("❌ [AUTH LOGIN ERROR]:", err.message);
      return res.status(500).json({
        success: false,
        code: "LOGIN_ERROR",
        message: "An error occurred during login. Please try again.",
      });
    }
  });

  // GET /api/auth/permissions
  router.get("/permissions", authGuard, async (req, res) => {
    try {
      const pool = await getPool();
      if (!pool) {
        return res.status(503).json({
          success: false,
          code: "DB_UNAVAILABLE",
          message: "Database is currently unreachable.",
        });
      }

      const validation = await authService.loadUserValidation(pool, req.user.userCode);
      if (!validation) {
        return res.status(500).json({
          success: false,
          code: "PERMISSION_LOAD_ERROR",
          message: "User Permission Loading Error - UserPermission Null, Please check UserPermission load",
        });
      }

      return res.status(200).json({
        success: true,
        userCode: req.user.userCode,
        showCost: validation.showCost,
        userPermission: validation.userPermission,
      });
    } catch (err) {
      console.error("❌ [AUTH PERMISSIONS ERROR]:", err.message);
      return res.status(500).json({
        success: false,
        code: "PERMISSION_LOAD_ERROR",
        message: "Unable to load user permissions.",
      });
    }
  });

  // GET /api/auth/theme
  router.get("/theme", authGuard, async (req, res) => {
    try {
      const pool = await getPool();
      if (!pool) {
        return res.status(503).json({
          success: false,
          code: "DB_UNAVAILABLE",
          message: "Database is currently unreachable.",
        });
      }

      const userTheme = await authService.loadUserTheme(pool, req.user.userCode);
      return res.status(200).json({
        success: true,
        userCode: req.user.userCode,
        userTheme,
      });
    } catch (err) {
      console.error("❌ [AUTH THEME ERROR]:", err.message);
      return res.status(500).json({
        success: false,
        code: "THEME_LOAD_ERROR",
        message: "Unable to load user theme.",
      });
    }
  });

  // POST /api/auth/logout
  router.post("/logout", authGuard, (req, res) => {
    revokeToken(req.token);
    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  });

  return router;
};
