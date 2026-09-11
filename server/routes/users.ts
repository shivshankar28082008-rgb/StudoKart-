import { Router, Response } from "express";
import { db } from "../db";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth";
import { toPublicUser } from "./auth";
import { formatProduct } from "./products";

const router = Router();

// GET /api/users/:id or /api/users/:id/public — Public seller profile
router.get(["/:id", "/:id/public"], (req, res) => {
  const userId = Number(req.params.id);
  const user = db.data.users.find((u) => u.id === userId);

  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }

  const activeProducts = db.data.products
    .filter((p) => p.seller_id === user.id && p.status === "active")
    .map(formatProduct);

  const reviews = db.data.reviews
    .filter((r) => r.seller_id === user.id)
    .map((r) => {
      const buyer = db.data.users.find((u) => u.id === r.buyer_id);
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
      };
    });

  res.json({
    user: {
      ...toPublicUser(user),
      activeListings: activeProducts,
      reviews,
    },
  });
});

// PATCH /api/users/me — Update current user profile
router.patch("/me", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const user = db.data.users.find((u) => u.id === userId);

  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }

  const { name, campus, hostel, phone, bio } = req.body;

  if (name !== undefined && String(name).trim()) user.name = String(name).trim();
  if (campus !== undefined && String(campus).trim()) user.campus = String(campus).trim();
  if (hostel !== undefined && String(hostel).trim()) user.hostel = String(hostel).trim();
  if (phone !== undefined) user.phone = String(phone).trim();
  if (bio !== undefined) user.bio = String(bio).trim();

  db.save();

  res.json({
    user: toPublicUser(user),
    message: "Profile updated successfully.",
  });
});

export default router;
