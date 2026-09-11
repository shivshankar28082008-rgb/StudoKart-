import { Router, Response } from "express";
import { db, PurchaseRequestRow } from "../db";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth";
import { formatProduct } from "./products";

const router = Router();

function formatRequest(reqRow: PurchaseRequestRow) {
  const product = db.data.products.find((p) => p.id === reqRow.product_id);
  const buyer = db.data.users.find((u) => u.id === reqRow.buyer_id);
  const seller = db.data.users.find((u) => u.id === reqRow.seller_id);

  // Check if buyer has already reviewed this transaction
  const existingReview = db.data.reviews.find((r) => r.request_id === reqRow.id);

  return {
    id: reqRow.id,
    productId: reqRow.product_id,
    buyerId: reqRow.buyer_id,
    sellerId: reqRow.seller_id,
    status: reqRow.status,
    offeredPrice: reqRow.offered_price,
    message: reqRow.message || "",
    meetupLocation: reqRow.meetup_location || "",
    meetupTime: reqRow.meetup_time || "",
    createdAt: reqRow.created_at,
    updatedAt: reqRow.updated_at,
    product: product ? formatProduct(product) : null,
    buyer: buyer
      ? {
          id: buyer.id,
          name: buyer.name,
          campus: buyer.campus,
          hostel: buyer.hostel,
          rating: buyer.rating,
          avatarInitials: buyer.avatar_initials,
        }
      : null,
    seller: seller
      ? {
          id: seller.id,
          name: seller.name,
          campus: seller.campus,
          hostel: seller.hostel,
          rating: seller.rating,
          avatarInitials: seller.avatar_initials,
        }
      : null,
    hasReview: !!existingReview,
    review: existingReview
      ? {
          rating: existingReview.rating,
          review: existingReview.review,
          createdAt: existingReview.created_at,
        }
      : null,
  };
}

// GET /api/requests/purchases — requests made by the current user (Buyer)
router.get("/purchases", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const purchases = db.data.purchase_requests
    .filter((r) => r.buyer_id === userId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  res.json({
    purchases: purchases.map(formatRequest),
  });
});

// GET /api/requests/incoming or /api/requests/seller — requests received by current user for their products (Seller)
router.get(["/incoming", "/seller"], requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const incoming = db.data.purchase_requests
    .filter((r) => r.seller_id === userId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  res.json({
    requests: incoming.map(formatRequest),
  });
});

// POST /api/requests — create a new Buy Request (Buyer)
router.post("/", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const buyerId = req.user!.id;
  const { productId, offeredPrice, message, meetupLocation, meetupTime } = req.body;

  if (!productId) {
    return res.status(400).json({ error: "Product ID is required." });
  }

  const product = db.data.products.find((p) => p.id === Number(productId));
  if (!product) {
    return res.status(404).json({ error: "Product not found or has been removed." });
  }

  // Prevent buyer buying own product
  if (product.seller_id === buyerId) {
    return res.status(400).json({ error: "You cannot send a purchase request for your own product." });
  }

  // Prevent buying already sold product
  if (product.status === "sold" || product.status === "removed") {
    return res.status(400).json({ error: "This item has already been sold." });
  }

  // Prevent duplicate active requests from the same buyer
  const activeRequest = db.data.purchase_requests.find(
    (r) =>
      r.product_id === product.id &&
      r.buyer_id === buyerId &&
      (r.status === "pending" || r.status === "accepted")
  );

  if (activeRequest) {
    return res.status(400).json({
      error: `You already have an active ${activeRequest.status} request for this item. Check My Purchases.`,
    });
  }

  const now = new Date().toISOString();
  const newRequest: PurchaseRequestRow = {
    id: db.data.nextIds.purchase_requests++,
    product_id: product.id,
    buyer_id: buyerId,
    seller_id: product.seller_id,
    status: "pending",
    offered_price: Number(offeredPrice) || product.price,
    message: String(message || "").trim(),
    meetup_location: String(meetupLocation || "").trim(),
    meetup_time: String(meetupTime || "").trim(),
    created_at: now,
    updated_at: now,
  };

  db.data.purchase_requests.unshift(newRequest);

  // Notify seller
  const buyerUser = db.data.users.find((u) => u.id === buyerId);
  db.data.notifications.unshift({
    id: db.data.nextIds.notifications++,
    user_id: product.seller_id,
    text: `${buyerUser ? buyerUser.name : "A student"} sent a Buy Request for "${product.name}".`,
    link: "requests",
    is_read: 0,
    created_at: now,
  });

  // Ensure conversation exists between buyer and seller
  let conv = db.data.conversations.find(
    (c) => c.buyer_id === buyerId && c.seller_id === product.seller_id && c.product_id === product.id
  );
  if (!conv) {
    conv = {
      id: db.data.nextIds.conversations++,
      product_id: product.id,
      buyer_id: buyerId,
      seller_id: product.seller_id,
      created_at: now,
      updated_at: now,
    };
    db.data.conversations.unshift(conv);

    if (message) {
      db.data.messages.push({
        id: db.data.nextIds.messages++,
        conversation_id: conv.id,
        sender_id: buyerId,
        text: `[Buy Request Sent] ${message} (Proposed Meetup: ${meetupLocation || "On Campus"}, Time: ${meetupTime || "Flexible"})`,
        created_at: now,
      });
    }
  }

  db.save();

  res.status(201).json({
    request: formatRequest(newRequest),
    message: "Buy Request sent successfully to the seller!",
  });
});

