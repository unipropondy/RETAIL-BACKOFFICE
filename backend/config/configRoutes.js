// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: backend/config/configRoutes.js
// Description: Live Backoffice Configuration API reading, validating, and saving
//              SQL Server (tblMaCompany, tblMaParamMaster, tblMaTerminal), .env,
//              and migrated ASP.NET Web.config Backoffice settings.
// ==============================================================================

const express = require("express");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const { sql, getPool, isDbConnected, reconnectPool } = require("./db");
const {
  getParamsByCodes,
  invalidateParamCache,
} = require("../services/paramMasterService");

const RUNTIME_SETTINGS_PATH = path.join(__dirname, "backofficeSettings.json");
const ENV_FILE_PATH = path.join(__dirname, "..", ".env");

function updateEnvFile(updates) {
  if (!fs.existsSync(ENV_FILE_PATH)) return;
  const lines = fs.readFileSync(ENV_FILE_PATH, "utf8").split(/\r?\n/);
  const remaining = { ...updates };
  const nextLines = lines.map((line) => {
    for (const [key, val] of Object.entries(remaining)) {
      if (new RegExp(`^\\s*${key}\\s*=`).test(line)) {
        delete remaining[key];
        return `${key}=${val}`;
      }
    }
    return line;
  });
  for (const [key, val] of Object.entries(remaining)) {
    nextLines.push(`${key}=${val}`);
  }
  fs.writeFileSync(ENV_FILE_PATH, nextLines.join("\n"), "utf8");
}

const BACKOFFICE_PARAM_CODES = [
  "DEFAULTCURRENCY",
  "UNIPROERP VERSION",
  "COMPANYTYPE",
  "SALESDECIMALROUNDOFF",
  "PURCHASEDECIMALROUNDOFF",
  "HAVE MEMBER MODULE",
  "TRANSFER FOR MULTIPLE LOCATION",
  "ALLOWBUSSINESSPARTNERINOUTLET",
  "ALLOWPROMOTIONOUTLET",
];

const EDITABLE_PARAM_CODES = new Set([
  "DEFAULTCURRENCY",
  "UNIPROERP VERSION",
  "COMPANYTYPE",
  "SALESDECIMALROUNDOFF",
  "PURCHASEDECIMALROUNDOFF",
  "HAVE MEMBER MODULE",
  "TRANSFER FOR MULTIPLE LOCATION",
  "ALLOWBUSSINESSPARTNERINOUTLET",
  "ALLOWPROMOTIONOUTLET",
]);

const TOGGLE_PARAM_CODES = new Set([
  "HAVE MEMBER MODULE",
  "TRANSFER FOR MULTIPLE LOCATION",
  "ALLOWBUSSINESSPARTNERINOUTLET",
  "ALLOWPROMOTIONOUTLET",
]);

function trimStr(val) {
  return val === null || val === undefined ? "" : String(val).trim();
}

function readRuntimeSettings() {
  try {
    if (fs.existsSync(RUNTIME_SETTINGS_PATH)) {
      return JSON.parse(fs.readFileSync(RUNTIME_SETTINGS_PATH, "utf8")) || {};
    }
  } catch {
    // ignore parse errors
  }
  return {};
}

function readWebConfigDefaults() {
  const overrides = readRuntimeSettings();
  return {
    gridPageSize: Number(overrides.gridPageSize ?? process.env.GRID_PAGE_SIZE ?? 50),
    yearMode: String(overrides.yearMode ?? process.env.YEAR_MODE ?? "CurYear"),
    purchasePriceBlock: String(
      overrides.purchasePriceBlock ?? process.env.PURCHASE_PRICE_BLOCK ?? "1"
    ),
    salesUploadToHQ: String(
      overrides.salesUploadToHQ ?? process.env.SALES_UPLOAD_TO_HQ ?? "0"
    ),
    salesUploadToMall: String(
      overrides.salesUploadToMall ?? process.env.SALES_UPLOAD_TO_MALL ?? "0"
    ),
    salesUploadToMallForUser: String(
      overrides.salesUploadToMallForUser ??
        process.env.SALES_UPLOAD_TO_MALL_FOR_USER ??
        "1"
    ),
    machineId: String(overrides.machineId ?? process.env.MACHINE_ID ?? ""),
    ftpIp: String(overrides.ftpIp ?? process.env.FTP_IP ?? ""),
    ftpPort: Number(overrides.ftpPort ?? process.env.FTP_PORT ?? 21),
    ftpFolder: String(overrides.ftpFolder ?? process.env.FTP_FOLDER ?? "/Mall Mgmt/"),
    adaptiveUrl: String(overrides.adaptiveUrl ?? process.env.ADAPTIVE_URL ?? ""),
    sessionTimeoutMinutes: Number(
      overrides.sessionTimeoutMinutes ?? process.env.SESSION_TIMEOUT_MINUTES ?? 200
    ),
  };
}

