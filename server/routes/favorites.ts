import { Router, Response } from "express";
import { db } from "../db";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth";
import { formatProduct } from "./products";

const router = Router();

// GET /api/favorites — list current user's favorited products
router.get("/", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const userFavs = db.data.favorites.filter((f) => f.user_id === userId);
  const favoriteProductIds = new Set(userFavs.map((f) => f.product_id));

  const products = db.data.products
    .filter((p) => favoriteProductIds.has(p.id))
    .map(formatProduct);

  res.json({
    favorites: products,
    favoriteIds: Array.from(favoriteProductIds),
  });
});

// POST /api/favorites/:productId — add or toggle favorite
router.post("/:productId", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const productId = Number(req.params.productId);

  const product = db.data.products.find((p) => p.id === productId);
  if (!product) {
    return res.status(404).json({ error: "Product not found." });
  }

  const existingIndex = db.data.favorites.findIndex(
    (f) => f.user_id === userId && f.product_id === productId
  );

  if (existingIndex === -1) {
    db.data.favorites.push({
      user_id: userId,
      product_id: productId,
      created_at: new Date().toISOString(),
    });
    db.save();
    return res.status(201).json({ favorited: true, message: "Added to favorites." });
  }

  res.json({ favorited: true, message: "Already in favorites." });
});

// DELETE /api/favorites/:productId — remove favorite
router.delete("/:productId", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const productId = Number(req.params.productId);

  const index = db.data.favorites.findIndex(
    (f) => f.user_id === userId && f.product_id === productId
  );

  if (index !== -1) {
    db.data.favorites.splice(index, 1);
    db.save();
  }

  res.json({ favorited: false, message: "Removed from favorites." });
});

export default router;
