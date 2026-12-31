const router = require("express").Router();
const { getPool } = require("../db");
const { requireUser } = require("../middleware/auth");

router.get("/", async (req, res, next) => {
  try {
    const search = String(req.query.q || "").trim().slice(0, 80);
    const category = String(req.query.category || "").trim().slice(0, 80);
    const q = await getPool().query(
      `SELECT p.id, p.name, p.image_url, p.price, p.description, p.seller_name,
              p.whatsapp, p.created_at, c.name AS category
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.status = 'active'
         AND ($1 = '' OR p.name ILIKE '%' || $1 || '%' OR p.description ILIKE '%' || $1 || '%')
         AND ($2 = '' OR c.name = $2)
       ORDER BY p.created_at DESC LIMIT 100`,
      [search, category]
    );
    res.json({ products: q.rows });
  } catch (e) { next(e); }
});
router.get("/categories", async (_req, res, next) => {
  try { const q = await getPool().query("SELECT id, name FROM categories ORDER BY name"); res.json({ categories: q.rows }); }
  catch (e) { next(e); }
});
router.post("/", requireUser, async (req, res, next) => {
  try {
    const { name, image_url, price, description, category_id, whatsapp } = req.body;
    if (!name || !Number.isFinite(Number(price)) || Number(price) < 0) return res.status(400).json({ error: "Nom et prix valide obligatoires." });
    if (image_url && (!/^https:\/\/\S+$/i.test(image_url) || image_url.length > 1500)) return res.status(400).json({ error: "L'image doit être une URL HTTPS valide." });
    const q = await getPool().query(
      `INSERT INTO products (user_id, category_id, name, image_url, price, description, seller_name, whatsapp, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'active')
       RETURNING id, name, price, created_at`,
      [req.user.id, category_id || null, String(name).trim().slice(0,120), image_url || null, Number(price), String(description || "").slice(0,3000), req.user.full_name, whatsapp || req.user.whatsapp]
    );
    res.status(201).json({ product: q.rows[0] });
  } catch (e) { next(e); }
});
router.get("/mine", requireUser, async (req, res, next) => {
  try {
    const q = await getPool().query("SELECT id, name, image_url, price, status, created_at FROM products WHERE user_id=$1 ORDER BY created_at DESC", [req.user.id]);
    res.json({ products: q.rows });
  } catch (e) { next(e); }
});
module.exports = router;
