const jwt = require("jsonwebtoken");

function createToken(account, role) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters.");
  }
  return jwt.sign(
    { id: String(account._id), role },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
}

module.exports = createToken;
