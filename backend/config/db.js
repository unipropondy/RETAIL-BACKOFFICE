// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: config/db.js
// Description: Microsoft SQL Server connection pool manager with auto-retry
//              and non-blocking startup (handles temporary network disconnects).
// ==============================================================================

// Load secret variables from .env into process.env
require("dotenv").config();

// Import the official Microsoft SQL driver for Node.js
const sql = require("mssql");

// Database connection configuration object
// Supports both Remote VPN testing (e.g. 26.63.60.58:5799) and Local Customer Deployment (LAN IP or Localhost)
const dbPortParsed = parseInt(process.env.DB_PORT, 10);
const dbConfig = {
  // Database user from .env
  user: process.env.DB_USER,

  // Database password from .env
  password: process.env.DB_PASSWORD,

  // IP address or hostname of your SQL Server machine (e.g. 26.63.60.58, 192.168.1.10, localhost)
  server: process.env.DB_SERVER || 'localhost',

  // Custom port number for SQL Server (defaults to 1433 if not provided)
  port: !isNaN(dbPortParsed) && dbPortParsed > 0 ? dbPortParsed : 1433,

  // Target database name
  database: process.env.DB_NAME,

  options: {
    // Disable SSL encryption requirement for local / Radmin VPN network
    encrypt: false,

    // Trust the server certificate to avoid handshake validation errors
    trustServerCertificate: true,

    // Optional SQL Server instance name (e.g. SQLEXPRESS if configured)
    instanceName: process.env.DB_INSTANCE || undefined,
  },

  // Connection pool options tuned for low-latency retail backoffice transactions across 1-10+ terminals
  pool: {
    max: parseInt(process.env.DB_POOL_MAX, 10) || 25,
    min: parseInt(process.env.DB_POOL_MIN, 10) || 2, // Keep warm connections active to eliminate TCP/auth reconnect latency
    idleTimeoutMillis: 60000,
  },

  // Connection timeout in milliseconds (30 seconds for VPN resilience)
  connectionTimeout: 30000,
  requestTimeout: 30000,
};

// Variable holding the active pool promise
let poolPromise = null;

// Track if database is currently reachable
let isConnected = false;

// Function to establish or retrieve the active database pool
async function getPool() {
  if (poolPromise) {
    return poolPromise;
  }

  try {
    // Create new connection pool to MS SQL Server
    poolPromise = await sql.connect(dbConfig);
    isConnected = true;
    console.log(
      `✅ [DB] Successfully connected to MS SQL Server (${process.env.DB_SERVER}:${process.env.DB_PORT})`,
    );
    return poolPromise;
  } catch (error) {
    isConnected = false;
    poolPromise = null;
    // Log friendly warning without crashing the entire backend server
    console.warn(
      `⚠️ [DB] SQL Server currently unreachable at ${process.env.DB_SERVER}:${process.env.DB_PORT} (${error.message}).`,
    );
    console.warn(
      `ℹ️ [DB] Running in resilient mode. System will retry on next query.`,
    );
    return null;
  }
}

// Helper to check connection status
function isDbConnected() {
  return isConnected;
}

// Reconfigure and reconnect the SQL pool live when Server/Port/DB Name changes in Config
async function reconnectPool({ server, port, database }) {
  const prevServer = dbConfig.server;
  const prevPort = dbConfig.port;
  const prevDatabase = dbConfig.database;

  const nextServer = server || prevServer;
  const nextPort = port ? Number(port) : prevPort;
  const nextDatabase = database || prevDatabase;

  const nextConfig = {
    ...dbConfig,
    server: nextServer,
    port: nextPort,
    database: nextDatabase,
  };

  try {
    const testPool = new sql.ConnectionPool(nextConfig);
    await testPool.connect();
    await testPool.close();
  } catch (err) {
    return { ok: false, message: err?.message || "Unable to connect to new SQL Server." };
  }

  try {
    if (poolPromise && typeof poolPromise.close === "function") {
      await poolPromise.close();
    }
  } catch {
    // ignore close error
  }

  poolPromise = null;
  isConnected = false;
  dbConfig.server = nextServer;
  dbConfig.port = nextPort;
  dbConfig.database = nextDatabase;
  process.env.DB_SERVER = String(nextServer);
  process.env.DB_PORT = String(nextPort);
  process.env.DB_NAME = String(nextDatabase);

  const newPool = await getPool();
  if (!newPool) {
    dbConfig.server = prevServer;
    dbConfig.port = prevPort;
    dbConfig.database = prevDatabase;
    process.env.DB_SERVER = String(prevServer);
    process.env.DB_PORT = String(prevPort);
    process.env.DB_NAME = String(prevDatabase);
    await getPool();
    return { ok: false, message: "Failed to switch SQL Server connection." };
  }

  return { ok: true };
}

module.exports = {
  sql,
  getPool,
  isDbConnected,
  reconnectPool,
};
