const router = require("express").Router();
const { getPool } = require("../db");
const { requireUser, requireAdmin } = require("../middleware/auth");
router.use(requireUser, requireAdmin);
router.get("/overview", async (_req, res, next) => {
  try {
    const [users, products, pending] = await Promise.all([
      getPool().query("SELECT COUNT(*)::int AS count FROM users"),
      getPool().query("SELECT COUNT(*)::int AS count FROM products"),
      getPool().query("SELECT COUNT(*)::int AS count FROM products WHERE status='pending'")
    ]);
    res.json({ users: users.rows[0].count, products: products.rows[0].count, pending_products: pending.rows[0].count });
  } catch (e) { next(e); }
});
module.exports = router;
