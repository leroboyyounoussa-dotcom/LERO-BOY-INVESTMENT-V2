
const express = require("express");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const path = require("path");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./routes/auth");
const productRoutes = require("./routes/products");
const adminRoutes = require("./routes/admin");

const app = express();

app.set("trust proxy", 1);

app.use(helmet({ contentSecurityPolicy: false }));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));
app.use(cookieParser());

app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30
  }),
  authRoutes
);

app.use("/api/products", productRoutes);
app.use("/api/admin", adminRoutes);

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    app: "LERO BOY INVESTMENT V2"
  });
});

// Les API inconnues doivent retourner du JSON.
app.use("/api", (_req, res) => {
  res.status(404).json({
    error: "Route API introuvable."
  });
});

// Servir les fichiers du site.
app.use(express.static(path.join(__dirname, "public")));

// Afficher la page principale.
app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Gestion générale des erreurs.
app.use((err, _req, res, _next) => {
  console.error(err);

  res.status(500).json({
    error: "Une erreur interne est survenue."
  });
});

module.exports = app;
