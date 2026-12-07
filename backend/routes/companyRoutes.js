// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: routes/companyRoutes.js
// Description: Company Master API routes (GET/POST /api/company).
// Tables Used:
//   - dbo.tblMaCompany (CompanyCode, CompanyName, CompanyShortCode, Address1-3,
//     Country, PostalCode, Phone, Fax, Email, URL, LocationCode, MainLocationCode,
//     BizRegNo, TaxRegNo, TaxType, PurchaseTaxType, SalesTaxType, POSTaxType,
//     TaxPerc, Server, DisplayName, FromEmailId, Password, SSL, Port, EODDate,
//     DisplayMessage1-2, Remarks, MaxDiscountAllowed, MaxPriceChangeAllowed, CompanyLogo)
//   - dbo.tblMaLocation (LocationCode, LocationName) -> Location dropdowns
//   - dbo.tblMaTax (ID/TaxCode, TaxType/TaxName) -> Tax Type dropdowns
//   - dbo.tblReceiptPrintMessage (MessageText) -> Bill Messages
// ==============================================================================

const express = require("express");
const sql = require("mssql");
const jwt = require("jsonwebtoken");

module.exports = function createCompanyRoutes(JWT_SECRET) {
  const router = express.Router();

  function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    try {
      req.user = jwt.verify(token, JWT_SECRET);
      next();
    } catch {
      return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }
  }

  // GET /api/company — Load company list, bill messages, locations, and tax types
  router.get("/", requireAuth, async (req, res) => {
    try {
      const pool = await sql.connect();
      const [compRes, locRes, taxRes, billRes] = await Promise.all([
        pool.request().query(`
          SELECT
            c.CompanyCode,
            c.CompanyName,
            c.CompanyShortCode,
            c.Address1,
            c.Address2,
            c.Address3,
            c.Country,
            c.PostalCode,
            c.Phone,
            c.Fax,
            c.Email,
            c.URL,
            c.LocationCode,
            ISNULL(l.LocationName, c.LocationCode) AS LocationName,
            c.MainLocationCode,
            c.BizRegNo,
            c.TaxRegNo,
            c.TaxType,
            c.PurchaseTaxType,
            c.SalesTaxType,
            c.POSTaxType,
            c.TaxPerc AS TaxPerc1,
            c.Server,
            c.DisplayName,
            c.FromEmailId,
            c.Password,
            c.SSL,
            c.Port,
            CONVERT(varchar(20), c.EODDate, 103) AS EODDate1,
            c.DisplayMessage1,
            c.DisplayMessage2,
            c.Remarks,
            c.MaxDiscountAllowed,
            c.MaxPriceChangeAllowed
          FROM dbo.tblMaCompany c
          LEFT JOIN dbo.tblMaLocation l ON l.LocationCode = c.LocationCode
          ORDER BY c.CompanyCode
        `),
        pool.request().query(`
          SELECT LocationCode, LocationName
          FROM dbo.tblMaLocation
          ORDER BY LocationName
        `),
        pool.request().query(`
          SELECT *
          FROM dbo.tblMaTax
        `),
        pool.request().query(`
          SELECT MessageText
          FROM dbo.tblReceiptPrintMessage
        `),
      ]);

      return res.json({
        success: true,
        companies: compRes.recordset || [],
        locations: locRes.recordset || [],
        taxTypes: (taxRes.recordset || []).map((r) => {
          const vals = Object.values(r);
          return {
            ID: r.ID ?? r.TaxCode ?? r.Code ?? r.TaxID ?? vals[0],
            TaxType: r.TaxType ?? r.TaxName ?? r.Description ?? r.TaxDesc ?? vals[1] ?? vals[0],
          };
        }),
        billMessages: (billRes.recordset || []).map((r) => r.MessageText),
      });
    } catch (err) {
      console.error("GET /api/company error:", err);
      return res.status(500).json({ success: false, message: err.message || "Failed to load company data" });
    }
  });

  // POST /api/company — Insert or Update Company (enforcing 1-company rule) + Bill Messages + Logo
  router.post("/", requireAuth, async (req, res) => {
    try {
      const body = req.body || {};
      const pool = await sql.connect();

      const existing = await pool.request().query(`SELECT TOP 1 CompanyCode FROM dbo.tblMaCompany`);
      if (existing.recordset.length > 0 && String(existing.recordset[0].CompanyCode || "").trim() !== String(body.CompanyCode || "").trim()) {
        return res.status(400).json({
          success: false,
          message: "Can not able to create more than one company. Please contact system administrator.",
        });
      }

      const isUpdate = existing.recordset.length > 0;
      const reqDb = pool.request();
      reqDb.input("CompanyCode", sql.VarChar(10), body.CompanyCode || "");
      reqDb.input("CompanyName", sql.VarChar(50), body.CompanyName || "");
      reqDb.input("CompanyShortCode", sql.VarChar(10), body.CompanyShortCode || "");
      reqDb.input("Address1", sql.VarChar(50), body.Address1 || "");
      reqDb.input("Address2", sql.VarChar(50), body.Address2 || "");
      reqDb.input("Address3", sql.VarChar(50), body.Address3 || "");
      reqDb.input("Country", sql.VarChar(50), body.Country || "");
      reqDb.input("PostalCode", sql.VarChar(20), body.PostalCode || "");
      reqDb.input("Phone", sql.VarChar(50), body.Phone || "");
      reqDb.input("Fax", sql.VarChar(50), body.Fax || "");
      reqDb.input("Email", sql.VarChar(50), body.Email || "");
      reqDb.input("URL", sql.VarChar(50), body.URL || "");
      reqDb.input("LocationCode", sql.VarChar(20), body.LocationCode || "");
      reqDb.input("MainLocationCode", sql.VarChar(20), body.MainLocationCode || "");
      reqDb.input("BizRegNo", sql.VarChar(50), body.BizRegNo || "");
      reqDb.input("TaxRegNo", sql.VarChar(50), body.TaxRegNo || "");
      reqDb.input("POSTaxType", sql.VarChar(5), body.POSTaxType || "Z");
      reqDb.input("PurchaseTaxType", sql.VarChar(5), body.PurchaseTaxType || "Z");
      reqDb.input("SalesTaxType", sql.VarChar(5), body.SalesTaxType || "Z");
      reqDb.input("TaxPerc", sql.Decimal(18, 2), Number(body.TaxPerc) || 0);
      reqDb.input("Server", sql.VarChar(100), body.Server || "");
      reqDb.input("DisplayName", sql.VarChar(100), body.DisplayName || "");
      reqDb.input("FromEmailId", sql.VarChar(100), body.FromEmailId || "");
      reqDb.input("Password", sql.VarChar(100), body.Password || "");
      reqDb.input("SSL", sql.VarChar(1), body.SSL ? "1" : "0");
      reqDb.input("Port", sql.VarChar(10), body.Port || "");
      reqDb.input("DisplayMessage1", sql.VarChar(20), body.DisplayMessage1 || "");
      reqDb.input("DisplayMessage2", sql.VarChar(20), body.DisplayMessage2 || "");
      reqDb.input("Remarks", sql.VarChar(50), body.Remarks || "");
      reqDb.input("MaxDiscountAllowed", sql.VarChar(10), body.MaxDiscountAllowed || "0");
      reqDb.input("MaxPriceChangeAllowed", sql.VarChar(10), body.MaxPriceChangeAllowed || "0");

      if (isUpdate) {
        await reqDb.query(`
          UPDATE dbo.tblMaCompany
          SET
            Address1 = @Address1,
            Address2 = @Address2,
            Address3 = @Address3,
            Country = @Country,
            PostalCode = @PostalCode,
            Phone = @Phone,
            Fax = @Fax,
            Email = @Email,
            URL = @URL,
            BizRegNo = @BizRegNo,
            TaxRegNo = @TaxRegNo,
            TaxType = @POSTaxType,
            POSTaxType = @POSTaxType,
            PurchaseTaxType = @PurchaseTaxType,
            SalesTaxType = @SalesTaxType,
            TaxPerc = @TaxPerc,
            Server = @Server,
            DisplayName = @DisplayName,
            FromEmailId = @FromEmailId,
            Password = @Password,
            SSL = @SSL,
            Port = @Port,
            DisplayMessage1 = @DisplayMessage1,
            DisplayMessage2 = @DisplayMessage2,
            Remarks = @Remarks,
            MaxDiscountAllowed = @MaxDiscountAllowed,
            MaxPriceChangeAllowed = @MaxPriceChangeAllowed
          WHERE CompanyCode = @CompanyCode
        `);
      } else {
        await reqDb.query(`
          INSERT INTO dbo.tblMaCompany (
            CompanyCode, CompanyName, CompanyShortCode, Address1, Address2, Address3,
            Country, PostalCode, Phone, Fax, Email, URL, LocationCode, MainLocationCode,
            BizRegNo, TaxRegNo, TaxType, POSTaxType, PurchaseTaxType, SalesTaxType, TaxPerc,
            Server, DisplayName, FromEmailId, Password, SSL, Port,
            DisplayMessage1, DisplayMessage2, Remarks, MaxDiscountAllowed, MaxPriceChangeAllowed
          ) VALUES (
            @CompanyCode, @CompanyName, @CompanyShortCode, @Address1, @Address2, @Address3,
            @Country, @PostalCode, @Phone, @Fax, @Email, @URL, @LocationCode, @MainLocationCode,
            @BizRegNo, @TaxRegNo, @POSTaxType, @POSTaxType, @PurchaseTaxType, @SalesTaxType, @TaxPerc,
            @Server, @DisplayName, @FromEmailId, @Password, @SSL, @Port,
            @DisplayMessage1, @DisplayMessage2, @Remarks, @MaxDiscountAllowed, @MaxPriceChangeAllowed
          )
        `);
      }

      if (body.CompanyLogoBase64) {
        const base64Data = String(body.CompanyLogoBase64).replace(/^data:image\/\w+;base64,/, "");
        const imgBuf = Buffer.from(base64Data, "base64");
        await pool
          .request()
          .input("ccode", sql.VarChar(10), body.CompanyCode)
          .input("img", sql.VarBinary(sql.MAX), imgBuf)
          .query(`UPDATE dbo.tblMaCompany SET CompanyLogo = @img WHERE CompanyCode = @ccode`);
      }

      if (Array.isArray(body.billMessages)) {
        try {
          await pool.request().query(`DELETE FROM dbo.tblReceiptPrintMessage`);
          for (const msg of body.billMessages) {
            if (String(msg).trim()) {
              await pool
                .request()
                .input("msg", sql.VarChar(50), String(msg).trim())
                .query(`INSERT INTO dbo.tblReceiptPrintMessage (MessageText) VALUES (@msg)`);
            }
          }
        } catch (bmErr) {
          console.warn("BillMessage update skipped:", bmErr.message);
        }
      }

      return res.json({ success: true, message: "Saved successfully." });
    } catch (err) {
      console.error("POST /api/company error:", err);
      return res.status(500).json({ success: false, message: err.message || "Failed to save company" });
    }
  });

  return router;
};
