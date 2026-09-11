import React, { useEffect, useState } from "react";
import { Product, Review } from "../types";
import { apiRequest, resolveImageUrl, DEFAULT_PRODUCT_FALLBACK } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { BuyRequestModal } from "../components/BuyRequestModal";
import { ReportModal } from "../components/ReportModal";
import {
  Heart,
  MessageSquare,
  MapPin,
  Calendar,
  ShieldCheck,
  Star,
  Flag,
  Share2,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Trash2,
} from "lucide-react";

interface ProductDetailsPageProps {
  productId: number;
  onBack: () => void;
  setCurrentTab: (tab: string, param?: string) => void;
}

export const ProductDetailsPage: React.FC<ProductDetailsPageProps> = ({
  productId,
  onBack,
  setCurrentTab,
}) => {
  const { user, isFavorite, toggleFavorite } = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [sellerReviews, setSellerReviews] = useState<any[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);
  const [reportModalData, setReportModalData] = useState<{
    targetType: "product" | "user";
    targetId: number;
    targetName: string;
  } | null>(null);

  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    loadProductDetails();
  }, [productId]);

  const loadProductDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ product: Product; sellerReviews: any[] }>(
        `/products/${productId}`
      );
      setProduct(data.product);
      setSellerReviews(data.sellerReviews || []);
    } catch (err: any) {
      setError(err.message || "Failed to load product details.");
    } finally {
      setLoading(false);
    }
  };

  const handleStartChat = async () => {
    if (!user) {
      alert("Please log in to chat with the seller.");
      setCurrentTab("login");
      return;
    }
    if (!product) return;

    try {
      const data = await apiRequest<{ conversation: { id: number } }>("/chats", {
        method: "POST",
        body: {
          sellerId: product.seller.id,
          productId: product.id,
        },
      });
      setCurrentTab("chat", String(data.conversation.id));
    } catch (err: any) {
      alert(err.message || "Failed to open chat.");
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleToggleStatus = async (newStatus: "active" | "sold") => {
    if (!product) return;
    try {
      await apiRequest(`/products/${product.id}/status`, {
        method: "PATCH",
        body: { status: newStatus },
      });
      loadProductDetails();
    } catch (err: any) {
      alert(err.message || "Failed to update listing status.");
    }
  };

  const handleDeleteProduct = async () => {
    if (!product) return;
    if (!confirm("Are you sure you want to permanently delete this listing?")) return;
    try {
      await apiRequest(`/products/${product.id}`, {
        method: "DELETE",
      });
      alert("Listing deleted successfully.");
      onBack();
    } catch (err: any) {
      alert(err.message || "Failed to delete listing.");
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-slate-400 text-sm">
        Loading product information...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="py-16 text-center bg-white rounded-3xl border border-slate-200 p-8 space-y-4 max-w-lg mx-auto my-12">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">Product Not Found</h2>
        <p className="text-xs text-slate-500">{error || "This listing is no longer available."}</p>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-[#7752fe] text-white text-xs font-bold rounded-xl"
        >
          Back to Browse
        </button>
      </div>
    );
  }

  const isFavorited = isFavorite(product.id);
  const isMyProduct = user?.id === product.seller.id;
  const images = product.images && product.images.length ? product.images : [product.image];

  return (
    <div className="space-y-8 py-6">
      {/* Top back link & quick actions */}
      <div className="flex items-center justify-between">
        <button
          id="back-to-browse-btn"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#7752fe] transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketplace</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShare}
            className="p-2 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{copiedLink ? "Link Copied!" : "Share"}</span>
          </button>
          <button
            onClick={() =>
              setReportModalData({
                targetType: "product",
                targetId: product.id,
                targetName: product.name,
              })
            }
            className="p-2 bg-white hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-xl border border-slate-200 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
            title="Report suspicious listing"
          >
            <Flag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Report</span>
          </button>
        </div>
      </div>

      {/* Main Product Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Image Gallery (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Main big image view */}
          <div className="relative rounded-3xl bg-slate-900 border border-slate-200 overflow-hidden aspect-4/3 shadow-md">
            <img
              src={resolveImageUrl(images[selectedImageIndex] || product.image)}
              alt={product.name}
              onError={(e) => {
                (e.target as HTMLImageElement).src = DEFAULT_PRODUCT_FALLBACK;
              }}
              className="w-full h-full object-contain bg-slate-950"
            />

            {/* Badges */}
            <div className="absolute top-4 left-4 flex items-center gap-2">
              {product.status === "sold" ? (
                <span id="sold-badge-pill" className="px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase shadow-md bg-red-600 text-white flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  SOLD
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-xs font-black tracking-wide uppercase shadow-md bg-[#7752fe] text-white">
                  Available for Sale
                </span>
              )}
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/95 text-slate-800 backdrop-blur-md shadow-xs">
                {product.condition}
              </span>
            </div>

            {/* Status overlay */}
            {product.status === "sold" && (
              <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="text-center space-y-2">
                  <span className="px-6 py-2.5 bg-red-600 text-white font-black text-base uppercase tracking-wider rounded-2xl shadow-2xl border border-white/20 inline-flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5" />
                    SOLD OUT
                  </span>
                  <p className="text-xs text-slate-300 font-medium max-w-xs">
                    This item was purchased by a verified campus peer and is no longer available.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Thumbnails row if multiple images */}
          {images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-2">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`w-20 h-20 rounded-2xl overflow-hidden border-2 transition shrink-0 cursor-pointer ${
                    selectedImageIndex === idx
                      ? "border-[#7752fe] ring-2 ring-[#7752fe]/20"
                      : "border-slate-200 opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={resolveImageUrl(img)}
                    alt={`Thumbnail ${idx + 1}`}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = DEFAULT_PRODUCT_FALLBACK;
                    }}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Campus Handoff Safety Tips */}
          <div className="bg-[#faf8ff] rounded-2xl p-4 border border-[#e8e3fc] flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-600 leading-relaxed">
              <strong className="text-slate-800 block mb-0.5">Campus In-Person Meetup</strong>
              Always meet in public campus zones like the Central Library, Canteen, or Block Security Gate. Test the item condition before completing payment via Cash or UPI.
            </div>
          </div>
        </div>

        {/* Right: Product Info & Actions (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl border border-[#e8e3fc] p-6 shadow-xs space-y-6">
            <div>
              {/* Category */}
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span className="font-bold text-[#7752fe] bg-[#7752fe]/10 px-2.5 py-1 rounded-md uppercase tracking-wider">
                  {product.category}
                </span>
                <span className="flex items-center gap-1 text-slate-500">
                  <Calendar className="w-3.5 h-3.5" /> Posted {product.posted}
                </span>
              </div>

              {/* Title */}
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                {product.name}
              </h1>

              {/* Price */}
              <div className="flex items-baseline gap-2 mt-3">
                <span className="text-3xl font-black text-slate-900 tracking-tight">
                  ₹{product.price.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            {/* Quick Metadata Pill Grid */}
            <div className="grid grid-cols-2 gap-3 py-4 border-y border-slate-100 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50">
                <span className="text-slate-500 block text-[11px]">Condition</span>
                <strong className="text-slate-800 font-bold">{product.condition}</strong>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50">
                <span className="text-slate-500 block text-[11px]">Hostel / PG</span>
                <strong className="text-slate-800 font-bold flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 text-[#7752fe] shrink-0" />
                  {product.location}
                </strong>
              </div>
            </div>

            {/* Description */}
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                Description
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50/70 p-3.5 rounded-2xl border border-slate-100">
                {product.description}
              </p>
            </div>

            {/* Seller Profile Summary Card */}
            <div className="p-4 rounded-2xl bg-linear-to-br from-[#faf8ff] to-white border border-[#ece7ff] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-linear-to-br from-[#7752fe] to-[#926dff] text-white font-black text-sm flex items-center justify-center shadow-md">
                    {product.seller.initials || "S"}
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-slate-900">
                      {product.seller.name}
                    </h4>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Verified Student Seller
                    </span>
                  </div>
                </div>

                {/* Rating */}
                <div className="text-right">
                  {product.seller.rating !== null ? (
                    <div className="flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-xl border border-amber-200">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-black text-xs text-slate-900">
                        {product.seller.rating.toFixed(1)}
                      </span>
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-1 rounded-lg italic">
                      No reviews yet
                    </span>
                  )}
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    {product.seller.hostel || "Campus"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200/60">
                <button
                  onClick={() => setCurrentTab("profile", String(product.seller.id))}
                  className="text-xs font-bold text-[#7752fe] hover:underline cursor-pointer"
                >
                  View Seller Profile &amp; Listings →
                </button>
                <button
                  onClick={() =>
                    setReportModalData({
                      targetType: "user",
                      targetId: product.seller.id,
                      targetName: product.seller.name,
                    })
                  }
                  className="text-[11px] text-slate-400 hover:text-red-500 cursor-pointer"
                >
                  Report Seller
                </button>
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="space-y-2 pt-2">
              {product.status === "sold" ? (
                <div className="space-y-3">
                  <div
                    id="sold-status-notice"
                    className="w-full py-3.5 px-4 bg-red-50 text-red-700 font-bold text-xs rounded-2xl border border-red-200 text-center flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0" />
                    <span>This item has been sold and is no longer available.</span>
                  </div>

                  {!isMyProduct && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        id="chat-seller-btn"
                        onClick={handleStartChat}
                        className="py-2.5 px-3 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs rounded-xl border border-slate-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-[#7752fe]" />
                        <span>Chat with Seller</span>
                      </button>

                      <button
                        id="details-favorite-btn"
                        onClick={() => toggleFavorite(product.id)}
                        className={`py-2.5 px-3 font-bold text-xs rounded-xl border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                          isFavorited
                            ? "bg-red-50 text-red-600 border-red-200"
                            : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFavorited ? "fill-red-500" : ""}`} />
                        <span>{isFavorited ? "Saved" : "Save Favorite"}</span>
                      </button>
                    </div>
                  )}

                  {isMyProduct && (
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-3">
                      <span className="text-xs font-bold text-slate-700 block">
                        ✨ You are the seller of this listing (Marked as Sold)
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          id="relist-product-btn"
                          onClick={() => handleToggleStatus("active")}
                          className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer transition"
                        >
                          Mark as Available
                        </button>
                        <button
                          id="delete-product-btn"
                          onClick={handleDeleteProduct}
                          className="py-2 px-3 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-xl border border-red-200 flex items-center justify-center gap-1 cursor-pointer transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-2 pt-1 border-t border-slate-200">
                        <button
                          onClick={() => setCurrentTab("requests")}
                          className="flex-1 py-2 bg-[#7752fe] hover:bg-[#633eed] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer transition"
                        >
                          View Transactions
                        </button>
                        <button
                          onClick={() => setCurrentTab("profile")}
                          className="flex-1 py-2 bg-white text-slate-700 text-xs font-bold rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition"
                        >
                          My Storefront
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : !isMyProduct ? (
                <>
                  <button
                    id="request-to-buy-btn"
                    onClick={() => {
                      if (!user) {
                        alert("Please log in to send a buy request.");
                        setCurrentTab("login");
                        return;
                      }
                      setIsBuyModalOpen(true);
                    }}
                    className="w-full py-3.5 px-4 bg-[#7752fe] hover:bg-[#633eed] text-white font-black text-sm rounded-2xl shadow-lg shadow-[#7752fe]/25 flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <span>Request to Buy</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      id="chat-seller-btn"
                      onClick={handleStartChat}
                      className="py-2.5 px-3 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs rounded-xl border border-slate-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#7752fe]" />
                      <span>Chat with Seller</span>
                    </button>

                    <button
                      id="details-favorite-btn"
                      onClick={() => toggleFavorite(product.id)}
                      className={`py-2.5 px-3 font-bold text-xs rounded-xl border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        isFavorited
                          ? "bg-red-50 text-red-600 border-red-200"
                          : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFavorited ? "fill-red-500" : ""}`} />
                      <span>{isFavorited ? "Saved" : "Save Favorite"}</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-3">
                  <span className="text-xs font-bold text-slate-700 block">
                    ✨ You are the seller of this listing (Active)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      id="mark-sold-btn"
                      onClick={() => handleToggleStatus("sold")}
                      className="py-2 px-3 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer transition"
                    >
                      Mark as Sold
                    </button>
                    <button
                      id="delete-product-btn"
                      onClick={handleDeleteProduct}
                      className="py-2 px-3 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-xl border border-red-200 flex items-center justify-center gap-1 cursor-pointer transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2 pt-1 border-t border-slate-200">
                    <button
                      onClick={() => setCurrentTab("requests")}
                      className="flex-1 py-2 bg-[#7752fe] hover:bg-[#633eed] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer transition"
                    >
                      View Buy Requests
                    </button>
                    <button
                      onClick={() => setCurrentTab("profile")}
                      className="flex-1 py-2 bg-white text-slate-700 text-xs font-bold rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition"
                    >
                      My Storefront
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Seller Verified Reviews List */}
          {sellerReviews.length > 0 && (
            <div className="bg-white rounded-3xl border border-[#e8e3fc] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span>Buyer Reviews ({sellerReviews.length})</span>
                </h3>
                <span className="text-xs font-black text-slate-900 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  {product.seller.rating?.toFixed(1)} ★ Average
                </span>
              </div>

              <div className="space-y-3">
                {sellerReviews.slice(0, 3).map((r: any) => (
                  <div key={r.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <strong className="text-slate-800">{r.buyerName}</strong>
                      <div className="flex items-center text-amber-400">
                        {Array.from({ length: r.rating }).map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-amber-400" />
                        ))}
                      </div>
                    </div>
                    <p className="text-slate-600 italic">"{r.review}"</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Buy Request Modal */}
      {isBuyModalOpen && (
        <BuyRequestModal
          product={product}
          isOpen={isBuyModalOpen}
          onClose={() => setIsBuyModalOpen(false)}
          onSuccess={() => {
            setCurrentTab("purchases");
          }}
        />
      )}

      {/* Report Modal */}
      {reportModalData && (
        <ReportModal
          targetType={reportModalData.targetType}
          targetId={reportModalData.targetId}
          targetName={reportModalData.targetName}
          isOpen={!!reportModalData}
          onClose={() => setReportModalData(null)}
        />
      )}
    </div>
  );
};