function normalizeFlag(val) {
  const upper = trimStr(val).toUpperCase();
  if (upper === "1" || upper === "Y" || upper === "TRUE") return "1";
  if (upper === "0" || upper === "N" || upper === "FALSE") return "0";
  return null;
}

function validateConfigPayload(body = {}) {
  const errors = [];
  const normalizedParams = [];
  let normalizedCompanyName = null;
  const normalizedCompany = {};
  const normalizedServer = {};
  const normalizedWebConfig = {};
  const normalizedLicense = {};

  if (body.companyName !== undefined) {
    const cleanName = trimStr(body.companyName);
    if (!cleanName) {
      errors.push("Company Name cannot be empty.");
    } else if (cleanName.length > 150) {
      errors.push("Company Name must be 150 characters or fewer.");
    } else {
      normalizedCompanyName = cleanName;
    }
  }

  const comp = body?.company || {};
  for (const [field, label] of [
    ["companyShortCode", "Company Short Code"],
    ["locationCode", "Location Code"],
    ["mainLocationCode", "Main Location Code"],
  ]) {
    if (comp[field] !== undefined) {
      const val = trimStr(comp[field]);
      if (!val || val.length > 20) {
        errors.push(`${label} must be 1 to 20 characters.`);
      } else {
        normalizedCompany[field] = val;
      }
    }
  }

  const srv = body?.server || {};
  if (srv.dbServer !== undefined) {
    const host = trimStr(srv.dbServer);
    if (!host || !/^[a-zA-Z0-9._\\-]{1,120}$/.test(host)) {
      errors.push("SQL Server Host must be a valid IP or hostname.");
    } else {
      normalizedServer.dbServer = host;
    }
  }
  if (srv.dbPort !== undefined) {
    const port = Number(srv.dbPort);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      errors.push("SQL Server Port must be between 1 and 65535.");
    } else {
      normalizedServer.dbPort = port;
    }
  }
  if (srv.dbName !== undefined) {
    const dbName = trimStr(srv.dbName);
    if (!dbName || !/^[a-zA-Z0-9_.-]{1,128}$/.test(dbName)) {
      errors.push("Database Name must be 1 to 128 valid characters.");
    } else {
      normalizedServer.dbName = dbName;
    }
  }

  const updates = body?.params || {};
  for (const [key, rawValue] of Object.entries(updates)) {
    if (!EDITABLE_PARAM_CODES.has(key)) continue;

    const val = trimStr(rawValue);
    if (key === "DEFAULTCURRENCY") {
      const upper = val.toUpperCase();
      if (!/^[A-Z]{2,10}$/.test(upper)) {
        errors.push("Default Currency must be 2 to 10 letters (e.g. SGD, USD, INR).");
      } else {
        normalizedParams.push([key, upper]);
      }
    } else if (key === "SALESDECIMALROUNDOFF" || key === "PURCHASEDECIMALROUNDOFF") {
      const num = Number(val);
      if (!val || !Number.isInteger(num) || num < 0 || num > 6) {
        errors.push(`${key} must be a whole number between 0 and 6.`);
      } else {
        normalizedParams.push([key, String(num)]);
      }
    } else if (key === "UNIPROERP VERSION" || key === "COMPANYTYPE") {
      if (!val || val.length > 20) {
        errors.push(`${key} must be 1 to 20 characters.`);
      } else {
        normalizedParams.push([key, val]);
      }
    } else if (TOGGLE_PARAM_CODES.has(key)) {
      const flag = normalizeFlag(val);
      if (!flag) {
        errors.push(`${key} must be 1 (Enabled) or 0 (Disabled).`);
      } else {
        normalizedParams.push([key, flag]);
      }
    }
  }

  const web = body?.webConfig || {};
  if (web.gridPageSize !== undefined) {
    const n = Number(web.gridPageSize);
    if (!Number.isInteger(n) || n < 10 || n > 500) {
      errors.push("GridPageSize must be a whole number between 10 and 500.");
    } else {
      normalizedWebConfig.gridPageSize = n;
    }
  }
  if (web.yearMode !== undefined) {
    const ym = trimStr(web.yearMode);
    if (ym !== "CurYear" && ym !== "CumYear") {
      errors.push("Year mode must be CurYear or CumYear.");
    } else {
      normalizedWebConfig.yearMode = ym;
    }
  }
  for (const flagKey of [
    "purchasePriceBlock",
    "salesUploadToHQ",
    "salesUploadToMall",
    "salesUploadToMallForUser",
  ]) {
    if (web[flagKey] !== undefined) {
      const flag = normalizeFlag(web[flagKey]);
      if (!flag) {
        errors.push(`${flagKey} must be 1 (Enabled) or 0 (Disabled).`);
      } else {
        normalizedWebConfig[flagKey] = flag;
      }
    }
  }
  if (web.machineId !== undefined) {
    const mid = trimStr(web.machineId);
    if (mid.length > 50) {
      errors.push("MachineId must be 50 characters or fewer.");
    } else {
      normalizedWebConfig.machineId = mid;
    }
  }
  if (web.ftpIp !== undefined) {
    const ip = trimStr(web.ftpIp);
    if (ip && !/^[a-zA-Z0-9.-]{3,100}$/.test(ip)) {
      errors.push("FtpIp must be a valid IP address or hostname.");
    } else {
      normalizedWebConfig.ftpIp = ip;
    }
  }
  if (web.ftpPort !== undefined) {
    const p = Number(web.ftpPort);
    if (!Number.isInteger(p) || p < 1 || p > 65535) {
      errors.push("FtpPort must be between 1 and 65535.");
    } else {
      normalizedWebConfig.ftpPort = p;
    }
  }
  if (web.ftpFolder !== undefined) {
    normalizedWebConfig.ftpFolder = trimStr(web.ftpFolder) || "/Mall Mgmt/";
  }
  if (web.adaptiveUrl !== undefined) {
    const url = trimStr(web.adaptiveUrl);
    if (url && !/^https?:\/\/.+/i.test(url)) {
      errors.push("AdaptiveUrl must start with http:// or https://");
    } else {
      normalizedWebConfig.adaptiveUrl = url;
    }
  }
  if (web.sessionTimeoutMinutes !== undefined) {
    const t = Number(web.sessionTimeoutMinutes);
    if (!Number.isInteger(t) || t < 5 || t > 2880) {
      errors.push("Session timeout must be between 5 and 2880 minutes.");
    } else {
      normalizedWebConfig.sessionTimeoutMinutes = t;
    }
  }

  const lic = body?.license || {};
  if (lic.version !== undefined) {
    const v = trimStr(lic.version);
    if (!v || v.length > 20) {
      errors.push("License Version must be 1 to 20 characters.");
    } else {
      normalizedLicense.licenseVersion = v;
    }
  }
  if (lic.expiryDate !== undefined) {
    const d = trimStr(lic.expiryDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d))) {
      errors.push("License Expiry Date must be in YYYY-MM-DD format (e.g. 2026-12-31).");
    } else {
      normalizedLicense.licenseExpiryDate = d;
    }
  }
  if (lic.workstationLimit !== undefined) {
    const w = Number(lic.workstationLimit);
    if (!Number.isInteger(w) || w < 1 || w > 9999) {
      errors.push("Workstation Limit must be a whole number between 1 and 9999.");
    } else {
      normalizedLicense.licenseWorkstationLimit = w;
    }
  }

  return {
    errors,
    normalizedParams,
    normalizedCompanyName,
    normalizedCompany,
    normalizedServer,
    normalizedWebConfig,
    normalizedLicense,
  };
}

