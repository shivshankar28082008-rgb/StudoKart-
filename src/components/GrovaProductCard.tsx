import React, { useState } from "react";
import { Plus, Minus, ShoppingBag } from "lucide-react";
import { StoreProduct } from "../types";
import { useCart } from "../context/CartContext";
import { resolveStoreProductImage } from "../lib/storeImages";

interface GrovaProductCardProps {
  product: StoreProduct;
  onSelect: (product: StoreProduct) => void;
  onBuyNow: (product: StoreProduct, quantity: number) => void;
}

export const GrovaProductCard: React.FC<GrovaProductCardProps> = ({
  product,
  onSelect,
  onBuyNow,
}) => {
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [imgFailed, setImgFailed] = useState(false);

  const imgSrc = resolveStoreProductImage(product.imageUrl, product.imageKey);
  const outOfStock = product.stock <= 0;

  return (
    <article className="group flex flex-col bg-white border border-[#e4e9e4] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Image Container */}
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#f7f9f7] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#15803d]"
      >
        {imgFailed ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#f3f6f3] text-[#52605a] p-4">
            <ShoppingBag className="w-8 h-8 mb-2 opacity-60" strokeWidth={1.5} />
            <span className="text-xs font-medium text-center">{product.name}</span>
          </div>
        ) : (
          <img
            src={imgSrc}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        )}
      </button>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5">
        {/* Clean unboxed metadata */}
        <div className="flex items-center gap-2 text-xs text-[#52605a] mb-1.5">
          <span className="truncate">{product.category}</span>
          <span aria-hidden="true">·</span>
          <span className={outOfStock ? "text-[#b91c1c] font-medium" : "text-[#15803d] font-medium"}>
            {outOfStock ? "Out of stock" : product.stock <= 10 ? `${product.stock} left` : "In stock"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#15803d] rounded"
        >
          <h3 className="text-base font-semibold text-[#111816] leading-snug line-clamp-1 group-hover:text-[#15803d] transition-colors">
            {product.name}
          </h3>
        </button>

        <p className="text-sm text-[#52605a] mt-1.5 line-clamp-2 leading-relaxed">
          {product.description}
        </p>

        {/* Price + Quantity */}
        <div className="mt-auto pt-4 flex items-center justify-between gap-2">
          <span className="text-lg font-bold text-[#111816] tabular-nums">
            ₹{product.price.toLocaleString("en-IN")}
          </span>

          {!outOfStock && (
            <div className="inline-flex items-center border border-[#e4e9e4] rounded-lg bg-[#f7f9f7]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label={`Decrease quantity for ${product.name}`}
                className="w-8 h-8 flex items-center justify-center text-[#111816] hover:bg-white rounded-l-lg transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-7 text-center text-xs font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                aria-label={`Increase quantity for ${product.name}`}
                className="w-8 h-8 flex items-center justify-center text-[#111816] hover:bg-white rounded-r-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => {
              addToCart(product, quantity, false);
              setQuantity(1);
            }}
            className="py-2.5 px-3 text-xs font-semibold text-[#111816] border border-[#e4e9e4] hover:border-[#15803d] hover:text-[#15803d] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Add to Cart
          </button>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onBuyNow(product, quantity)}
            className="py-2.5 px-3 text-xs font-semibold text-white bg-[#15803d] hover:bg-[#166534] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Buy Now
          </button>
        </div>
      </div>
    </article>
  );
};
