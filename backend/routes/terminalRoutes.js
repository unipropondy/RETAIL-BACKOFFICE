// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: routes/terminalRoutes.js
// Description: Terminal Master API routes (GET/POST/DELETE /api/terminal).
// Tables Used:
//   - dbo.tblMaTerminal (TerminalCode, TerminalName, ComputerName, LocationCode,
//     Remarks, TillAmount, SettlementPrint, TranDetailPrint, ShowCompTotal,
//     PrintShortExcess, XSalesPrint, CustDisplayRequired, CusDisplayPortNo,
//     CustomerDisplayType, CashDrawerInterface, DrawerPortNo, BarCodeRequired,
//     BarCodePortNo, BarcodeType, PrinterRequired, PrinterType, PrinterName,
//     CreateUser, CreateDate, ModifyUser, ModifyDate) -> Main terminal records
//   - dbo.tblMaLocation (LocationCode, LocationName) -> Location dropdown
//   - dbo.tblMaCustomerDisplay (ID, CustomerDisplay) -> Display Type dropdown
//   - dbo.tblMaBarCodeType (ID, BarCodeType) -> BarCode Type dropdown
// ==============================================================================

const express = require("express");
const { sql, getPool } = require("../config/db");
const { requireAuth } = require("../middlewares/authMiddleware");

function trimStr(v) {
  return v === null || v === undefined ? "" : String(v).trim();
}