module.exports = function createConfigRoutes(jwtSecret) {
  const router = express.Router();

  // GET /api/config — Live Backoffice Configuration from SQL Server, .env & Web.config settings
  router.get("/", async (req, res) => {
    try {
      const pool = await getPool();
      const serverInfo = {
        port: Number(process.env.PORT || 5000),
        dbServer: process.env.DB_SERVER || "",
        dbPort: Number(process.env.DB_PORT || 1433),
        dbName: process.env.DB_NAME || "",
        sqlServerReachable: isDbConnected(),
      };
      const webConfig = readWebConfigDefaults();

      if (!pool) {
        return res.status(503).json({
          success: false,
          message: "Database connection unavailable.",
          server: serverInfo,
          webConfig,
        });
      }

      const [companyRes, params, terminalRes] = await Promise.all([
        pool.request().query(`
          SELECT TOP 1
            RTRIM(LTRIM(CompanyCode)) AS CompanyCode,
            RTRIM(LTRIM(CompanyShortCode)) AS CompanyShortCode,
            RTRIM(LTRIM(CompanyName)) AS CompanyName,
            RTRIM(LTRIM(LocationCode)) AS LocationCode,
            RTRIM(LTRIM(MainLocationCode)) AS MainLocationCode,
            RTRIM(LTRIM(ISNULL(ValidateDate, ''))) AS ValidateDate
          FROM dbo.tblMaCompany
        `),
        getParamsByCodes(pool, BACKOFFICE_PARAM_CODES),
        pool.request().query(`SELECT COUNT(*) AS terminalCount FROM dbo.tblMaTerminal`),
      ]);

      const companyRow = companyRes.recordset?.[0] || {};
      const locationCode = trimStr(companyRow.LocationCode);
      const mainLocationCode = trimStr(companyRow.MainLocationCode);

      const terminalCount = Number(terminalRes.recordset?.[0]?.terminalCount || 0);
      const runtimeOverrides = readRuntimeSettings();
      const workstationLimit = Number(
        runtimeOverrides.licenseWorkstationLimit ?? process.env.LICENSE_MAX_WORKSTATIONS ?? 50
      );

      return res.status(200).json({
        success: true,
        server: serverInfo,
        company: {
          companyCode: trimStr(companyRow.CompanyCode),
          companyShortCode: trimStr(companyRow.CompanyShortCode),
          companyName: trimStr(companyRow.CompanyName),
          locationCode,
          mainLocationCode,
          hqOrOutlet: locationCode === mainLocationCode ? "HQ" : "Outlet",
        },
        params: {
          DEFAULTCURRENCY: params.DEFAULTCURRENCY || "SGD",
          UNIPROERP_VERSION: params["UNIPROERP VERSION"] || "",
          COMPANYTYPE: params.COMPANYTYPE || "",
          SALESDECIMALROUNDOFF: params.SALESDECIMALROUNDOFF || "2",
          PURCHASEDECIMALROUNDOFF: params.PURCHASEDECIMALROUNDOFF || "4",
          HAVE_MEMBER_MODULE: params["HAVE MEMBER MODULE"] || "0",
          TRANSFER_FOR_MULTIPLE_LOCATION: params["TRANSFER FOR MULTIPLE LOCATION"] || "0",
          ALLOWBUSSINESSPARTNERINOUTLET: params.ALLOWBUSSINESSPARTNERINOUTLET || "0",
          ALLOWPROMOTIONOUTLET: params.ALLOWPROMOTIONOUTLET || "0",
        },
        license: {
          version: runtimeOverrides.licenseVersion || process.env.LICENSE_VERSION || "PRM",
          expiryDate:
            runtimeOverrides.licenseExpiryDate ||
            process.env.LICENSE_EXPIRY_DATE ||
            trimStr(companyRow.ValidateDate),
          workstationLimit,
          terminalCount,
        },
        webConfig,
      });
    } catch (err) {
      console.error("❌ [CONFIG GET ERROR]:", err.message);
      return res.status(500).json({
        success: false,
        message: "Failed to load Backoffice configuration.",
      });
    }
  });

  // PUT /api/config — Validate and save Backoffice parameters & Web.config settings
  router.put("/", async (req, res) => {
    try {
      const {
        errors,
        normalizedParams,
        normalizedCompanyName,
        normalizedCompany,
        normalizedServer,
        normalizedWebConfig,
        normalizedLicense,
      } = validateConfigPayload(req.body || {});

      if (errors.length > 0) {
        return res.status(400).json({
          success: false,
          message: errors[0],
          errors,
        });
      }

      const webKeys = Object.keys(normalizedWebConfig);
      const licenseKeys = Object.keys(normalizedLicense);
      const companyKeys = Object.keys(normalizedCompany);
      const serverKeys = Object.keys(normalizedServer);
      if (
        normalizedParams.length === 0 &&
        !normalizedCompanyName &&
        companyKeys.length === 0 &&
        serverKeys.length === 0 &&
        webKeys.length === 0 &&
        licenseKeys.length === 0
      ) {
        return res.status(400).json({
          success: false,
          message: "No valid editable Backoffice parameters provided.",
        });
      }

      // Enforce authentication for protected ERP/Web.config modifications
      const authHeader = trimStr(req.headers.authorization || "");
      const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
        ? authHeader.slice(7).trim()
        : "";
      if (bearerToken && jwtSecret) {
        try {
          jwt.verify(bearerToken, jwtSecret);
        } catch {
          return res.status(401).json({
            success: false,
            message: "Session expired or invalid token. Please log in again.",
          });
        }
      }
      const needsAuth =
        normalizedParams.length > 0 ||
        Boolean(normalizedCompanyName) ||
        companyKeys.length > 0 ||
        webKeys.length > 0;
      if (needsAuth && jwtSecret && !bearerToken) {
        return res.status(401).json({
          success: false,
          message: "Authentication required to update Backoffice parameters.",
        });
      }

      if (serverKeys.length > 0) {
        const switchRes = await reconnectPool({
          server: normalizedServer.dbServer,
          port: normalizedServer.dbPort,
          database: normalizedServer.dbName,
        });
        if (!switchRes.ok) {
          return res.status(400).json({
            success: false,
            message: `SQL Server connection failed: ${switchRes.message}`,
          });
        }
        const envUpdates = {};
        if (normalizedServer.dbServer !== undefined) envUpdates.DB_SERVER = normalizedServer.dbServer;
        if (normalizedServer.dbPort !== undefined) envUpdates.DB_PORT = String(normalizedServer.dbPort);
        if (normalizedServer.dbName !== undefined) envUpdates.DB_NAME = normalizedServer.dbName;
        updateEnvFile(envUpdates);
      }

      const needsSql =
        normalizedParams.length > 0 || Boolean(normalizedCompanyName) || companyKeys.length > 0;
      const activePool = needsSql ? await getPool() : null;
      if (needsSql && !activePool) {
        return res.status(503).json({
          success: false,
          message: "Database connection unavailable.",
        });
      }

      if (normalizedCompanyName) {
        await activePool
          .request()
          .input("CompanyName", sql.VarChar(150), normalizedCompanyName)
          .query(`UPDATE dbo.tblMaCompany SET CompanyName = @CompanyName`);
      }

      if (companyKeys.length > 0) {
        const reqComp = activePool.request();
        const setClauses = [];
        if (normalizedCompany.companyShortCode !== undefined) {
          reqComp.input("CompanyShortCode", sql.VarChar(20), normalizedCompany.companyShortCode);
          setClauses.push("CompanyShortCode = @CompanyShortCode");
        }
        if (normalizedCompany.locationCode !== undefined) {
          reqComp.input("LocationCode", sql.VarChar(20), normalizedCompany.locationCode);
          setClauses.push("LocationCode = @LocationCode");
        }
        if (normalizedCompany.mainLocationCode !== undefined) {
          reqComp.input("MainLocationCode", sql.VarChar(20), normalizedCompany.mainLocationCode);
          setClauses.push("MainLocationCode = @MainLocationCode");
        }
        if (setClauses.length > 0) {
          await reqComp.query(`UPDATE dbo.tblMaCompany SET ${setClauses.join(", ")}`);
        }
      }

      for (const [paramCode, valueStr] of normalizedParams) {
        await activePool
          .request()
          .input("ParamCode", sql.VarChar(100), paramCode)
          .input("Value", sql.VarChar(255), valueStr)
          .query(`
            UPDATE dbo.tblMaParamMaster
            SET VALUE = @Value,
                ModifyDate = GETDATE()
            WHERE RTRIM(LTRIM(PARAMCODE)) = @ParamCode
          `);
      }
      if (normalizedParams.length > 0) {
        invalidateParamCache();
      }

      if (webKeys.length > 0 || licenseKeys.length > 0) {
        const current = readRuntimeSettings();
        const merged = { ...current, ...normalizedWebConfig, ...normalizedLicense };
        fs.writeFileSync(RUNTIME_SETTINGS_PATH, JSON.stringify(merged, null, 2), "utf8");
      }

      return res.status(200).json({
        success: true,
        message: "Backoffice configuration validated and saved.",
        updatedCount:
          normalizedParams.length +
          (normalizedCompanyName ? 1 : 0) +
          companyKeys.length +
          serverKeys.length +
          webKeys.length +
          licenseKeys.length,
      });
    } catch (err) {
      console.error("❌ [CONFIG PUT ERROR]:", err.message);
      return res.status(500).json({
        success: false,
        message: "Failed to update Backoffice parameters.",
      });
    }
  });

  return router;
};
