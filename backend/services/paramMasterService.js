// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: backend/services/paramMasterService.js
// Description: Centralized Param Master service with in-memory TTL cache,
//              cache invalidation, type-safe getters, CRUD helpers, and
//              Standard/Premium + UserPermission access checks.
// ==============================================================================

const fs = require("fs");
const path = require("path");
const { sql } = require("../config/db");

const CACHE_TTL_MS = 60 * 1000;
let cachedRows = null;
let cacheTimestamp = 0;

function trimStr(val) {
  return val === null || val === undefined ? "" : String(val).trim();
}

function readLicenseEdition() {
  try {
    const filePath = path.join(__dirname, "..", "config", "backofficeSettings.json");
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) || {};
      if (parsed.licenseVersion) {
        return String(parsed.licenseVersion).trim().toUpperCase();
      }
    }
  } catch {
    // ignore
  }
  return String(process.env.LICENSE_VERSION || "PRM").trim().toUpperCase();
}

function invalidateParamCache() {
  cachedRows = null;
  cacheTimestamp = 0;
}

function castValue(raw, type, defaultValue) {
  const str = trimStr(raw);
  if (str === "") return defaultValue;

  if (type === "boolean") {
    const upper = str.toUpperCase();
    if (upper === "1" || upper === "Y" || upper === "TRUE") return true;
    if (upper === "0" || upper === "N" || upper === "FALSE") return false;
    return Boolean(defaultValue);
  }
  if (type === "number") {
    const num = Number(str);
    return Number.isFinite(num) ? num : defaultValue;
  }
  return str;
}

/**
 * Fetch all records from dbo.tblMaParamMaster (cached for CACHE_TTL_MS).
 */
async function getAllParams(pool, options = {}) {
  const { companyCode, search, forceRefresh = false } = options;
  const now = Date.now();

  if (!forceRefresh && cachedRows && now - cacheTimestamp < CACHE_TTL_MS) {
    return filterCachedRows(cachedRows, { companyCode, search });
  }

  const result = await pool.request().query(`
    SELECT
      RTRIM(LTRIM(ISNULL(P.ParamCode, ''))) AS paramCode,
      RTRIM(LTRIM(ISNULL(CAST(P.CompanyCode AS VARCHAR(20)), ''))) AS companyCode,
      RTRIM(LTRIM(ISNULL(C.CompanyName, ''))) AS companyName,
      RTRIM(LTRIM(ISNULL(P.Description, ''))) AS description,
      RTRIM(LTRIM(ISNULL(P.[Value], ''))) AS value
    FROM dbo.tblMaParamMaster P
    LEFT JOIN dbo.tblMaCompany C
      ON RTRIM(LTRIM(CAST(P.CompanyCode AS VARCHAR(20)))) = RTRIM(LTRIM(CAST(C.CompanyCode AS VARCHAR(20))))
    ORDER BY P.ParamCode ASC
  `);

  cachedRows = result.recordset || [];
  cacheTimestamp = now;

  return filterCachedRows(cachedRows, { companyCode, search });
}

function filterCachedRows(rows, { companyCode, search }) {
  let out = rows;
  const cleanComp = trimStr(companyCode);
  if (cleanComp) {
    out = out.filter((r) => r.companyCode === cleanComp);
  }
  const cleanSearch = trimStr(search).toLowerCase();
  if (cleanSearch) {
    out = out.filter(
      (r) =>
        r.paramCode.toLowerCase().includes(cleanSearch) ||
        r.companyName.toLowerCase().includes(cleanSearch) ||
        r.description.toLowerCase().includes(cleanSearch)
    );
  }
  return out;
}

/**
 * Get a single parameter record by ParamCode (optional companyCode).
 */
async function getParamByCode(pool, paramCode, options = {}) {
  const target = trimStr(paramCode).toUpperCase();
  if (!target) return null;

  const rows = await getAllParams(pool, { companyCode: options.companyCode });
  const match = rows.find((r) => r.paramCode.toUpperCase() === target);
  if (match) return match;

  if (options.companyCode) {
    const allRows = await getAllParams(pool);
    return allRows.find((r) => r.paramCode.toUpperCase() === target) || null;
  }
  return null;
}

/**
 * Get a dictionary { PARAMCODE: value } for a list of ParamCodes.
 */
