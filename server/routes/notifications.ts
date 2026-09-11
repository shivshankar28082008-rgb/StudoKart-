import { Router, Response } from "express";
import { db } from "../db";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

function timeAgo(dateString: string): string {
  const diffMs = Date.now() - new Date(dateString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// GET /api/notifications
router.get("/", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const userNotifs = db.data.notifications
    .filter((n) => n.user_id === userId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  res.json({
    notifications: userNotifs.map((n) => ({
      id: n.id,
      text: n.text,
      link: n.link || "",
      isRead: !!n.is_read,
      time: timeAgo(n.created_at),
      createdAt: n.created_at,
    })),
    unreadCount: userNotifs.filter((n) => !n.is_read).length,
  });
});

// PATCH /api/notifications/:id/read
router.patch("/:id/read", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const notifId = Number(req.params.id);

  const notif = db.data.notifications.find((n) => n.id === notifId && n.user_id === userId);
  if (!notif) {
    return res.status(404).json({ error: "Notification not found." });
  }

  notif.is_read = 1;
  db.save();

  res.json({ success: true });
});

// PATCH /api/notifications/read-all
router.patch("/read-all", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;

  db.data.notifications.forEach((n) => {
    if (n.user_id === userId) {
      n.is_read = 1;
    }
  });
  db.save();

  res.json({ success: true, message: "All notifications marked as read." });
});

// DELETE /api/notifications/:id
router.delete("/:id", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const notifId = Number(req.params.id);

  const index = db.data.notifications.findIndex((n) => n.id === notifId && n.user_id === userId);
  if (index !== -1) {
    db.data.notifications.splice(index, 1);
    db.save();
  }

  res.json({ success: true });
});

export default router;
