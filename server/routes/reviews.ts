import { Router, Response } from "express";
import { db, ReviewRow } from "../db";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

// GET /api/reviews/seller/:sellerId or /api/reviews/user/:userId — get reviews for a specific seller
router.get(["/seller/:sellerId", "/user/:sellerId"], (req, res) => {
  const sellerId = Number(req.params.sellerId);
  const reviews = db.data.reviews
    .filter((r) => r.seller_id === sellerId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((r) => {
      const buyer = db.data.users.find((u) => u.id === r.buyer_id);
      const product = db.data.products.find((p) => p.id === r.product_id);
      return {
        id: r.id,
        rating: r.rating,
        review: r.review,
        createdAt: r.created_at,
        buyer: buyer
          ? {
              id: buyer.id,
              name: buyer.name,
              avatarInitials: buyer.avatar_initials,
              initials: buyer.avatar_initials,
              campus: buyer.campus,
            }
          : null,
        product: product ? { id: product.id, name: product.name } : null,
      };
    });

  const average =
    reviews.length > 0
      ? Math.round((reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length) * 10) / 10
      : null;

  res.json({
    reviews,
    averageRating: average,
    totalReviews: reviews.length,
  });
});

// POST /api/reviews — Buyer rates and reviews seller after completed transaction
router.post("/", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const buyerId = req.user!.id;
  const { requestId, productId, sellerId, rating, review } = req.body;

  const numRating = Number(rating);
  if (!numRating || numRating < 1 || numRating > 5) {
    return res.status(400).json({ error: "Rating must be an integer between 1 and 5 stars." });
  }

  if (!review || String(review).trim().length < 3) {
    return res.status(400).json({ error: "Please provide a review comment (minimum 3 characters)." });
  }

  let targetProductId = Number(productId);
  let targetSellerId = Number(sellerId);

  if (!requestId) {
    return res.status(400).json({ error: "A completed transaction (requestId) is required to submit a verified student review." });
  }

  const purchaseReq = db.data.purchase_requests.find((r) => r.id === Number(requestId));
  if (!purchaseReq) {
    return res.status(404).json({ error: "Associated purchase request not found." });
  }

  if (purchaseReq.buyer_id !== buyerId && !req.user!.isAdmin) {
    return res.status(403).json({ error: "Only the buyer who completed this purchase can submit a review." });
  }

  if (purchaseReq.status !== "completed") {
    return res.status(400).json({ error: "Buyer cannot review before the deal is completed." });
  }

  // Check if already reviewed to prevent duplicate reviews for the same transaction
  const existing = db.data.reviews.find((r) => r.request_id === purchaseReq.id);
  if (existing) {
    return res.status(400).json({ error: "A review has already been submitted for this completed transaction." });
  }

  targetProductId = purchaseReq.product_id;
  targetSellerId = purchaseReq.seller_id;

  if (targetSellerId === buyerId) {
    return res.status(400).json({ error: "You cannot review yourself." });
  }

  const now = new Date().toISOString();
  const newReview: ReviewRow = {
    id: db.data.nextIds.reviews++,
    request_id: requestId ? Number(requestId) : undefined,
    product_id: targetProductId,
    buyer_id: buyerId,
    seller_id: targetSellerId,
    rating: numRating,
    review: String(review).trim(),
    created_at: now,
  };

  db.data.reviews.unshift(newReview);

  // Recalculate real seller rating
  db.recalculateSellerRating(targetSellerId);

  // Notify seller
  const buyerUser = db.data.users.find((u) => u.id === buyerId);
  db.data.notifications.unshift({
    id: db.data.nextIds.notifications++,
    user_id: targetSellerId,
    text: `${buyerUser?.name || "A buyer"} left you a ${numRating} ★ review: "${review.slice(0, 40)}..."`,
    link: "profile",
    is_read: 0,
    created_at: now,
  });

  db.save();

  res.status(201).json({
    review: newReview,
    message: "Thank you! Your seller rating and review has been submitted.",
  });
});

export default router;
