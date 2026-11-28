const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const User = require("../models/User");

async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ message: "Authentication required. Send Bearer token." });
    }
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      return res.status(500).json({ message: "JWT_SECRET must be at least 32 characters." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    let account;

    if (decoded.role === "admin" || decoded.role === "super_admin") {
      account = await Admin.findById(decoded.id);
    } else if (decoded.role === "user") {
      account = await User.findById(decoded.id);
    }

    if (!account || account.isActive === false) {
      return res.status(401).json({ message: "Account not found or inactive." });
    }

    req.account = account;
    req.auth = { id: String(account._id), role: decoded.role };
    next();
  } catch (_error) {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}

module.exports = protect;
