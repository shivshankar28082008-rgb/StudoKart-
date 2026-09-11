import { Router, Response } from "express";
import { db, ReportRow } from "../db";
import { requireAuth, requireAdmin, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

const VALID_REASONS = [
  "Scam",
  "Fake listing",
  "Wrong information",
  "Inappropriate content",
  "Duplicate listing",
  "Other",
];

// POST /api/reports — Report a product or user
router.post("/", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const reporterId = req.user!.id;
  const { targetType, targetId, reason, details } = req.body;

  if (!targetType || !["product", "user"].includes(targetType)) {
    return res.status(400).json({ error: "Target type must be either 'product' or 'user'." });
  }

  if (!targetId) {
    return res.status(400).json({ error: "Target ID is required." });
  }

  if (!reason || !VALID_REASONS.includes(reason)) {
    return res.status(400).json({
      error: `Please select a valid reason: ${VALID_REASONS.join(", ")}`,
    });
  }

  // Validate existence of target
  if (targetType === "product") {
    const product = db.data.products.find((p) => p.id === Number(targetId));
    if (!product) {
      return res.status(404).json({ error: "Reported product not found." });
    }
  } else {
    const user = db.data.users.find((u) => u.id === Number(targetId));
    if (!user) {
      return res.status(404).json({ error: "Reported user not found." });
    }
    if (user.id === reporterId) {
      return res.status(400).json({ error: "You cannot report yourself." });
    }
  }

  const now = new Date().toISOString();
  const newReport: ReportRow = {
    id: db.data.nextIds.reports++,
    reporter_id: reporterId,
    target_type: targetType,
    target_id: Number(targetId),
    reason: String(reason),
    details: details ? String(details).trim() : "",
    status: "pending",
    created_at: now,
  };

  db.data.reports.unshift(newReport);
  db.save();

  res.status(201).json({
    report: newReport,
    message: "Thank you for helping keep StudoKart safe. Our campus moderators will investigate.",
  });
});

// GET /api/reports — Admin list of all reports
router.get("/", requireAdmin, (req: AuthenticatedRequest, res: Response) => {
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

// PATCH /api/reports/:id/resolve — Admin resolves or dismisses report
router.patch("/:id/resolve", requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const reportId = Number(req.params.id);
  const { action, resolutionNotes } = req.body; // action: 'resolved' | 'dismissed' | 'block_user' | 'remove_listing'

  const report = db.data.reports.find((r) => r.id === reportId);
  if (!report) {
    return res.status(404).json({ error: "Report not found." });
  }

  if (action === "block_user") {
    let userIdToBlock = report.target_type === "user" ? report.target_id : null;
    if (report.target_type === "product") {
      const prod = db.data.products.find((p) => p.id === report.target_id);
      if (prod) userIdToBlock = prod.seller_id;
    }
    if (userIdToBlock) {
      const u = db.data.users.find((user) => user.id === userIdToBlock);
      if (u && !u.is_admin) {
        u.is_blocked = 1;
      }
    }
    report.status = "resolved";
    report.resolution_notes = resolutionNotes || "User blocked by moderator.";
  } else if (action === "remove_listing") {
    if (report.target_type === "product") {
      const prod = db.data.products.find((p) => p.id === report.target_id);
      if (prod) prod.status = "removed";
    }
    report.status = "resolved";
    report.resolution_notes = resolutionNotes || "Listing removed by moderator.";
  } else if (action === "dismissed") {
    report.status = "dismissed";
    report.resolution_notes = resolutionNotes || "Report reviewed and dismissed.";
  } else {
    report.status = "resolved";
    report.resolution_notes = resolutionNotes || "Report resolved.";
  }

  db.save();

  res.json({
    report,
    message: "Report status updated successfully.",
  });
});

export default router;
