import React, { useState } from "react";
import { Product } from "../types";
import { apiRequest, resolveImageUrl, DEFAULT_PRODUCT_FALLBACK } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { X, Send, MapPin, Clock, MessageSquare, AlertCircle, CheckCircle2 } from "lucide-react";

interface BuyRequestModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const BuyRequestModal: React.FC<BuyRequestModalProps> = ({
  product,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { user } = useAuth();
  const [offeredPrice, setOfferedPrice] = useState(product.price.toString());
  const [meetupLocation, setMeetupLocation] = useState(product.location || "Central Library Entrance");
  const [meetupTime, setMeetupTime] = useState("Today around 5:00 PM");
  const [message, setMessage] = useState(
    `Hi ${product.seller.name}, I am interested in your "${product.name}". Can we meet up on campus?`
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError("Please log in to send a buy request.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await apiRequest("/requests", {
        method: "POST",
        body: {
          productId: product.id,
          offeredPrice: Number(offeredPrice),
          message,
          meetupLocation,
          meetupTime,
        },
      });

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1200);
    } catch (err: any) {
      setError(err.message || "Failed to send purchase request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 relative my-8">
        <button
          id="close-buy-modal-btn"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-4">
          <span className="text-xs font-black uppercase tracking-wider text-[#7752fe] bg-[#7752fe]/10 px-2.5 py-1 rounded-full">
            Campus Deal Request
          </span>
          <h2 className="text-xl font-black text-slate-900 mt-2">
            Send Buy Request to {product.seller.name}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Coordinate with seller directly. Complete payment via Cash/UPI upon in-person meetup.
          </p>
        </div>

        {/* Product mini banner */}
        <div className="flex items-center gap-3 p-3 bg-[#faf8ff] rounded-2xl border border-[#ece7ff] mb-4">
          <img
            src={resolveImageUrl(product.image)}
            alt={product.name}
            onError={(e) => {
              (e.target as HTMLImageElement).src = DEFAULT_PRODUCT_FALLBACK;
            }}
            className="w-14 h-14 rounded-xl object-cover"
          />
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-bold text-slate-800 truncate">{product.name}</h4>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-sm font-black text-[#7752fe]">
                ₹{product.price}
              </span>
              <span className="text-xs text-slate-500">• {product.condition}</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl border border-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Request Sent! The seller has been notified. Redirecting to My Purchases...</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Your Offer Price (₹)
            </label>
            <input
              id="request-offer-price"
              type="number"
              min="1"
              required
              value={offeredPrice}
              onChange={(e) => setOfferedPrice(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-[#7752fe] focus:ring-2 focus:ring-[#7752fe]/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#7752fe]" /> Proposed Meetup Spot
              </label>
              <input
                id="request-meetup-location"
                type="text"
                required
                placeholder="e.g. Central Library, Canteen, A Block"
                value={meetupLocation}
                onChange={(e) => setMeetupLocation(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7752fe]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#7752fe]" /> Proposed Time
              </label>
              <input
                id="request-meetup-time"
                type="text"
                required
                placeholder="e.g. Today 5:30 PM"
                value={meetupTime}
                onChange={(e) => setMeetupTime(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7752fe]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5 text-[#7752fe]" /> Message to Seller
            </label>
            <textarea
              id="request-message"
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7752fe] resize-none"
              placeholder="Add any questions about condition, notes, or specific meetup details..."
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="submit-buy-request-btn"
              type="submit"
              disabled={submitting || success}
              className="px-5 py-2.5 bg-[#7752fe] hover:bg-[#633eed] disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md shadow-[#7752fe]/20 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? "Sending..." : "Send Buy Request"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