module.exports = function createTerminalRoutes(JWT_SECRET) {
  const router = express.Router();
  const auth = requireAuth(JWT_SECRET);

  // GET /api/terminal — List terminals (with optional ?search=), locations, and device dropdowns
  router.get("/", auth, async (req, res) => {
    try {
      const pool = await getPool();
      const search = trimStr(req.query.search);

      const termReq = pool.request();
      let termQuery = `
        SELECT
          t.*,
          ISNULL(l.LocationName, t.LocationCode) AS LocationName
        FROM dbo.tblMaTerminal t
        LEFT JOIN dbo.tblMaLocation l ON RTRIM(LTRIM(l.LocationCode)) = RTRIM(LTRIM(t.LocationCode))
      `;
      if (search) {
        termReq.input("Search", sql.VarChar(100), `%${search}%`);
        termQuery += `
          WHERE t.TerminalCode LIKE @Search
             OR t.TerminalName LIKE @Search
        `;
      }
      termQuery += ` ORDER BY t.TerminalCode`;

      const [termRes, locRes, custDispRes, barcodeRes] = await Promise.all([
        termReq.query(termQuery),
        pool
          .request()
          .query(`SELECT LocationCode, LocationName FROM dbo.tblMaLocation ORDER BY LocationName`)
          .catch(() => ({ recordset: [] })),
        pool
          .request()
          .query(`SELECT ID, CustomerDisplay FROM dbo.tblMaCustomerDisplay ORDER BY ID`)
          .catch(() => ({ recordset: [] })),
        pool
          .request()
          .query(`SELECT ID, BarCodeType FROM dbo.tblMaBarCodeType ORDER BY ID`)
          .catch(() => ({ recordset: [] })),
      ]);

      return res.json({
        success: true,
        terminals: termRes.recordset || [],
        locations: locRes.recordset || [],
        customerDisplays: custDispRes.recordset || [],
        barcodeTypes: barcodeRes.recordset || [],
      });
    } catch (err) {
      console.error("GET /api/terminal error:", err);
      return res.status(500).json({ success: false, message: err.message || "Failed to load terminals" });
    }
  });

  // GET /api/terminal/:code — Get single terminal by TerminalCode
  router.get("/:code", auth, async (req, res) => {
    try {
      const pool = await getPool();
      const code = trimStr(req.params.code);
      const result = await pool
        .request()
        .input("TerminalCode", sql.VarChar(10), code)
        .query(`
          SELECT
            t.*,
            ISNULL(l.LocationName, t.LocationCode) AS LocationName
          FROM dbo.tblMaTerminal t
          LEFT JOIN dbo.tblMaLocation l ON RTRIM(LTRIM(l.LocationCode)) = RTRIM(LTRIM(t.LocationCode))
          WHERE RTRIM(LTRIM(t.TerminalCode)) = @TerminalCode
        `);

      return res.json({
        success: true,
        terminal: result.recordset?.[0] || null,
      });
    } catch (err) {
      console.error("GET /api/terminal/:code error:", err);
      return res.status(500).json({ success: false, message: err.message || "Failed to load terminal" });
    }
  });

  // POST /api/terminal — Insert or Update Terminal
  router.post("/", auth, async (req, res) => {
    try {
      const body = req.body || {};
      const terminalCode = trimStr(body.TerminalCode);
      const terminalName = trimStr(body.TerminalName);
      const computerName = trimStr(body.ComputerName);
      const locationCode = trimStr(body.LocationCode);

      if (!terminalCode) {
        return res.status(400).json({ success: false, message: "Enter Terminal Code" });
      }
      if (!terminalName) {
        return res.status(400).json({ success: false, message: "Enter Terminal Name" });
      }
      if (!computerName) {
        return res.status(400).json({ success: false, message: "Enter Computer Name" });
      }
      if (!locationCode) {
        return res.status(400).json({ success: false, message: "Enter Location Name" });
      }

      const cashDrawerInterface = trimStr(body.CashDrawerInterface) || "P";
      const drawerPortNo = trimStr(body.DrawerPortNo);
      if (cashDrawerInterface === "S" && !drawerPortNo) {
        return res.status(400).json({ success: false, message: "Enter Cash Drawer Interface Port ..!" });
      }

      const tillNum = Number(body.TillAmount ?? 0);
      if (!Number.isFinite(tillNum) || tillNum < 0) {
        return res.status(400).json({ success: false, message: "Enter valid Till Amount" });
      }

      const pool = await getPool();
      const existing = await pool
        .request()
        .input("TerminalCode", sql.VarChar(10), terminalCode)
        .query(`SELECT TOP 1 TerminalCode FROM dbo.tblMaTerminal WHERE RTRIM(LTRIM(TerminalCode)) = @TerminalCode`);

      const isUpdate = existing.recordset.length > 0 && Boolean(body.isEditing);
      if (existing.recordset.length > 0 && !body.isEditing) {
        return res.status(400).json({ success: false, message: "Terminal Code already exists." });
      }

      const username = trimStr(req.user?.userCode || req.user?.username || "ADMIN").toUpperCase();
      const reqDb = pool.request();
      reqDb.input("TerminalCode", sql.VarChar(10), terminalCode);
      reqDb.input("TerminalName", sql.VarChar(50), terminalName);
      reqDb.input("ComputerName", sql.VarChar(50), computerName);
      reqDb.input("LocationCode", sql.VarChar(10), locationCode);
      reqDb.input("Remarks", sql.VarChar(50), trimStr(body.Remarks));
      reqDb.input("TillAmount", sql.Decimal(18, 2), tillNum);
      reqDb.input("SettlementPrint", sql.VarChar(1), body.SettlementPrint ? "1" : "0");
      reqDb.input("TranDetailPrint", sql.VarChar(1), body.TranDetailPrint ? "1" : "0");
      reqDb.input("ShowCompTotal", sql.VarChar(1), body.ShowCompTotal ? "1" : "0");
      reqDb.input("PrintShortExcess", sql.VarChar(1), body.PrintShortExcess ? "1" : "0");
      reqDb.input("XSalesPrint", sql.VarChar(1), body.XSalesPrint ? "1" : "0");
      reqDb.input("CustDisplayRequired", sql.VarChar(1), body.CustDisplayRequired ? "1" : "0");
      reqDb.input("CusDisplayPortNo", sql.VarChar(10), trimStr(body.CusDisplayPortNo));
      reqDb.input("CustomerDisplayType", sql.VarChar(20), trimStr(body.CustomerDisplayType));
      reqDb.input("CashDrawerInterface", sql.VarChar(1), cashDrawerInterface);
      reqDb.input("DrawerPortNo", sql.VarChar(10), drawerPortNo);
      reqDb.input("BarCodeRequired", sql.VarChar(1), body.BarCodeRequired ? "1" : "0");
      reqDb.input("BarCodePortNo", sql.VarChar(10), trimStr(body.BarCodePortNo));
      reqDb.input("BarcodeType", sql.VarChar(20), trimStr(body.BarcodeType));
      reqDb.input("PrinterRequired", sql.VarChar(1), body.PrinterRequired ? "1" : "0");
      reqDb.input("PrinterType", sql.VarChar(10), trimStr(body.PrinterType) || "USB:");
      reqDb.input("PrinterName", sql.VarChar(100), trimStr(body.PrinterName));
      reqDb.input("CreateUser", sql.VarChar(50), username);

      if (isUpdate) {
        await reqDb.query(`
          UPDATE dbo.tblMaTerminal
          SET
            TerminalName = @TerminalName,
            ComputerName = @ComputerName,
            LocationCode = @LocationCode,
            Remarks = @Remarks,
            TillAmount = @TillAmount,
            SettlementPrint = @SettlementPrint,
            TranDetailPrint = @TranDetailPrint,
            ShowCompTotal = @ShowCompTotal,
            PrintShortExcess = @PrintShortExcess,
            XSalesPrint = @XSalesPrint,
            CustDisplayRequired = @CustDisplayRequired,
            CusDisplayPortNo = @CusDisplayPortNo,
            CustomerDisplayType = @CustomerDisplayType,
            CashDrawerInterface = @CashDrawerInterface,
            DrawerPortNo = @DrawerPortNo,
            BarCodeRequired = @BarCodeRequired,
            BarCodePortNo = @BarCodePortNo,
            BarcodeType = @BarcodeType,
            PrinterRequired = @PrinterRequired,
            PrinterType = @PrinterType,
            PrinterName = @PrinterName,
            ModifyUser = @CreateUser,
            ModifyDate = GETDATE()
          WHERE RTRIM(LTRIM(TerminalCode)) = @TerminalCode
        `);
      } else {
        await reqDb.query(`
          INSERT INTO dbo.tblMaTerminal (
            TerminalCode, TerminalName, ComputerName, LocationCode, Remarks, TillAmount,
            SettlementPrint, TranDetailPrint, ShowCompTotal, PrintShortExcess, XSalesPrint,
            CustDisplayRequired, CusDisplayPortNo, CustomerDisplayType,
            CashDrawerInterface, DrawerPortNo,
            BarCodeRequired, BarCodePortNo, BarcodeType,
            PrinterRequired, PrinterType, PrinterName,
            CreateUser, CreateDate, ModifyUser, ModifyDate
          )
          VALUES (
            @TerminalCode, @TerminalName, @ComputerName, @LocationCode, @Remarks, @TillAmount,
            @SettlementPrint, @TranDetailPrint, @ShowCompTotal, @PrintShortExcess, @XSalesPrint,
            @CustDisplayRequired, @CusDisplayPortNo, @CustomerDisplayType,
            @CashDrawerInterface, @DrawerPortNo,
            @BarCodeRequired, @BarCodePortNo, @BarcodeType,
            @PrinterRequired, @PrinterType, @PrinterName,
            @CreateUser, GETDATE(), @CreateUser, GETDATE()
          )
        `);
      }

      return res.json({ success: true, message: "Saved successfully." });
    } catch (err) {
      console.error("POST /api/terminal error:", err);
      return res.status(500).json({ success: false, message: err.message || "Error in Save" });
    }
  });

  // DELETE /api/terminal/:code — Delete Terminal
  router.delete("/:code", auth, async (req, res) => {
    try {
      const pool = await getPool();
      const code = trimStr(req.params.code);
      if (!code) {
        return res.status(400).json({ success: false, message: "Terminal Code is required" });
      }
      await pool
        .request()
        .input("TerminalCode", sql.VarChar(10), code)
        .query(`DELETE FROM dbo.tblMaTerminal WHERE RTRIM(LTRIM(TerminalCode)) = @TerminalCode`);

      return res.json({ success: true, message: "Deleted Successfully." });
    } catch (err) {
      console.error("DELETE /api/terminal/:code error:", err);
      return res.status(500).json({ success: false, message: err.message || "Error deleting terminal" });
    }
  });

  return router;
};
