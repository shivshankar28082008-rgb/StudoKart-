import React, { useState } from "react";
import { PurchaseRequest } from "../types";
import { apiRequest } from "../services/api";
import { X, Star, AlertCircle, CheckCircle2 } from "lucide-react";

interface ReviewModalProps {
  request: PurchaseRequest;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  request,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!review.trim()) {
      setError("Please write a short review.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await apiRequest("/reviews", {
        method: "POST",
        body: {
          requestId: request.id,
          productId: request.productId,
          sellerId: request.sellerId,
          rating,
          review: review.trim(),
        },
      });

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1000);
    } catch (err: any) {
      setError(err.message || "Failed to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-4 text-center">
          <span className="text-xs font-black uppercase tracking-wider text-[#7752fe] bg-[#7752fe]/10 px-2.5 py-1 rounded-full">
            Verified Deal Review
          </span>
          <h2 className="text-xl font-black text-slate-900 mt-2">
            Rate {request.seller?.name || "Seller"}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            For "{request.product?.name || "Item"}"
          </p>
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
            <span>Review submitted successfully! Rating updated.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Star selector */}
          <div className="flex flex-col items-center justify-center py-2">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 text-slate-300 hover:scale-125 transition-transform cursor-pointer"
                >
                  <Star
                    className={`w-8 h-8 ${
                      (hoverRating || rating) >= star
                        ? "text-amber-400 fill-amber-400"
                        : "text-slate-300"
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="text-xs font-bold text-slate-700 mt-2">
              {rating === 5 && "Excellent (5.0 ★)"}
              {rating === 4 && "Very Good (4.0 ★)"}
              {rating === 3 && "Average (3.0 ★)"}
              {rating === 2 && "Below Average (2.0 ★)"}
              {rating === 1 && "Poor Experience (1.0 ★)"}
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Your Review & Feedback
            </label>
            <textarea
              id="review-text-input"
              rows={3}
              required
              placeholder="Was the product in good condition? Was the seller responsive and on time?"
              value={review}
              onChange={(e) => setReview(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7752fe] resize-none"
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
              id="submit-review-btn"
              type="submit"
              disabled={submitting || success}
              className="px-5 py-2.5 bg-[#7752fe] hover:bg-[#633eed] disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md shadow-[#7752fe]/20 transition cursor-pointer"
            >
              {submitting ? "Submitting..." : "Post Review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
