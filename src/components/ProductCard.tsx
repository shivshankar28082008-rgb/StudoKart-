import React from "react";
import { Product } from "../types";
import { resolveImageUrl, DEFAULT_PRODUCT_FALLBACK } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Heart, MapPin, Star, ShieldCheck, ArrowRight, CheckCircle2 } from "lucide-react";

interface ProductCardProps {
  product: Product;
  onSelect: (productId: number) => void;
  onRequestBuy?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelect,
  onRequestBuy,
}) => {
  const { isFavorite, toggleFavorite, user } = useAuth();
  const favorited = isFavorite(product.id);

  const handleFavoriteClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await toggleFavorite(product.id);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const isMyProduct = user?.id === product.seller.id;

  return (
    <article
      id={`product-card-${product.id}`}
      onClick={() => onSelect(product.id)}
      className="group bg-white rounded-2xl border border-[#e8e3fc] hover:border-[#7752fe]/40 shadow-xs hover:shadow-xl hover:shadow-[#7752fe]/10 transition-all duration-300 flex flex-col overflow-hidden cursor-pointer"
    >
      {/* Image & Badges */}
      <div className="relative h-48 bg-slate-100 overflow-hidden">
        <img
          src={resolveImageUrl(product.image)}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src = DEFAULT_PRODUCT_FALLBACK;
          }}
        />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 flex-wrap">
          {product.status === "sold" ? (
            <span className="px-2.5 py-1 rounded-full text-xs font-black tracking-wider uppercase shadow-sm bg-red-600 text-white flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              SOLD
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-full text-xs font-black tracking-wide uppercase shadow-sm bg-[#7752fe] text-white">
              For Sale
            </span>
          )}
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/90 text-slate-700 backdrop-blur-xs border border-white/40 shadow-xs">
            {product.condition}
          </span>
        </div>

        {/* Favorite Button */}
        <button
          id={`fav-btn-${product.id}`}
          onClick={handleFavoriteClick}
          className={`absolute top-2.5 right-2.5 p-2 rounded-full backdrop-blur-md transition cursor-pointer shadow-sm ${
            favorited
              ? "bg-red-50 text-red-500"
              : "bg-white/80 text-slate-600 hover:bg-white hover:text-red-500"
          }`}
          title={favorited ? "Remove from favorites" : "Save to favorites"}
        >
          <Heart className={`w-4 h-4 ${favorited ? "fill-red-500" : ""}`} />
        </button>

        {/* Status overlay if sold */}
        {product.status === "sold" && (
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center">
            <span className="px-3.5 py-1 bg-red-600 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-lg border border-white/20">
              Item Sold
            </span>
          </div>
        )}
      </div>

      {/* Card Content */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          {/* Category & Location */}
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span className="font-semibold text-[#7752fe] bg-[#7752fe]/8 px-2 py-0.5 rounded-md">
              {product.category}
            </span>
            <span className="flex items-center gap-1 text-slate-500 truncate max-w-[140px]">
              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
              {product.location}
            </span>
          </div>

          {/* Title */}
          <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug line-clamp-2 mb-2 group-hover:text-[#7752fe] transition-colors">
            {product.name}
          </h3>

          {/* Price */}
          <div className="flex items-baseline gap-1 mb-3">
            <span className="text-lg font-black text-slate-900 tracking-tight">
              ₹{product.price.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {/* Footer: Seller info & Actions */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center">
                {product.seller.initials || "S"}
              </div>
              <span className="text-xs font-semibold text-slate-700 truncate max-w-[100px]">
                {product.seller.name}
              </span>
            </div>

            {/* Seller Rating or "No reviews yet" */}
            <div className="flex items-center gap-1 text-xs">
              {product.seller.rating !== null ? (
                <>
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-bold text-slate-800">
                    {product.seller.rating.toFixed(1)}
                  </span>
                  <span className="text-slate-400 text-[10px]">
                    ({product.seller.ratingCount || 1})
                  </span>
                </>
              ) : (
                <span className="text-[11px] text-slate-600 italic bg-slate-100 px-1.5 py-0.5 rounded">
                  No reviews yet
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id={`view-btn-${product.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(product.id);
              }}
              className="flex-1 py-1.5 px-2 bg-slate-50 hover:bg-[#7752fe]/10 text-slate-700 hover:text-[#7752fe] font-bold text-xs rounded-xl border border-slate-200 hover:border-[#7752fe]/30 transition text-center flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>View Details</span>
              <ArrowRight className="w-3 h-3" />
            </button>

            {onRequestBuy && !isMyProduct && product.status === "active" && (
              <button
                id={`request-btn-${product.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRequestBuy(product);
                }}
                className="py-1.5 px-3 bg-[#7752fe] hover:bg-[#633eed] text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
              >
                Request
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