// PATCH /api/requests/:id/accept — Seller accepts request and confirms meetup details
router.patch("/:id/accept", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const sellerId = req.user!.id;
  const requestId = Number(req.params.id);
  const { meetupLocation, meetupTime, sellerNote } = req.body;

  const request = db.data.purchase_requests.find((r) => r.id === requestId);
  if (!request) {
    return res.status(404).json({ error: "Purchase request not found." });
  }

  if (request.seller_id !== sellerId && !req.user!.isAdmin) {
    return res.status(403).json({ error: "Only the seller can accept this request." });
  }

  if (request.status === "completed") {
    return res.status(400).json({ error: "This deal is already completed." });
  }

  request.status = "accepted";
  if (meetupLocation) request.meetup_location = String(meetupLocation).trim();
  if (meetupTime) request.meetup_time = String(meetupTime).trim();
  request.updated_at = new Date().toISOString();

  // Notify buyer
  const product = db.data.products.find((p) => p.id === request.product_id);
  const sellerUser = db.data.users.find((u) => u.id === sellerId);
  const now = new Date().toISOString();

  db.data.notifications.unshift({
    id: db.data.nextIds.notifications++,
    user_id: request.buyer_id,
    text: `Great news! ${sellerUser?.name || "Seller"} ACCEPTED your request for "${product?.name || "item"}". Meetup: ${request.meetup_location || "On Campus"} (${request.meetup_time || "Scheduled"}).`,
    link: "purchases",
    is_read: 0,
    created_at: now,
  });

  // Post confirmation note to chat
  let conv = db.data.conversations.find(
    (c) => c.buyer_id === request.buyer_id && c.seller_id === sellerId && c.product_id === request.product_id
  );
  if (conv) {
    db.data.messages.push({
      id: db.data.nextIds.messages++,
      conversation_id: conv.id,
      sender_id: sellerId,
      text: `[Request Accepted] Meetup set at: ${request.meetup_location || "Campus Common Area"} | Time: ${request.meetup_time || "To be discussed"}. ${sellerNote ? `Note: ${sellerNote}` : ""}`,
      created_at: now,
    });
  }

  db.save();

  res.json({
    request: formatRequest(request),
    message: "Request accepted. You can now coordinate meetup details with the buyer.",
  });
});

