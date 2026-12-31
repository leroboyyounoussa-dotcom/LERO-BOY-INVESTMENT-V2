
const router = require("express").Router();
const { getPool } = require("../db");
const { requireUser } = require("../middleware/auth");

router.get("/", async (req, res, next) => {
  try {
    const search = String(req.query.q || "").trim().slice(0, 80);
    const category = String(req.query.category || "").trim().slice(0, 80);

    const result = await getPool().query(
      `SELECT p.id, p.name, p.image_url, p.price, p.description,
              p.seller_name, p.whatsapp, p.created_at,
              c.name AS category
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.status = 'active'
         AND (
           $1 = ''
           OR p.name ILIKE '%' || $1 || '%'
           OR p.description ILIKE '%' || $1 || '%'
         )
         AND ($2 = '' OR c.name = $2)
       ORDER BY p.created_at DESC
       LIMIT 100`,
      [search, category]
    );

    return res.json({ products: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.get("/categories", async (_req, res, next) => {
  try {
    const result = await getPool().query(
      "SELECT id, name FROM categories ORDER BY name"
    );

    return res.json({ categories: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.post("/", requireUser, async (req, res, next) => {
  try {
    const {
      name,
      image_url,
      price,
      description,
      category_id
    } = req.body || {};

    const productName = String(name || "").trim();
    const productDescription = String(description || "").trim();

    if (productName.length < 2 || productName.length > 120) {
      return res.status(400).json({
        error: "Le nom doit contenir entre 2 et 120 caractères."
      });
    }

    if (
      price === undefined ||
      price === null ||
      String(price).trim() === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      Number(price) > 1000000000000
    ) {
      return res.status(400).json({
        error: "Prix invalide."
      });
    }

    if (productDescription.length > 3000) {
      return res.status(400).json({
        error: "La description est trop longue."
      });
    }

    let imageUrl = null;

    if (image_url) {
      if (typeof image_url !== "string" || image_url.length > 1500) {
        return res.status(400).json({
          error: "Adresse d'image invalide."
        });
      }

      try {
        const parsedUrl = new URL(image_url);

        if (
          parsedUrl.protocol !== "https:" ||
          !parsedUrl.hostname ||
          parsedUrl.username ||
          parsedUrl.password
        ) {
          throw new Error("URL invalide");
        }

        imageUrl = parsedUrl.toString();
      } catch {
        return res.status(400).json({
          error: "L'image doit avoir une adresse HTTPS valide."
        });
      }
    }

    const result = await getPool().query(
      `INSERT INTO products (
        user_id,
        category_id,
        name,
        image_url,
        price,
        description,
        seller_name,
        whatsapp,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')
      RETURNING id, name, price, status, created_at`,
      [
        req.user.id,
        category_id || null,
        productName,
        imageUrl,
        Number(price),
        productDescription,
        req.user.full_name,
        req.user.whatsapp
      ]
    );

    return res.status(201).json({
      message: "Annonce envoyée pour validation.",
      product: result.rows[0]
    });

  } catch (error) {
    return next(error);
  }
});

router.get("/mine", requireUser, async (req, res, next) => {
  try {
    const result = await getPool().query(
      `SELECT id, name, image_url, price, status, created_at
       FROM products
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    return res.json({ products: result.rows });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
