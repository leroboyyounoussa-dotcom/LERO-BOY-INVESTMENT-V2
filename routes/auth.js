const router = require("express").Router();
const bcrypt = require("bcryptjs");
const { getPool } = require("../db");
const { signToken, requireUser } = require("../middleware/auth");

function setCookie(res, token) {
  res.cookie("lb_token", token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", maxAge: 7 * 24 * 60 * 60 * 1000, path: "/"
  });
}
router.post("/register", async (req, res, next) => {
  try {
    const { full_name, email, whatsapp, phone, password } = req.body;
    if (!full_name || !email || !whatsapp || !password) return res.status(400).json({ error: "Tous les champs obligatoires doivent être remplis." });
    if (String(full_name).trim().length < 2 || String(full_name).length > 100) return res.status(400).json({ error: "Nom invalide." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: "Adresse e-mail invalide." });
    if (String(password).length < 10) return res.status(400).json({ error: "Le mot de passe doit contenir au moins 10 caractères." });
    const hash = await bcrypt.hash(password, 12);
    const q = await getPool().query(
      `INSERT INTO users (full_name, email, whatsapp, phone, password_hash)
       VALUES ($1, LOWER($2), $3, $4, $5)
       RETURNING id, full_name, email, whatsapp, phone, role`,
      [String(full_name).trim(), String(email).trim(), String(whatsapp).trim(), phone || null, hash]
    );
    setCookie(res, signToken(q.rows[0]));
    res.status(201).json({ user: q.rows[0] });
  } catch (e) {
    if (e.code === "23505") return res.status(409).json({ error: "Cette adresse e-mail est déjà utilisée." });
    next(e);
  }
});
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "E-mail et mot de passe requis." });
    const q = await getPool().query("SELECT * FROM users WHERE email = LOWER($1) LIMIT 1", [String(email).trim()]);
    const user = q.rows[0];
    if (!user || user.is_blocked || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: "Identifiants incorrects." });
    setCookie(res, signToken(user));
    res.json({ user: { id: user.id, full_name: user.full_name, email: user.email, whatsapp: user.whatsapp, role: user.role } });
  } catch (e) { next(e); }
});
router.get("/me", requireUser, (req, res) => res.json({ user: req.user }));
router.post("/logout", (_req, res) => { res.clearCookie("lb_token", { path: "/" }); res.json({ ok: true }); });
module.exports = router;
