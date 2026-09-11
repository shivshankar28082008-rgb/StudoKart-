import { Router, Response } from "express";
import { db } from "../db";
import { requireAdmin, AuthenticatedRequest } from "../middleware/auth";
import { formatProduct } from "./products";
import { toPublicUser } from "./auth";

const router = Router();

// GET /api/admin/stats — Basic platform metrics
router.get("/stats", requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const totalUsers = db.data.users.length;
  const totalListings = db.data.products.length;
  const activeListings = db.data.products.filter((p) => p.status === "active").length;
  const completedDeals = db.data.purchase_requests.filter((r) => r.status === "completed").length;
  const pendingReports = db.data.reports.filter((r) => r.status === "pending").length;

  res.json({
    stats: {
      totalUsers,
      totalListings,
      activeListings,
      completedDeals,
      pendingReports,
      totalRequests: db.data.purchase_requests.length,
      totalReviews: db.data.reviews.length,
    },
  });
});

// GET /api/admin/users — List all registered users
router.get("/users", requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const users = db.data.users.map((u) => {
    const listingCount = db.data.products.filter((p) => p.seller_id === u.id).length;
    const reportCount = db.data.reports.filter((r) => r.target_type === "user" && r.target_id === u.id).length;
    return {
      ...toPublicUser(u),
      listingCount,
      reportCount,
    };
  });

  res.json({ users });
});

// PATCH /api/admin/users/:id/block or /api/admin/users/:id/toggle-block
router.patch(["/users/:id/block", "/users/:id/toggle-block"], requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const userId = Number(req.params.id);
  const user = db.data.users.find((u) => u.id === userId);

  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }

  if (user.is_admin) {
    return res.status(400).json({ error: "Cannot block an administrator account." });
  }

  user.is_blocked = user.is_blocked ? 0 : 1;
  db.save();

  res.json({
    user: toPublicUser(user),
    message: user.is_blocked ? "User account has been blocked." : "User account has been unblocked.",
  });
});

// GET /api/admin/listings — List all listings with moderation tools
router.get("/listings", requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const listings = db.data.products.map((p) => {
    const reportCount = db.data.reports.filter((r) => r.target_type === "product" && r.target_id === p.id).length;
    return {
      ...formatProduct(p),
      reportCount,
    };
  });

  res.json({ listings });
});

// DELETE /api/admin/listings/:id — Delete listing as admin
router.delete("/listings/:id", requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const prodId = Number(req.params.id);
  const index = db.data.products.findIndex((p) => p.id === prodId);

  if (index === -1) {
    return res.status(404).json({ error: "Listing not found." });
  }

  db.data.products.splice(index, 1);
  db.save();

  res.json({ message: "Listing deleted successfully." });
});

// PATCH /api/admin/listings/:id/status — Change listing status or remove
router.patch("/listings/:id/status", requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const prodId = Number(req.params.id);
  const { status } = req.body; // 'active' | 'sold' | 'removed'

  const product = db.data.products.find((p) => p.id === prodId);
  if (!product) {
    return res.status(404).json({ error: "Listing not found." });
  }

  if (status && ["active", "sold", "removed"].includes(status)) {
    product.status = status;
    product.updated_at = new Date().toISOString();
    db.save();
  }

  res.json({
    product: formatProduct(product),
    message: `Listing status changed to ${product.status}.`,
  });
});

// GET /api/admin/reports — List all reports
router.get("/reports", requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const reports = db.data.reports.map((r) => {
    const reporter = db.data.users.find((u) => u.id === r.reporter_id);
    let targetDetails: any = null;

    if (r.target_type === "product") {
      const prod = db.data.products.find((p) => p.id === r.target_id);
      if (prod) {
        targetDetails = {
          name: prod.name,
          price: prod.price,
          status: prod.status,
          sellerId: prod.seller_id,
        };
      }
    } else {
      const u = db.data.users.find((user) => user.id === r.target_id);
      if (u) {
        targetDetails = {
          name: u.name,
          email: u.email,
          campus: u.campus,
          isBlocked: !!u.is_blocked,
        };
      }
    }

    return {
      id: r.id,
      reporterId: r.reporter_id,
      reporterName: reporter ? reporter.name : "Anonymous Student",
      targetType: r.target_type,
      targetId: r.target_id,
      targetDetails,
      reason: r.reason,
      details: r.details,
      status: r.status,
      resolutionNotes: r.resolution_notes,
      createdAt: r.created_at,
    };
  });

  res.json({ reports });
});

// PATCH /api/admin/reports/:id/status or /api/admin/reports/:id/resolve
router.patch(["/reports/:id/status", "/reports/:id/resolve"], requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const reportId = Number(req.params.id);
  const { status, action, resolutionNotes } = req.body;

  const report = db.data.reports.find((r) => r.id === reportId);
  if (!report) {
    return res.status(404).json({ error: "Report not found." });
  }

  const targetStatus = status || action || "resolved";
  if (["pending", "resolved", "dismissed"].includes(targetStatus)) {
    report.status = targetStatus as any;
  } else {
    report.status = "resolved";
  }

  if (resolutionNotes) {
    report.resolution_notes = String(resolutionNotes);
  }

  db.save();

  res.json({
    report,
    message: "Report updated successfully.",
  });
});

export default router;
