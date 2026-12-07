// ==============================================================================
// Project: Supermarket Retail Backoffice
// File: backend/paramMaster/paramMasterRoutes.js
// Description: ParamMaster CRUD + Search + Validation routes migrated from
//              ParamMaster.aspx & ParamMaster.aspx.cs, backed by
//              paramMasterService.js (with cache invalidation + edition/perm checks).
// ==============================================================================

const express = require("express");
const { getPool } = require("../config/db");
const { requireAuth } = require("../middlewares/authMiddleware");
const {
  getAllParams,
  upsertParam,
  deleteParam,
  checkParamMasterAccess,
} = require("../services/paramMasterService");

function trimStr(val) {
  return val === null || val === undefined ? "" : String(val).trim();
}

function validateParamMasterInput(body = {}) {
  const paramCode = trimStr(body.paramCode);
  const paramValue = trimStr(body.paramValue);
  const companyCode = trimStr(body.companyCode);
  const description = trimStr(body.description);
  const isEditing = Boolean(body.isEditing);

  // Mirror C# fun_val_txt() exact error message order: ParamCode, ParamValue, CompanyName
  const missing = [];
  if (!paramCode) missing.push("ParamCode");
  if (!paramValue) missing.push("ParamValue");
  if (!companyCode) missing.push("CompanyName");

  if (missing.length > 0) {
    return {
      ok: false,
      message: `Enter ${missing.join(", ")} ..!`,
    };
  }

  // Mirror C# fun_Textbox_Length() MaxLength rules (allow existing >20-char ERP keys on edit)
  const maxCodeLen = isEditing ? 100 : 20;
  if (paramCode.length > maxCodeLen) {
    return { ok: false, message: "ParamCode must be 20 characters or fewer." };
  }
  if (paramValue.length > 50) {
    return { ok: false, message: "ParamValue must be 50 characters or fewer." };
  }
  if (description.length > 100) {
    return { ok: false, message: "Description must be 100 characters or fewer." };
  }

  return {
    ok: true,
    data: { paramCode, paramValue, companyCode, description },
  };
}

module.exports = function createParamMasterRoutes(jwtSecret) {
  const router = express.Router();
  router.use(requireAuth(jwtSecret));

  // GET /api/param-master/companies — Dropdown options for dpdw_companyname
  router.get("/companies", async (req, res) => {
    try {
      const pool = await getPool();
      if (!pool) {
        return res.status(503).json({
          success: false,
          message: "Database connection unavailable.",
        });
      }
      const access = await checkParamMasterAccess(pool, req.user, "read");
      if (!access.allowed) {
        return res.status(403).json({ success: false, message: access.reason });
      }
      const result = await pool.request().query(`
        SELECT
          RTRIM(LTRIM(CAST(CompanyCode AS VARCHAR(20)))) AS companyCode,
          RTRIM(LTRIM(ISNULL(CompanyName, ''))) AS companyName
        FROM dbo.tblMaCompany
        ORDER BY CompanyName
      `);
      return res.status(200).json({
        success: true,
        companies: result.recordset || [],
      });
    } catch (err) {
      console.error("❌ [PARAM MASTER COMPANIES ERROR]:", err.message);
      return res.status(500).json({
        success: false,
        message: "Failed to load companies.",
      });
    }
  });

  // GET /api/param-master?search=... — Load or Search ParamMaster rows
  router.get("/", async (req, res) => {
    try {
      const pool = await getPool();
      if (!pool) {
        return res.status(503).json({
          success: false,
          message: "Database connection unavailable.",
        });
      }
      const access = await checkParamMasterAccess(pool, req.user, "read");
      if (!access.allowed) {
        return res.status(403).json({ success: false, message: access.reason });
      }

      const search = trimStr(req.query.search || "");
      const items = await getAllParams(pool, { search, forceRefresh: true });

      return res.status(200).json({
        success: true,
        items,
        access: {
          edition: access.edition,
          canAdd: access.canAdd,
          canUpdate: access.canUpdate,
          canDelete: access.canDelete,
        },
      });
    } catch (err) {
      console.error("❌ [PARAM MASTER LIST ERROR]:", err.message);
      return res.status(500).json({
        success: false,
        message: "Failed to load Param Master list.",
      });
    }
  });

  // POST /api/param-master — Insert or Update ParamMaster (mirrors btn_save_Click)
  router.post("/", async (req, res) => {
    try {
      const check = validateParamMasterInput(req.body || {});
      if (!check.ok) {
        return res.status(400).json({
          success: false,
          message: check.message,
        });
      }

      const pool = await getPool();
      if (!pool) {
        return res.status(503).json({
          success: false,
          message: "Database connection unavailable.",
        });
      }
      const access = await checkParamMasterAccess(pool, req.user, "write");
      if (!access.allowed) {
        return res.status(403).json({ success: false, message: access.reason });
      }

      const username = trimStr(req.user?.userCode || req.user?.userName || "SYSTEM").toUpperCase();
      await upsertParam(pool, { ...check.data, username });

      return res.status(200).json({
        success: true,
        message: "Saved successfully.",
      });
    } catch (err) {
      console.error("❌ [PARAM MASTER SAVE ERROR]:", err.message);
      return res.status(500).json({
        success: false,
        message: err.message || "Failed to save Param Master.",
      });
    }
  });

  // DELETE /api/param-master/:paramCode — Delete ParamMaster row (mirrors dg_parammaster_RowDeleting)
  router.delete("/:paramCode", async (req, res) => {
    try {
      const paramCode = trimStr(req.params.paramCode);
      if (!paramCode) {
        return res.status(400).json({
          success: false,
          message: "ParamCode is required.",
        });
      }

      const pool = await getPool();
      if (!pool) {
        return res.status(503).json({
          success: false,
          message: "Database connection unavailable.",
        });
      }
      const access = await checkParamMasterAccess(pool, req.user, "delete");
      if (!access.allowed) {
        return res.status(403).json({ success: false, message: access.reason });
      }

      await deleteParam(pool, paramCode);

      return res.status(200).json({
        success: true,
        message: "Deleted successfully.",
      });
    } catch (err) {
      console.error("❌ [PARAM MASTER DELETE ERROR]:", err.message);
      return res.status(500).json({
        success: false,
        message: "Failed to delete Param Master.",
      });
    }
  });

  return router;
};
