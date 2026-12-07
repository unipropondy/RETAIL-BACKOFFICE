// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: middlewares/authMiddleware.js
// Description: JWT verification and server-side token revocation for logout.
// ==============================================================================

const jwt = require("jsonwebtoken");

const revokedTokens = new Set();

function revokeToken(token) {
  if (token) revokedTokens.add(token);
}

function requireAuth(jwtSecret) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

    if (!token) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED",
        message: "Authentication token is required.",
      });
    }

    if (revokedTokens.has(token)) {
      return res.status(401).json({
        success: false,
        code: "SESSION_EXPIRED",
        message: "Session has been logged out. Please login again.",
      });
    }

    try {
      const decoded = jwt.verify(token, jwtSecret);
      req.user = decoded;
      req.token = token;
      return next();
    } catch (err) {
      const isExpired = err.name === "TokenExpiredError";
      return res.status(401).json({
        success: false,
        code: isExpired ? "SESSION_EXPIRED" : "INVALID_TOKEN",
        message: isExpired
          ? "Session expired. Please login again."
          : "Invalid authentication token.",
      });
    }
  };
}

module.exports = {
  requireAuth,
  revokeToken,
};
