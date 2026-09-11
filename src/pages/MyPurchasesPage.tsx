import React, { useEffect, useState } from "react";
import { PurchaseRequest } from "../types";
import { apiRequest, resolveImageUrl, DEFAULT_PRODUCT_FALLBACK } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { ReviewModal } from "../components/ReviewModal";
import {
  Package,
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Star,
  ShoppingBag,
  ArrowRight,
  AlertCircle,
} from "lucide-react";

interface MyPurchasesPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
  onSelectProduct: (id: number) => void;
}

export const MyPurchasesPage: React.FC<MyPurchasesPageProps> = ({
  setCurrentTab,
  onSelectProduct,
}) => {
  const { user } = useAuth();
  const [purchases, setPurchases] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");
  const [reviewRequest, setReviewRequest] = useState<PurchaseRequest | null>(null);

  useEffect(() => {
    loadPurchases();
  }, []);

  const loadPurchases = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ purchases: PurchaseRequest[] }>("/requests/purchases");
      setPurchases(data.purchases || []);
    } catch (err) {
      console.error("Failed to load purchases:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRequest = async (id: number) => {
    if (!confirm("Are you sure you want to cancel this buy request?")) return;
    try {
      await apiRequest(`/requests/${id}/cancel`, { method: "PATCH" });
      loadPurchases();
    } catch (err: any) {
      alert(err.message || "Failed to cancel request.");
    }
  };

  const handleMarkCompleted = async (id: number) => {
    if (!confirm("Mark this deal as completed (cash/UPI exchanged)?")) return;
    try {
      await apiRequest(`/requests/${id}/complete`, { method: "PATCH" });
      loadPurchases();
    } catch (err: any) {
      alert(err.message || "Failed to complete transaction.");
    }
  };

  const handleOpenChat = async (sellerId: number, productId: number) => {
    try {
      const data = await apiRequest<{ conversation: { id: number } }>("/chats", {
        method: "POST",
        body: { sellerId, productId },
      });
      setCurrentTab("chat", String(data.conversation.id));
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-4 shadow-sm">
        <Package className="w-12 h-12 text-[#7752fe] mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">My Purchases &amp; Requests</h2>
        <p className="text-xs text-slate-500">Please log in to track your buy requests and purchases.</p>
        <button
          onClick={() => setCurrentTab("login")}
          className="px-4 py-2 bg-[#7752fe] text-white text-xs font-bold rounded-xl"
        >
          Login
        </button>
      </div>
    );
  }

  const filtered = purchases.filter((r) => {
    if (activeFilter === "all") return true;
    return r.status === activeFilter;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <span className="px-2.5 py-1 bg-amber-50 text-amber-700 font-black text-[11px] rounded-full border border-amber-200 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Pending Seller Approval
          </span>
        );
      case "accepted":
        return (
          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-black text-[11px] rounded-full border border-emerald-200 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Request Accepted • Meetup Ready
          </span>
        );
      case "completed":
        return (
          <span className="px-2.5 py-1 bg-purple-50 text-[#7752fe] font-black text-[11px] rounded-full border border-[#e8e3fc] flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Transaction Completed
          </span>
        );
      case "rejected":
        return (
          <span className="px-2.5 py-1 bg-red-50 text-red-700 font-black text-[11px] rounded-full border border-red-200 flex items-center gap-1">
            <XCircle className="w-3 h-3" /> Request Declined
          </span>
        );
      case "cancelled":
        return (
          <span className="px-2.5 py-1 bg-slate-100 text-slate-600 font-bold text-[11px] rounded-full">
            Cancelled
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 py-6 max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <span className="text-xs font-black uppercase tracking-wider text-[#7752fe] bg-[#7752fe]/10 px-3 py-1 rounded-full">
          Buyer Dashboard
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
          My Purchases &amp; Buy Requests
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Track incoming seller responses, campus meetup schedules, and rate completed deals.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 text-xs">
        {["all", "pending", "accepted", "completed", "rejected"].map((tab) => (
          <button
            key={tab}
            id={`filter-purchases-${tab}`}
            onClick={() => setActiveFilter(tab)}
            className={`px-3.5 py-2 rounded-xl font-bold capitalize transition cursor-pointer shrink-0 ${
              activeFilter === tab
                ? "bg-[#7752fe] text-white shadow-sm"
                : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
            }`}
          >
            {tab === "all" ? "All Requests" : tab} (
            {purchases.filter((r) => (tab === "all" ? true : r.status === tab)).length}
            )
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">Loading purchases...</div>
      ) : filtered.length > 0 ? (
        <div className="space-y-4">
          {filtered.map((req) => (
            <div
              key={req.id}
              id={`purchase-card-${req.id}`}
              className="bg-white rounded-3xl border border-[#e8e3fc] p-5 sm:p-6 shadow-xs hover:border-[#7752fe]/30 transition space-y-4"
            >
              {/* Top status line */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-slate-400">Request #{req.id}</span>
                  {getStatusBadge(req.status)}
                </div>
                <span className="text-xs text-slate-500">
                  {new Date(req.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>

              {/* Middle Product info */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                {/* Product thumb & details (7 cols) */}
                <div className="md:col-span-7 flex items-start gap-3.5">
                  <img
                    src={resolveImageUrl(req.product?.image)}
                    alt={req.product?.name || "Product"}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = DEFAULT_PRODUCT_FALLBACK;
                    }}
                    className="w-16 h-16 rounded-2xl object-cover border border-slate-100 shrink-0 cursor-pointer"
                    onClick={() => req.product && onSelectProduct(req.product.id)}
                  />
                  <div className="flex-1 min-w-0">
                    <h3
                      onClick={() => req.product && onSelectProduct(req.product.id)}
                      className="text-sm sm:text-base font-black text-slate-900 hover:text-[#7752fe] transition truncate cursor-pointer"
                    >
                      {req.product?.name || "Item Listing"}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <span>Offered: <strong className="text-slate-900 font-bold">₹{req.offeredPrice}</strong></span>
                      <span>•</span>
                      <span>Seller: <strong className="text-slate-700">{req.seller?.name}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Meetup Schedule info (5 cols) */}
                <div className="md:col-span-5 p-3 rounded-2xl bg-[#faf8ff] border border-[#ece7ff] text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    <MapPin className="w-3.5 h-3.5 text-[#7752fe]" />
                    <span>Meetup Spot: {req.meetupLocation || "On Campus (To be agreed)"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <Clock className="w-3.5 h-3.5 text-[#7752fe]" />
                    <span>Time: {req.meetupTime || "Flexible"}</span>
                  </div>
                  {req.message && (
                    <p className="text-[11px] text-slate-500 italic truncate pt-1 border-t border-slate-200/60">
                      "{req.message}"
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenChat(req.sellerId, req.productId)}
                    className="px-3.5 py-2 bg-slate-50 hover:bg-[#7752fe]/10 text-slate-700 hover:text-[#7752fe] font-bold rounded-xl border border-slate-200 transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#7752fe]" />
                    <span>Chat with Seller</span>
                  </button>
                  <button
                    onClick={() => req.product && onSelectProduct(req.product.id)}
                    className="px-3 py-2 text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
                  >
                    View Listing
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {req.status === "pending" && (
                    <button
                      onClick={() => handleCancelRequest(req.id)}
                      className="px-3 py-2 text-slate-500 hover:text-red-600 font-bold hover:bg-red-50 rounded-xl transition cursor-pointer"
                    >
                      Cancel Request
                    </button>
                  )}

                  {req.status === "accepted" && (
                    <button
                      id={`complete-deal-btn-${req.id}`}
                      onClick={() => handleMarkCompleted(req.id)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Deal Completed (Cash/UPI)</span>
                    </button>
                  )}

                  {req.status === "completed" && !req.hasReview && (
                    <button
                      id={`rate-seller-btn-${req.id}`}
                      onClick={() => setReviewRequest(req)}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-black rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5 fill-white" />
                      <span>Rate &amp; Review Seller</span>
                    </button>
                  )}

                  {req.hasReview && (
                    <span className="px-3 py-1.5 bg-amber-50 text-amber-700 font-bold rounded-xl border border-amber-200 flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>Reviewed ({req.review?.rating} ★)</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-16 text-center bg-white rounded-3xl border border-slate-200 p-8 space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center text-2xl">
            📦
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">No requests in this tab</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Find items you need around campus and send quick buy requests directly to sellers.
            </p>
          </div>
          <button
            onClick={() => setCurrentTab("browse")}
            className="px-5 py-2.5 bg-[#7752fe] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
          >
            Browse Marketplace
          </button>
        </div>
      )}

      {/* Review Modal */}
      {reviewRequest && (
        <ReviewModal
          request={reviewRequest}
          isOpen={!!reviewRequest}
          onClose={() => setReviewRequest(null)}
          onSuccess={() => {
            loadPurchases();
          }}
        />
      )}
    </div>
  );
};