// PATCH /api/requests/:id/reject — Seller rejects request
router.patch("/:id/reject", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const sellerId = req.user!.id;
  const requestId = Number(req.params.id);

  const request = db.data.purchase_requests.find((r) => r.id === requestId);
  if (!request) {
    return res.status(404).json({ error: "Purchase request not found." });
  }

  if (request.seller_id !== sellerId && !req.user!.isAdmin) {
    return res.status(403).json({ error: "Only the seller can reject this request." });
  }

  request.status = "rejected";
  request.updated_at = new Date().toISOString();

  const product = db.data.products.find((p) => p.id === request.product_id);
  const now = new Date().toISOString();

  db.data.notifications.unshift({
    id: db.data.nextIds.notifications++,
    user_id: request.buyer_id,
    text: `Your request for "${product?.name || "item"}" was declined by the seller.`,
    link: "purchases",
    is_read: 0,
    created_at: now,
  });

  db.save();

  res.json({
    request: formatRequest(request),
    message: "Request rejected.",
  });
});

// PATCH /api/requests/:id/complete — Mark deal as completed (Cash/UPI outside website)
router.patch("/:id/complete", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const requestId = Number(req.params.id);

  const request = db.data.purchase_requests.find((r) => r.id === requestId);
  if (!request) {
    return res.status(404).json({ error: "Purchase request not found." });
  }

  if (request.seller_id !== userId && request.buyer_id !== userId && !req.user!.isAdmin) {
    return res.status(403).json({ error: "Only the buyer or seller can mark this transaction as completed." });
  }

  if (request.status === "completed") {
    return res.status(400).json({ error: "This deal has already been marked as completed." });
  }

  const product = db.data.products.find((p) => p.id === request.product_id);
  if (!product) {
    return res.status(404).json({ error: "Associated product not found." });
  }

  if (product.status === "sold") {
    const completedReq = db.data.purchase_requests.find(
      (r) => r.product_id === product.id && r.status === "completed" && r.id !== request.id
    );
    if (completedReq) {
      return res.status(400).json({ error: "This item has already been sold." });
    }
  }

  const now = new Date().toISOString();

  request.status = "completed";
  request.updated_at = now;

  // Mark product as sold
  product.status = "sold";
  product.updated_at = now;

  // Automatically cancel any other pending or accepted requests for this item
  const otherRequests = db.data.purchase_requests.filter(
    (r) => r.product_id === product.id && r.id !== request.id && (r.status === "pending" || r.status === "accepted")
  );
  for (const other of otherRequests) {
    other.status = "cancelled";
    other.updated_at = now;
    db.data.notifications.unshift({
      id: db.data.nextIds.notifications++,
      user_id: other.buyer_id,
      text: `Listing "${product.name}" was sold to another student. Your request has been closed.`,
      link: "purchases",
      is_read: 0,
      created_at: now,
    });
  }

  // Notify the other party
  const targetUserId = userId === request.seller_id ? request.buyer_id : request.seller_id;
  db.data.notifications.unshift({
    id: db.data.nextIds.notifications++,
    user_id: targetUserId,
    text: `Transaction completed for "${product?.name || "item"}"! Please leave a review for your campus peer.`,
    link: "purchases",
    is_read: 0,
    created_at: now,
  });

  db.save();

  res.json({
    request: formatRequest(request),
    message: "Transaction marked as completed! Deal finished via Cash/UPI.",
  });
});

// PATCH /api/requests/:id/cancel — Buyer cancels request
router.patch("/:id/cancel", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const buyerId = req.user!.id;
  const requestId = Number(req.params.id);

  const request = db.data.purchase_requests.find((r) => r.id === requestId);
  if (!request) {
    return res.status(404).json({ error: "Purchase request not found." });
  }

  if (request.buyer_id !== buyerId && !req.user!.isAdmin) {
    return res.status(403).json({ error: "Only the buyer can cancel this request." });
  }

  request.status = "cancelled";
  request.updated_at = new Date().toISOString();
  db.save();

  res.json({
    request: formatRequest(request),
    message: "Request cancelled.",
  });
});

export default router;
