// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: server.js
// Description: Main HTTP server entry point with non-blocking DB pool connection,
//              CORS support, dynamic cryptographic JWT secret, and auth routes.
// ==============================================================================

// Load secret variables from .env into process.env
require("dotenv").config();

// Express: Fast, unopinionated, minimalist web framework for Node.js
const express = require("express");

// CORS: Enables your React Native / Expo app (on port 8081) to communicate with this server (port 5000)
const cors = require("cors");

// Crypto: Built-in Node tool to generate unpredictable secure keys
const crypto = require("crypto");

// Database pool instance
const { getPool, isDbConnected } = require("./config/db");

// ==============================================================================
// 1. DYNAMIC JWT SECRET GENERATION
// ==============================================================================

// Generates a 64-byte random hex string every time the server boots up.
// This guarantees that security keys are freshly created on every deployment or server restart.
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(64).toString("hex");

// ==============================================================================
// 2. EXPRESS APPLICATION CONFIGURATION
// ==============================================================================

const app = express();
const PORT = process.env.PORT || 5000;

// Enable Cross-Origin requests from Expo web / mobile app
app.use(cors());

// Automatically parse incoming JSON request bodies
app.use(express.json());

// ==============================================================================
// 3. API ROUTES SETUP
// ==============================================================================

// Root health check endpoint to check server & database status
// Developer: JAVITH 28-10-2026
app.get("/", (req, res) => {
  res.json({
    status: "online",
    system: "Retail Backoffice Backend",
    database: process.env.DB_NAME,
    sqlServerReachable: isDbConnected(),
    timestamp: new Date().toISOString(),
  });
});

// Mount Login / Authentication routes (self-contained in routes/loginRoutes.js)
const loginRoutes = require("./routes/loginRoutes")(JWT_SECRET);
app.use("/api/login", loginRoutes);
app.use("/api/auth", loginRoutes);

// Mount Dashboard routes (protected by JWT + live user permissions)
const dashboardRoutes = require("./routes/dashboardRoutes")(JWT_SECRET);
app.use("/api/dashboard", dashboardRoutes);

// Mount Backoffice Configuration routes (live SQL Server + .env settings)
const configRoutes = require("./config/configRoutes")(JWT_SECRET);
app.use("/api/config", configRoutes);

// Mount ParamMaster CRUD routes (migrated from ParamMaster.aspx.cs)
const paramMasterRoutes = require("./paramMaster/paramMasterRoutes")(JWT_SECRET);
app.use("/api/param-master", paramMasterRoutes);

// Mount Company Master routes (migrated from Company.aspx.cs)
const companyRoutes = require("./routes/companyRoutes")(JWT_SECRET);
app.use("/api/company", companyRoutes);

// Mount Location Master routes (migrated from Location.aspx.cs)
const locationRoutes = require("./routes/locationRoutes")(JWT_SECRET);
app.use("/api/location", locationRoutes);

// Mount Terminal Master routes (migrated from Terminal.aspx.cs)
const terminalRoutes = require("./routes/terminalRoutes")(JWT_SECRET);
app.use("/api/terminal", terminalRoutes);

// ==============================================================================
// 4. SERVER STARTUP (NON-BLOCKING)
// ==============================================================================

// Start listening for HTTP connections immediately
app.listen(PORT, async () => {
  console.log("====================================================");
  console.log(`🚀 Retail Backoffice Server is live on port: ${PORT}`);
  console.log(`🌐 Base URL: http://localhost:${PORT}`);
  console.log("🔒 JWT Session Security: Initialized");
  console.log("====================================================");

  // Attempt to connect to MS SQL in the background without blocking the HTTP server
  console.log("🔄 Checking MS SQL Server connection...");
  await getPool();
});
