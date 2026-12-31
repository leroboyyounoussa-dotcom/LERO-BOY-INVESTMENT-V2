
const jwt = require("jsonwebtoken");
const { getPool } = require("../db");

const TOKEN_EXPIRY = "7d";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET doit contenir au moins 32 caractères."
    );
  }

  return secret;
}

function signToken(user) {
  if (!user || !user.id) {
    throw new Error("Utilisateur invalide.");
  }

  return jwt.sign(
    { id: user.id },
    getJwtSecret(),
    {
      expiresIn: TOKEN_EXPIRY,
      issuer: "lero-boy-investment-v2",
      audience: "lero-boy-users"
    }
  );
}

async function requireUser(req, res, next) {
  try {
    const token = req.cookies?.lb_token;

    if (!token) {
      return res.status(401).json({
        error: "Connexion requise."
      });
    }

    const decoded = jwt.verify(
      token,
      getJwtSecret(),
      {
        issuer: "lero-boy-investment-v2",
        audience: "lero-boy-users",
        algorithms: ["HS256"]
      }
    );

    if (!decoded.id) {
      return res.status(401).json({
        error: "Session invalide."
      });
    }

    const result = await getPool().query(
      `SELECT id, full_name, email, whatsapp, phone, role, is_blocked
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [decoded.id]
    );

    const user = result.rows[0];

    if (!user || user.is_blocked) {
      return res.status(403).json({
        error: "Compte indisponible."
      });
    }

    req.user = user;
    return next();

  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        error: "Session invalide ou expirée."
      });
    }

    return next(error);
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      error: "Accès administrateur refusé."
    });
  }

  return next();
}

module.exports = {
  signToken,
  requireUser,
  requireAdmin
};
