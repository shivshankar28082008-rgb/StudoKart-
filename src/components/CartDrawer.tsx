import React, { useState } from "react";
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart, FREE_DELIVERY_THRESHOLD } from "../context/CartContext";
import { resolveStoreProductImage } from "../lib/storeImages";

interface CartDrawerProps {
  onNavigate: (tab: string, param?: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onNavigate }) => {
  const {
    items,
    totalItems,
    subtotal,
    deliveryCharge,
    discount,
    total,
    couponCode,
    couponMessage,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const [couponDraft, setCouponDraft] = useState("");

  if (!isDrawerOpen) return null;

  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progressPct = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);

  const handleCheckout = () => {
    closeDrawer();
    onNavigate("checkout");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        className="absolute inset-0 bg-[#111816]/40 transition-opacity"
        onClick={closeDrawer}
      />

      <aside className="relative w-full max-w-md bg-white h-full flex flex-col border-l border-[#e4e9e4] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#e4e9e4]">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold tracking-tight text-[#111816]">
              Your Cart
            </h2>
            <span className="text-sm text-[#52605a] tabular-nums">
              · {totalItems} {totalItems === 1 ? "item" : "items"}
            </span>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#52605a] hover:bg-[#f7f9f7] hover:text-[#111816] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free delivery threshold */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#f7f9f7] border-b border-[#e4e9e4]">
            <p className="text-xs text-[#52605a] mb-2">
              {remainingForFree === 0
                ? "Your order qualifies for free delivery across Phagwara & LPU."
                : `Add ₹${remainingForFree.toLocaleString("en-IN")} more for free delivery.`}
            </p>
            <div className="h-1.5 w-full bg-[#e4e9e4] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#15803d] transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
          </div>
        )}

        {/* Item list */}
        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#e4e9e4]">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#98a89a] mb-4" strokeWidth={1.5} />
              <h3 className="text-base font-semibold text-[#111816]">Your cart is empty</h3>
              <p className="text-sm text-[#52605a] mt-1 max-w-xs">
                Browse snacks, electronics, gaming gear, and essentials ready for local delivery.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  onNavigate("shop");
                }}
                className="mt-6 px-5 py-2.5 bg-[#15803d] hover:bg-[#166534] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Explore Products
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.productId} className="py-4 flex gap-4">
                <img
                  src={resolveStoreProductImage(item.imageUrl, item.imageKey)}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-lg object-cover bg-[#f7f9f7] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-[#52605a]">{item.category}</p>
                      <h4 className="text-sm font-semibold text-[#111816] truncate">
                        {item.name}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      aria-label={`Remove ${item.name}`}
                      className="p-1.5 text-[#52605a] hover:text-[#b91c1c] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#e4e9e4] rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-8 h-8 flex items-center justify-center text-[#111816] hover:bg-[#f7f9f7] transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        disabled={item.quantity >= item.stock}
                        className="w-8 h-8 flex items-center justify-center text-[#111816] hover:bg-[#f7f9f7] disabled:opacity-40 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#111816] tabular-nums">
                      ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary & Checkout CTA */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#e4e9e4] bg-white space-y-4">
            {/* Coupon input */}
            <div>
              {couponCode ? (
                <div className="flex items-center justify-between text-xs text-[#15803d] bg-[#ecfdf3] px-3 py-2 rounded-lg">
                  <span>
                    Coupon <strong>{couponCode}</strong> applied
                  </span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="underline hover:text-[#166534] cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    applyCoupon(couponDraft);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={couponDraft}
                    onChange={(e) => setCouponDraft(e.target.value)}
                    placeholder="Coupon code (LPU10 / WELCOME50)"
                    className="flex-1 px-3 py-2 text-xs border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-[#111816] border border-[#e4e9e4] hover:border-[#15803d] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Apply
                  </button>
                </form>
              )}
              {couponMessage && !couponCode && (
                <p className="text-xs text-[#52605a] mt-1.5">{couponMessage}</p>
              )}
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[#52605a]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#111816]">
                  ₹{subtotal.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between text-[#52605a]">
                <span>Delivery</span>
                <span className="tabular-nums text-[#111816]">
                  {deliveryCharge === 0 ? "Free" : `₹${deliveryCharge}`}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#15803d]">
                  <span>Discount ({couponCode})</span>
                  <span className="tabular-nums">−₹{discount.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[#e4e9e4] text-base font-bold text-[#111816]">
                <span>Total</span>
                <span className="tabular-nums">₹{total.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-3 px-5 bg-[#15803d] hover:bg-[#166534] text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
