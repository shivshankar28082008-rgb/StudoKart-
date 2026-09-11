import { Router, Response } from "express";
import { db } from "../db";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth";
import { formatProduct } from "./products";

const router = Router();

// GET /api/chats — list conversations for current user
router.get("/", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;

  const convs = db.data.conversations
    .filter((c) => c.buyer_id === userId || c.seller_id === userId)
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());

  const formatted = convs.map((c) => {
    const isBuyer = c.buyer_id === userId;
    const otherUserId = isBuyer ? c.seller_id : c.buyer_id;
    const otherUser = db.data.users.find((u) => u.id === otherUserId);
    const product = c.product_id ? db.data.products.find((p) => p.id === c.product_id) : null;

    const messages = db.data.messages.filter((m) => m.conversation_id === c.id);
    const lastMsg = messages.length > 0 ? messages[messages.length - 1] : null;

    // Check if there is an active buy request for this product between these users
    const relatedRequest = c.product_id
      ? db.data.purchase_requests.find(
          (r) =>
            r.product_id === c.product_id &&
            ((r.buyer_id === c.buyer_id && r.seller_id === c.seller_id) ||
              (r.buyer_id === c.seller_id && r.seller_id === c.buyer_id))
        )
      : null;

    return {
      id: c.id,
      with: {
        id: otherUser ? otherUser.id : otherUserId,
        name: otherUser ? otherUser.name : "Student",
        initials: otherUser ? otherUser.avatar_initials : "ST",
        campus: otherUser ? otherUser.campus : "Campus",
        rating: otherUser ? otherUser.rating : null,
      },
      product: product ? formatProduct(product) : null,
      purchaseRequest: relatedRequest
        ? {
            id: relatedRequest.id,
            status: relatedRequest.status,
            meetupLocation: relatedRequest.meetup_location,
            meetupTime: relatedRequest.meetup_time,
          }
        : null,
      lastMessage: lastMsg
        ? {
            text: lastMsg.text,
            createdAt: lastMsg.created_at,
            mine: lastMsg.sender_id === userId,
          }
        : null,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    };
  });

  res.json({ conversations: formatted });
});

// POST /api/chats — start or retrieve existing conversation with a user about a product
router.post("/", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const buyerId = req.user!.id;
  const { sellerId, productId } = req.body;

  if (!sellerId) {
    return res.status(400).json({ error: "Seller ID is required." });
  }

  const numSellerId = Number(sellerId);
  if (numSellerId === buyerId) {
    return res.status(400).json({ error: "You cannot start a conversation with yourself." });
  }

  const numProductId = productId ? Number(productId) : null;

  let conv = db.data.conversations.find(
    (c) =>
      ((c.buyer_id === buyerId && c.seller_id === numSellerId) ||
        (c.buyer_id === numSellerId && c.seller_id === buyerId)) &&
      (c.product_id === numProductId || (!c.product_id && !numProductId))
  );

  const now = new Date().toISOString();

  if (!conv) {
    conv = {
      id: db.data.nextIds.conversations++,
      product_id: numProductId,
      buyer_id: buyerId,
      seller_id: numSellerId,
      created_at: now,
      updated_at: now,
    };
    db.data.conversations.unshift(conv);
    db.save();
  }

  res.status(201).json({ conversation: conv });
});

// GET /api/chats/:id/messages
router.get("/:id/messages", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const convId = Number(req.params.id);

  const conv = db.data.conversations.find((c) => c.id === convId);
  if (!conv) {
    return res.status(404).json({ error: "Conversation not found." });
  }

  if (conv.buyer_id !== userId && conv.seller_id !== userId && !req.user!.isAdmin) {
    return res.status(403).json({ error: "You do not have access to this conversation." });
  }

  const messages = db.data.messages
    .filter((m) => m.conversation_id === convId)
    .map((m) => ({
      id: m.id,
      text: m.text,
      senderId: m.sender_id,
      mine: m.sender_id === userId,
      createdAt: m.created_at,
    }));

  res.json({ messages });
});

// POST /api/chats/:id/messages — send a message
router.post("/:id/messages", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const convId = Number(req.params.id);
  const { text } = req.body;

  if (!text || !String(text).trim()) {
    return res.status(400).json({ error: "Message text cannot be empty." });
  }

  const conv = db.data.conversations.find((c) => c.id === convId);
  if (!conv) {
    return res.status(404).json({ error: "Conversation not found." });
  }

  if (conv.buyer_id !== userId && conv.seller_id !== userId && !req.user!.isAdmin) {
    return res.status(403).json({ error: "You do not have access to this conversation." });
  }

  const now = new Date().toISOString();
  const cleanText = String(text).trim();

  const newMsg = {
    id: db.data.nextIds.messages++,
    conversation_id: convId,
    sender_id: userId,
    text: cleanText,
    created_at: now,
  };

  db.data.messages.push(newMsg);
  conv.updated_at = now;

  // Notify recipient
  const recipientId = conv.buyer_id === userId ? conv.seller_id : conv.buyer_id;
  const senderUser = db.data.users.find((u) => u.id === userId);

  db.data.notifications.unshift({
    id: db.data.nextIds.notifications++,
    user_id: recipientId,
    text: `New message from ${senderUser?.name || "Student"}: "${cleanText.slice(0, 50)}${cleanText.length > 50 ? "..." : ""}"`,
    link: `chat?conversation=${conv.id}`,
    is_read: 0,
    created_at: now,
  });

  db.save();

  res.status(201).json({
    message: {
      id: newMsg.id,
      text: newMsg.text,
      senderId: newMsg.sender_id,
      mine: true,
      createdAt: newMsg.created_at,
    },
  });
});

export default router;
