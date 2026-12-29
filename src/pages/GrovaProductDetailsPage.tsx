import React, { useEffect, useState } from "react";
import { ArrowLeft, Plus, Minus, Truck, ShieldCheck, Check } from "lucide-react";
import { StoreProduct } from "../types";
import { apiRequest } from "../services/api";
import { useCart } from "../context/CartContext";
import { resolveStoreProductImage } from "../lib/storeImages";
import { GrovaProductCard } from "../components/GrovaProductCard";

interface GrovaProductDetailsPageProps {
  productRef: string | number;
  onBack: () => void;
  onSelectProduct: (product: StoreProduct) => void;
  onBuyNow: (product: StoreProduct, quantity: number) => void;
}

export const GrovaProductDetailsPage: React.FC<GrovaProductDetailsPageProps> = ({
  productRef,
  onBack,
  onSelectProduct,
  onBuyNow,
}) => {
  const { addToCart } = useCart();
  const [product, setProduct] = useState<StoreProduct | null>(null);
  const [related, setRelated] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setQuantity(1);
    apiRequest<{ product: StoreProduct; related: StoreProduct[] }>(
      `/store/products/${productRef}`
    )
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setRelated(res.related || []);
        document.title = `${res.product.name} | GrovaMart`;
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err.message || "Product not found.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      document.title = "GrovaMart | Your Everyday Needs, Delivered Smarter.";
    };
  }, [productRef]);

  if (loading) {
    return (
      <div className="py-12 grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="aspect-[4/3] rounded-2xl bg-[#f7f9f7] animate-pulse" />
        <div className="space-y-4">
          <div className="h-6 w-32 bg-[#f7f9f7] rounded animate-pulse" />
          <div className="h-10 w-3/4 bg-[#f7f9f7] rounded animate-pulse" />
          <div className="h-24 w-full bg-[#f7f9f7] rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-[#111816]">Product unavailable</h2>
        <p className="text-sm text-[#52605a]">{error || "We could not locate this item."}</p>
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-2.5 bg-[#15803d] text-white text-sm font-semibold rounded-lg cursor-pointer"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;

  return (
    <div className="py-8 space-y-16">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#52605a] hover:text-[#111816] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to products</span>
      </button>

      {/* Main Contiguous PDP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Image Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#f7f9f7] border border-[#e4e9e4]">
            <img
              src={resolveStoreProductImage(product.imageUrl, product.imageKey)}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div className="space-y-2 border-b border-[#e4e9e4] pb-6">
            <div className="flex items-center gap-2 text-xs text-[#52605a]">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{product.sku}</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-[#111816]">
              {product.name}
            </h1>
            <div className="flex items-baseline gap-3 pt-2">
              <span className="text-3xl font-extrabold text-[#111816] tabular-nums">
                ₹{product.price.toLocaleString("en-IN")}
              </span>
              <span
                className={`text-sm font-medium ${
                  outOfStock ? "text-[#b91c1c]" : "text-[#15803d]"
                }`}
              >
                {outOfStock
                  ? "Currently out of stock"
                  : `In stock (${product.stock} available)`}
              </span>
            </div>
          </div>

          <p className="text-sm text-[#52605a] leading-relaxed">{product.description}</p>

          {product.highlights && product.highlights.length > 0 && (
            <ul className="space-y-2">
              {product.highlights.map((h) => (
                <li key={h} className="flex items-center gap-2.5 text-sm text-[#111816]">
                  <Check className="w-4 h-4 text-[#15803d] shrink-0" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Quantity & CTAs */}
          <div className="space-y-3 pt-2">
            {!outOfStock && (
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-[#111816]">Quantity</span>
                <div className="inline-flex items-center border border-[#e4e9e4] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-10 flex items-center justify-center hover:bg-[#f7f9f7] cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    className="w-10 h-10 flex items-center justify-center hover:bg-[#f7f9f7] cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => addToCart(product, quantity, true)}
                className="py-3 px-5 border border-[#15803d] text-[#15803d] hover:bg-[#ecfdf3] disabled:opacity-40 text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Add to Cart
              </button>
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onBuyNow(product, quantity)}
                className="py-3 px-5 bg-[#15803d] hover:bg-[#166534] disabled:opacity-40 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Buy Now
              </button>
            </div>
          </div>

          {/* Delivery & Trust Info */}
          <div className="pt-5 border-t border-[#e4e9e4] space-y-3 text-sm text-[#52605a]">
            <p className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
              <span>
                Free delivery across LPU campus &amp; Phagwara on orders of ₹499 or more
                (₹40 flat fee below ₹499).
              </span>
            </p>
            <p className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
              <span>Cash on Delivery and UPI verification supported.</span>
            </p>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-6 pt-6 border-t border-[#e4e9e4]">
          <h2 className="text-2xl font-bold tracking-tight text-[#111816]">
            More in {product.category}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.slice(0, 3).map((item) => (
              <GrovaProductCard
                key={item.id}
                product={item}
                onSelect={onSelectProduct}
                onBuyNow={onBuyNow}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
