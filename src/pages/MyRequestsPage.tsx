import React, { useEffect, useState } from "react";
import { PurchaseRequest } from "../types";
import { apiRequest, resolveImageUrl, DEFAULT_PRODUCT_FALLBACK } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { MeetupDetailsModal } from "../components/MeetupDetailsModal";
import {
  Inbox,
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Star,
  Check,
  X,
  UserCheck,
} from "lucide-react";

interface MyRequestsPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
  onSelectProduct: (id: number) => void;
}

export const MyRequestsPage: React.FC<MyRequestsPageProps> = ({
  setCurrentTab,
  onSelectProduct,
}) => {
  const { user } = useAuth();
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedRequestForAccept, setSelectedRequestForAccept] = useState<PurchaseRequest | null>(
    null
  );

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ requests: PurchaseRequest[] }>("/requests/seller");
      setRequests(data.requests || []);
    } catch (err) {
      console.error("Failed to load incoming requests:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async (id: number) => {
    if (!confirm("Are you sure you want to decline this buy request?")) return;
    try {
      await apiRequest(`/requests/${id}/reject`, { method: "PATCH" });
      loadRequests();
    } catch (err: any) {
      alert(err.message || "Failed to decline request.");
    }
  };

  const handleMarkCompleted = async (id: number) => {
    if (!confirm("Confirm that payment was received via UPI/Cash and item was handed over?"))
      return;
    try {
      await apiRequest(`/requests/${id}/complete`, { method: "PATCH" });
      loadRequests();
    } catch (err: any) {
      alert(err.message || "Failed to complete transaction.");
    }
  };

  const handleOpenChat = async (buyerId: number, productId: number) => {
    try {
      const data = await apiRequest<{ conversation: { id: number } }>("/chats", {
        method: "POST",
        body: { sellerId: user!.id, productId },
      });
      setCurrentTab("chat", String(data.conversation.id));
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-4 shadow-sm">
        <Inbox className="w-12 h-12 text-[#7752fe] mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">Incoming Buy Requests</h2>
        <p className="text-xs text-slate-500">Please log in to manage offers from interested buyers.</p>
        <button
          onClick={() => setCurrentTab("login")}
          className="px-4 py-2 bg-[#7752fe] text-white text-xs font-bold rounded-xl"
        >
          Login
        </button>
      </div>
    );
  }

  const filtered = requests.filter((r) => {
    if (activeFilter === "all") return true;
    return r.status === activeFilter;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <span className="px-2.5 py-1 bg-amber-50 text-amber-700 font-black text-[11px] rounded-full border border-amber-200 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Needs Your Response
          </span>
        );
      case "accepted":
        return (
          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-black text-[11px] rounded-full border border-emerald-200 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Accepted • Meetup Pending
          </span>
        );
      case "completed":
        return (
          <span className="px-2.5 py-1 bg-purple-50 text-[#7752fe] font-black text-[11px] rounded-full border border-[#e8e3fc] flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Deal Completed
          </span>
        );
      case "rejected":
        return (
          <span className="px-2.5 py-1 bg-red-50 text-red-700 font-black text-[11px] rounded-full border border-red-200 flex items-center gap-1">
            <XCircle className="w-3 h-3" /> Declined by You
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
        <span className="text-xs font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
          Seller Dashboard
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
          Incoming Buy Requests
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Review purchase requests from campus students, coordinate safe handoffs, and finalize sales.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 text-xs">
        {["all", "pending", "accepted", "completed", "rejected"].map((tab) => (
          <button
            key={tab}
            id={`filter-requests-${tab}`}
            onClick={() => setActiveFilter(tab)}
            className={`px-3.5 py-2 rounded-xl font-bold capitalize transition cursor-pointer shrink-0 ${
              activeFilter === tab
                ? "bg-[#7752fe] text-white shadow-sm"
                : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
            }`}
          >
            {tab === "all" ? "All Incoming" : tab} (
            {requests.filter((r) => (tab === "all" ? true : r.status === tab)).length}
            )
          </button>
        ))}
      </div>

      {/* Requests List */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">Loading incoming requests...</div>
      ) : filtered.length > 0 ? (
        <div className="space-y-4">
          {filtered.map((req) => (
            <div
              key={req.id}
              id={`incoming-req-${req.id}`}
              className="bg-white rounded-3xl border border-[#e8e3fc] p-5 sm:p-6 shadow-xs hover:border-[#7752fe]/30 transition space-y-4"
            >
              {/* Top status */}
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

              {/* Product & Buyer Info */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                {/* Product Summary (5 cols) */}
                <div className="md:col-span-5 flex items-start gap-3.5">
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
                    <span className="text-[11px] font-bold text-[#7752fe] uppercase">
                      Listing Item
                    </span>
                    <h3
                      onClick={() => req.product && onSelectProduct(req.product.id)}
                      className="text-sm font-black text-slate-900 hover:text-[#7752fe] transition truncate cursor-pointer"
                    >
                      {req.product?.name || "Product Listing"}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <span>Listing Price: <strong>₹{req.product?.price}</strong></span>
                      <span>•</span>
                      <span>Offer: <strong className="text-emerald-700 font-black">₹{req.offeredPrice}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Buyer Card & Message (7 cols) */}
                <div className="md:col-span-7 p-3.5 rounded-2xl bg-[#faf8ff] border border-[#ece7ff] text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-[#7752fe] text-white font-bold text-[10px] flex items-center justify-center">
                        {req.buyer?.initials || "B"}
                      </div>
                      <strong className="text-slate-800">{req.buyer?.name}</strong>
                      <span className="text-slate-400">• {req.buyer?.hostel || "Campus Student"}</span>
                    </div>

                    {req.buyer?.rating !== null && (
                      <span className="flex items-center gap-1 text-slate-700 font-bold text-[11px]">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {req.buyer?.rating?.toFixed(1)}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-200/50">
                    <div className="flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-[#7752fe] shrink-0" />
                      <span>Meetup: <strong>{req.meetupLocation}</strong></span>
                    </div>
                    <div className="flex items-center gap-1 truncate">
                      <Clock className="w-3 h-3 text-[#7752fe] shrink-0" />
                      <span>Time: <strong>{req.meetupTime}</strong></span>
                    </div>
                  </div>

                  {req.message && (
                    <p className="text-[11px] text-slate-600 italic bg-white/80 p-2 rounded-xl border border-slate-100">
                      "{req.message}"
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
                <button
                  onClick={() => handleOpenChat(req.buyerId, req.productId)}
                  className="px-3.5 py-2 bg-slate-50 hover:bg-[#7752fe]/10 text-slate-700 hover:text-[#7752fe] font-bold rounded-xl border border-slate-200 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#7752fe]" />
                  <span>Chat with Buyer</span>
                </button>

                <div className="flex items-center gap-2">
                  {req.status === "pending" && (
                    <>
                      <button
                        onClick={() => handleReject(req.id)}
                        className="px-3.5 py-2 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-xl border border-red-200 transition flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </button>
                      <button
                        id={`accept-req-btn-${req.id}`}
                        onClick={() => setSelectedRequestForAccept(req)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept Offer &amp; Confirm Meetup</span>
                      </button>
                    </>
                  )}

                  {req.status === "accepted" && (
                    <button
                      id={`seller-complete-btn-${req.id}`}
                      onClick={() => handleMarkCompleted(req.id)}
                      className="px-4 py-2 bg-[#7752fe] hover:bg-[#633eed] text-white font-bold rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Confirm Handoff &amp; Payment Received</span>
                    </button>
                  )}

                  {req.status === "completed" && (
                    <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 font-bold rounded-xl border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Sale Finalized</span>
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
            📥
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">No incoming requests</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              When other students send buy requests on your listed items, they will show up here.
            </p>
          </div>
          <button
            onClick={() => setCurrentTab("sell")}
            className="px-5 py-2.5 bg-[#7752fe] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
          >
            Post a New Listing
          </button>
        </div>
      )}

      {/* Meetup Acceptance Modal */}
      {selectedRequestForAccept && (
        <MeetupDetailsModal
          request={selectedRequestForAccept}
          isOpen={!!selectedRequestForAccept}
          onClose={() => setSelectedRequestForAccept(null)}
          onSuccess={() => {
            loadRequests();
          }}
        />
      )}
    </div>
  );
};
