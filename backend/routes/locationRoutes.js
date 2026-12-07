// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: routes/locationRoutes.js
// Description: Location Master API routes (GET/POST/DELETE /api/location).
// Tables Used:
//   - dbo.tblMaLocation (LocationCode, LocationName, RegionCode, CompanyCode,
//     Address1-3, TelePhone, Fax, ShortCode, EODDate, PriceControl, CostControl,
//     IsActive, CreateUser, CreateDate, ModifyUser, ModifyDate) -> Main records
//   - dbo.tblMaRegion (RegionCode, RegionName) -> Region dropdown
//   - dbo.tblMaCompany (CompanyCode, CompanyName) -> Company lookup
// ==============================================================================

const express = require("express");
const { sql, getPool } = require("../config/db");
const { requireAuth } = require("../middlewares/authMiddleware");

function trimStr(v) {
  return v === null || v === undefined ? "" : String(v).trim();
}

function toSqlDate(ddmmyyyy) {
  const s = trimStr(ddmmyyyy);
  if (!s) return new Date().toISOString().slice(0, 10);
  const parts = s.split("/");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return s;
}

module.exports = function createLocationRoutes(JWT_SECRET) {
  const router = express.Router();
  const auth = requireAuth(JWT_SECRET);

  // GET /api/location — List locations (with optional ?search=), regions, company, and next ShortCode
  router.get("/", auth, async (req, res) => {
    try {
      const pool = await getPool();
      const search = trimStr(req.query.search);

      const locReq = pool.request();
      let locQuery = `
        SELECT
          l.*,
          CONVERT(varchar(10), l.EODDate, 103) AS Eod,
          ISNULL(r.RegionName, l.RegionCode) AS RegionName,
          ISNULL(c.CompanyName, l.CompanyCode) AS CompanyName
        FROM dbo.tblMaLocation l
        LEFT JOIN dbo.tblMaRegion r ON RTRIM(LTRIM(r.RegionCode)) = RTRIM(LTRIM(l.RegionCode))
        LEFT JOIN dbo.tblMaCompany c ON RTRIM(LTRIM(c.CompanyCode)) = RTRIM(LTRIM(l.CompanyCode))
      `;
      if (search) {
        locReq.input("Search", sql.VarChar(100), `%${search}%`);
        locQuery += `
          WHERE l.LocationCode LIKE @Search
             OR l.LocationName LIKE @Search
        `;
      }
      locQuery += ` ORDER BY l.LocationCode`;

      const [locRes, regRes, compRes, shortRes] = await Promise.all([
        locReq.query(locQuery),
        pool
          .request()
          .query(`SELECT RegionCode, RegionName FROM dbo.tblMaRegion ORDER BY RegionName`)
          .catch(() => ({ recordset: [] })),
        pool
          .request()
          .query(`SELECT TOP 1 CompanyCode, CompanyName FROM dbo.tblMaCompany ORDER BY CompanyCode`)
          .catch(() => ({ recordset: [] })),
        pool
          .request()
          .query(`SELECT TOP 1 (ISNULL(TRY_CAST(ShortCode AS INT), 0) + 1) AS NextShortCode FROM dbo.tblMaLocation ORDER BY TRY_CAST(ShortCode AS INT) DESC`)
          .catch(() => ({ recordset: [{ NextShortCode: 1 }] })),
      ]);

      return res.json({
        success: true,
        locations: locRes.recordset || [],
        regions: regRes.recordset || [],
        company: compRes.recordset?.[0] || null,
        nextShortCode: String(shortRes.recordset?.[0]?.NextShortCode ?? "0"),
      });
    } catch (err) {
      console.error("GET /api/location error:", err);
      return res.status(500).json({ success: false, message: err.message || "Failed to load locations" });
    }
  });

  // GET /api/location/:code — Get single location by LocationCode
  router.get("/:code", auth, async (req, res) => {
    try {
      const pool = await getPool();
      const code = trimStr(req.params.code);
      const result = await pool
        .request()
        .input("LocationCode", sql.VarChar(10), code)
        .query(`
          SELECT
            l.LocationCode,
            l.LocationName,
            l.RegionCode,
            ISNULL(r.RegionName, l.RegionCode) AS RegionName,
            l.CompanyCode,
            ISNULL(c.CompanyName, l.CompanyCode) AS CompanyName,
            l.Address1,
            l.Address2,
            l.Address3,
            l.TelePhone,
            l.Fax,
            l.ShortCode,
            CONVERT(varchar(10), l.EODDate, 103) AS Eod,
            l.ModifyUser,
            l.PriceControl,
            l.CostControl,
            l.IsActive
          FROM dbo.tblMaLocation l
          LEFT JOIN dbo.tblMaRegion r ON RTRIM(LTRIM(r.RegionCode)) = RTRIM(LTRIM(l.RegionCode))
          LEFT JOIN dbo.tblMaCompany c ON RTRIM(LTRIM(c.CompanyCode)) = RTRIM(LTRIM(l.CompanyCode))
          WHERE RTRIM(LTRIM(l.LocationCode)) = @LocationCode
        `);

      return res.json({
        success: true,
        location: result.recordset?.[0] || null,
      });
    } catch (err) {
      console.error("GET /api/location/:code error:", err);
      return res.status(500).json({ success: false, message: err.message || "Failed to load location" });
    }
  });

  // POST /api/location — Insert or Update Location
  router.post("/", auth, async (req, res) => {
    try {
      const body = req.body || {};
      const locationCode = trimStr(body.LocationCode);
      const locationName = trimStr(body.LocationName);
      const regionCode = trimStr(body.RegionCode);

      if (!locationCode) {
        return res.status(400).json({ success: false, message: "Enter Location Code" });
      }
      if (!locationName) {
        return res.status(400).json({ success: false, message: "Enter Location Name" });
      }
      if (!regionCode) {
        return res.status(400).json({ success: false, message: "Select Region Name" });
      }

      const pool = await getPool();
      const existing = await pool
        .request()
        .input("LocationCode", sql.VarChar(10), locationCode)
        .query(`SELECT TOP 1 LocationCode FROM dbo.tblMaLocation WHERE RTRIM(LTRIM(LocationCode)) = @LocationCode`);

      const isUpdate = existing.recordset.length > 0 && Boolean(body.isEditing);
      if (existing.recordset.length > 0 && !body.isEditing) {
        return res.status(400).json({ success: false, message: "Location Code already exists." });
      }

      const compRes = await pool
        .request()
        .query(`SELECT TOP 1 CompanyCode FROM dbo.tblMaCompany ORDER BY CompanyCode`)
        .catch(() => ({ recordset: [] }));
      const companyCode = trimStr(body.CompanyCode) || trimStr(compRes.recordset?.[0]?.CompanyCode) || "1";
      const username = trimStr(req.user?.userCode || req.user?.username || "ADMIN").toUpperCase();

      const reqDb = pool.request();
      reqDb.input("LocationCode", sql.VarChar(10), locationCode);
      reqDb.input("LocationName", sql.VarChar(50), locationName);
      reqDb.input("RegionCode", sql.VarChar(20), regionCode);
      reqDb.input("CompanyCode", sql.VarChar(10), companyCode);
      reqDb.input("Address1", sql.VarChar(50), trimStr(body.Address1));
      reqDb.input("Address2", sql.VarChar(50), trimStr(body.Address2));
      reqDb.input("Address3", sql.VarChar(50), trimStr(body.Address3));
      reqDb.input("TelePhone", sql.VarChar(50), trimStr(body.TelePhone));
      reqDb.input("Fax", sql.VarChar(50), trimStr(body.Fax));
      reqDb.input("ShortCode", sql.VarChar(20), trimStr(body.ShortCode) || "0");
      reqDb.input("Eod", sql.VarChar(20), toSqlDate(body.Eod));
      reqDb.input("PriceControl", sql.VarChar(100), trimStr(body.PriceControl));
      reqDb.input("CostControl", sql.VarChar(100), trimStr(body.CostControl));
      reqDb.input("IsActive", sql.Bit, body.IsActive === false || body.IsActive === "0" ? 0 : 1);
      reqDb.input("User", sql.VarChar(50), username);

      if (isUpdate) {
        await reqDb.query(`
          UPDATE dbo.tblMaLocation
          SET
            LocationName = @LocationName,
            RegionCode = @RegionCode,
            CompanyCode = @CompanyCode,
            Address1 = @Address1,
            Address2 = @Address2,
            Address3 = @Address3,
            TelePhone = @TelePhone,
            Fax = @Fax,
            ShortCode = @ShortCode,
            EODDate = @Eod,
            PriceControl = @PriceControl,
            CostControl = @CostControl,
            IsActive = @IsActive,
            ModifyUser = @User,
            ModifyDate = GETDATE()
          WHERE RTRIM(LTRIM(LocationCode)) = @LocationCode
        `);
      } else {
        await reqDb.query(`
          INSERT INTO dbo.tblMaLocation (
            LocationCode, LocationName, RegionCode, CompanyCode,
            Address1, Address2, Address3, TelePhone, Fax,
            ShortCode, EODDate, PriceControl, CostControl, IsActive,
            CreateUser, CreateDate, ModifyUser, ModifyDate
          )
          VALUES (
            @LocationCode, @LocationName, @RegionCode, @CompanyCode,
            @Address1, @Address2, @Address3, @TelePhone, @Fax,
            @ShortCode, @Eod, @PriceControl, @CostControl, @IsActive,
            @User, GETDATE(), @User, GETDATE()
          )
        `);
      }

      return res.json({ success: true, message: "Saved successfully." });
    } catch (err) {
      console.error("POST /api/location error:", err);
      return res.status(500).json({ success: false, message: err.message || "Error in Save" });
    }
  });

  // DELETE /api/location/:code — Delete Location
  router.delete("/:code", auth, async (req, res) => {
    try {
      const pool = await getPool();
      const code = trimStr(req.params.code);
      if (!code) {
        return res.status(400).json({ success: false, message: "Location Code is required" });
      }
      await pool
        .request()
        .input("LocationCode", sql.VarChar(10), code)
        .query(`DELETE FROM dbo.tblMaLocation WHERE RTRIM(LTRIM(LocationCode)) = @LocationCode`);

      return res.json({ success: true, message: "Deleted Successfully." });
    } catch (err) {
      console.error("DELETE /api/location/:code error:", err);
      return res.status(500).json({ success: false, message: err.message || "Error deleting location" });
    }
  });

  return router;
};
