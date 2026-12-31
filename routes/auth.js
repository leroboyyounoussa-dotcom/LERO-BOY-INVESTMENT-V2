
const router = require("express").Router();
const bcrypt = require("bcryptjs");
const { getPool } = require("../db");
const { signToken, requireUser } = require("../middleware/auth");

function setCookie(res, token) {
  res.cookie("lb_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/"
  });
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

router.post("/register", async (req, res, next) => {
  try {
    const { full_name, email, whatsapp, phone, password } = req.body || {};

    const name = String(full_name || "").trim();
    const normalizedEmail = normalizeEmail(email);
    const contact = String(whatsapp || "").trim();
    const optionalPhone = phone ? String(phone).trim() : null;
    const pass = String(password || "");

    if (!name || !normalizedEmail || !contact || !pass) {
      return res.status(400).json({
        error: "Tous les champs obligatoires doivent être remplis."
      });
    }

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({
        error: "Nom invalide."
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        error: "Adresse e-mail invalide."
      });
    }

    if (normalizedEmail.length > 254) {
      return res.status(400).json({
        error: "Adresse e-mail trop longue."
      });
    }

    if (contact.length < 6 || contact.length > 30) {
      return res.status(400).json({
        error: "Numéro WhatsApp invalide."
      });
    }

    if (pass.length < 10 || Buffer.byteLength(pass, "utf8") > 72) {
      return res.status(400).json({
        error: "Le mot de passe doit contenir au moins 10 caractères et ne pas dépasser 72 octets."
      });
    }

    if (optionalPhone && optionalPhone.length > 30) {
      return res.status(400).json({
        error: "Numéro de téléphone invalide."
      });
    }

    const hash = await bcrypt.hash(pass, 12);

    const result = await getPool().query(
      `INSERT INTO users
       (full_name, email, whatsapp, phone, password_hash)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, full_name, email, whatsapp, phone, role`,
      [name, normalizedEmail, contact, optionalPhone, hash]
    );

    const user = result.rows[0];
    const token = signToken(user);

    setCookie(res, token);

    return res.status(201).json({ user });

  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        error: "Cette adresse e-mail est déjà utilisée."
      });
    }

    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    const normalizedEmail = normalizeEmail(email);
    const pass = String(password || "");

    if (!normalizedEmail || !pass) {
      return res.status(400).json({
        error: "E-mail et mot de passe requis."
      });
    }

    const result = await getPool().query(
      `SELECT id, full_name, email, whatsapp, phone,
              password_hash, role, is_blocked
       FROM users
       WHERE email = $1
       LIMIT 1`,
      [normalizedEmail]
    );

    const user = result.rows[0];

    if (
      !user ||
      user.is_blocked ||
      !(await bcrypt.compare(pass, user.password_hash))
    ) {
      return res.status(401).json({
        error: "Identifiants incorrects."
      });
    }

    const token = signToken(user);
    setCookie(res, token);

    return res.json({
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        whatsapp: user.whatsapp,
        role: user.role
      }
    });

  } catch (error) {
    return next(error);
  }
});

router.get("/me", requireUser, (req, res) => {
  res.json({ user: req.user });
});

router.post("/logout", (_req, res) => {
  res.clearCookie("lb_token", {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
  });

  res.json({ ok: true });
});

module.exports = router;