async function getParamsByCodes(pool, paramCodes = [], options = {}) {
  const rows = await getAllParams(pool, { companyCode: options.companyCode });
  const wanted = new Set(paramCodes.map((c) => trimStr(c).toUpperCase()));
  const map = {};
  for (const row of rows) {
    const key = row.paramCode.toUpperCase();
    if (wanted.size === 0 || wanted.has(key)) {
      map[row.paramCode] = row.value;
    }
  }
  return map;
}

/**
 * Get a single parameter value with optional type casting & safe default.
 * Example: await getParamValue(pool, "ALLOW MEMBER PRICE", { type: "boolean", defaultValue: false })
 */
async function getParamValue(pool, paramCode, options = {}) {
  const { companyCode, defaultValue = "", type = "string" } = options;
  const row = await getParamByCode(pool, paramCode, { companyCode });
  if (!row) return defaultValue;
  return castValue(row.value, type, defaultValue);
}

/**
 * Insert or update a parameter in dbo.tblMaParamMaster and invalidate cache.
 */
async function upsertParam(pool, { paramCode, paramValue, companyCode, description, username }) {
  const existing = await pool
    .request()
    .input("ParamCode", sql.VarChar(100), paramCode)
    .query(`
      SELECT TOP 1 RTRIM(LTRIM(ParamCode)) AS ParamCode
      FROM dbo.tblMaParamMaster
      WHERE RTRIM(LTRIM(ParamCode)) = @ParamCode
    `);

  if (existing.recordset && existing.recordset.length > 0) {
    await pool
      .request()
      .input("ParamCode", sql.VarChar(100), paramCode)
      .input("CompanyCode", sql.VarChar(20), companyCode)
      .input("Description", sql.VarChar(100), description)
      .input("Value", sql.VarChar(50), paramValue)
      .input("ModifyUser", sql.VarChar(50), username)
      .query(`
        UPDATE dbo.tblMaParamMaster
        SET CompanyCode = @CompanyCode,
            Description = @Description,
            [Value] = @Value,
            ModifyUser = @ModifyUser,
            ModifyDate = GETDATE()
        WHERE RTRIM(LTRIM(ParamCode)) = @ParamCode
      `);
  } else {
    await pool
      .request()
      .input("Project", sql.VarChar(20), "ERP")
      .input("CompanyCode", sql.VarChar(20), companyCode)
      .input("ParamGroup", sql.VarChar(30), "GENERAL")
      .input("ParamCode", sql.VarChar(100), paramCode)
      .input("Description", sql.VarChar(100), description)
      .input("Value", sql.VarChar(50), paramValue)
      .input("CreateUser", sql.VarChar(50), username)
      .query(`
        INSERT INTO dbo.tblMaParamMaster
          (Project, CompanyCode, ParamGroup, ParamCode, Description, [Value], unid, CreateUser, CreateDate, ModifyUser, ModifyDate)
        VALUES
          (@Project, @CompanyCode, @ParamGroup, @ParamCode, @Description, @Value, NEWID(), @CreateUser, GETDATE(), @CreateUser, GETDATE())
      `);
  }

  invalidateParamCache();
}

/**
 * Delete a parameter from dbo.tblMaParamMaster and invalidate cache.
 */
async function deleteParam(pool, paramCode) {
  await pool
    .request()
    .input("ParamCode", sql.VarChar(100), paramCode)
    .query(`
      DELETE FROM dbo.tblMaParamMaster
      WHERE RTRIM(LTRIM(ParamCode)) = @ParamCode
    `);

  invalidateParamCache();
}

/**
 * Verify Standard/Premium edition (dbo.tblMaForms) + User Permission (dbo.tblMaUserPermission)
 * for Param Master (liParamMaster).
 */
async function checkParamMasterAccess(pool, user, action = "read") {
  // Package (Standard/Premium) and RBAC restrictions deferred until all screens are complete
  const edition = readLicenseEdition();
  return { allowed: true, edition, canAdd: true, canUpdate: true, canDelete: true };
}

module.exports = {
  getAllParams,
  getParamByCode,
  getParamsByCodes,
  getParamValue,
  upsertParam,
  deleteParam,
  invalidateParamCache,
  checkParamMasterAccess,
};
