const jwt = require("jsonwebtoken");
const { getPool } = require("../db");

function signToken(user) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET doit contenir au moins 32 caractères.");
  }
  return jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
}
async function requireUser(req, res, next) {
  try {
    const token = req.cookies.lb_token;
    if (!token) return res.status(401).json({ error: "Connexion requise." });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const result = await getPool().query(
      "SELECT id, full_name, email, whatsapp, phone, role, is_blocked FROM users WHERE id = $1 LIMIT 1",
      [decoded.id]
    );
    const user = result.rows[0];
    if (!user || user.is_blocked) return res.status(403).json({ error: "Compte indisponible." });
    req.user = user;
    next();
  } catch (e) {
    return res.status(401).json({ error: "Session invalide ou expirée." });
  }
}
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") return res.status(403).json({ error: "Accès administrateur refusé." });
  next();
}
module.exports = { signToken, requireUser, requireAdmin };
