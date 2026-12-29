import React, { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, AlertCircle, Banknote, Smartphone } from "lucide-react";
import { StoreAddress, StoreOrder } from "../types";
import { apiRequest } from "../services/api";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { resolveStoreProductImage } from "../lib/storeImages";

interface CheckoutPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ setCurrentTab }) => {
  const { user } = useAuth();
  const {
    items,
    subtotal,
    deliveryCharge,
    discount,
    total,
    couponCode,
    couponMessage,
    applyCoupon,
    removeCoupon,
    clearCart,
  } = useCart();

  const [customerName, setCustomerName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Phagwara");
  const [pincode, setPincode] = useState("144411");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "UPI">("COD");
  const [couponDraft, setCouponDraft] = useState("");
  const [saveAddress, setSaveAddress] = useState(false);

  const [savedAddresses, setSavedAddresses] = useState<StoreAddress[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<StoreOrder | null>(null);

  useEffect(() => {
    if (!user) return;
    setCustomerName((prev) => prev || user.name);
    setPhone((prev) => prev || user.phone || "");
    apiRequest<{ addresses: StoreAddress[] }>("/store/addresses")
      .then((res) => {
        const list = res.addresses || [];
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def && !address) {
          setCustomerName(def.fullName);
          setPhone(def.phone);
          setAddress(def.address);
          setCity(def.city);
          setPincode(def.pincode);
        }
      })
      .catch(() => {});
  }, [user]);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (items.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    const cleanPhone = phone.replace(/\D/g, "");
    const cleanPin = pincode.replace(/\D/g, "");
    if (customerName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (cleanPhone.length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (address.trim().length < 6) {
      setError("Please enter your complete delivery address (hostel/PG/house number & landmark).");
      return;
    }
    if (cleanPin.length !== 6) {
      setError("Please enter a valid 6-digit PIN code.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: StoreOrder; message: string }>("/store/orders", {
        method: "POST",
        body: {
          customerName: customerName.trim(),
          customerEmail: user?.email,
          phone: cleanPhone,
          address: address.trim(),
          city: city.trim(),
          pincode: cleanPin,
          paymentMethod,
          couponCode: couponCode || undefined,
          notes: notes.trim() || undefined,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        },
      });

      if (saveAddress && user) {
        apiRequest("/store/addresses", {
          method: "POST",
          body: {
            label: "Saved Checkout Address",
            fullName: customerName.trim(),
            phone: cleanPhone,
            address: address.trim(),
            city: city.trim(),
            pincode: cleanPin,
            isDefault: savedAddresses.length === 0,
          },
        }).catch(() => {});
      }

      setPlacedOrder(res.order);
      clearCart();
    } catch (err: any) {
      setError(err.message || "Could not place your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    const isUpi = placedOrder.paymentMethod === "UPI";
    return (
      <div className="max-w-2xl mx-auto py-12 space-y-6">
        <div className="bg-white border border-[#e4e9e4] rounded-2xl p-8 space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-7 h-7 text-[#15803d] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-[#15803d]">Order Recorded</p>
              <h1 className="text-2xl font-bold text-[#111816] mt-0.5">
                Order {placedOrder.orderNumber}
              </h1>
              <p className="text-sm text-[#52605a] mt-1">
                Status: <strong className="text-[#111816]">{placedOrder.status}</strong>
              </p>
            </div>
          </div>

          {isUpi ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 space-y-1">
              <p className="font-semibold">Payment status: Awaiting verification</p>
              <p className="text-xs leading-relaxed">
                Live UPI payment gateway integration is not configured yet, so no payment has been
                charged. Your order is recorded and our team will share verified payment
                instructions before dispatch.
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#ecfdf3] text-sm text-[#15803d]">
              Payment method: <strong>Cash on Delivery</strong> — Please pay ₹
              {placedOrder.total.toLocaleString("en-IN")} when your order arrives.
            </div>
          )}

          <div className="border-t border-[#e4e9e4] pt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[#52605a]">Deliver to</span>
              <span className="text-[#111816] font-medium text-right">
                {placedOrder.customerName} ({placedOrder.phone})
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#52605a] shrink-0">Address</span>
              <span className="text-[#111816] text-right">
                {placedOrder.address}, {placedOrder.city} – {placedOrder.pincode}
              </span>
            </div>
          </div>

          <div className="border-t border-[#e4e9e4] pt-5 space-y-2">
            {placedOrder.items.map((item) => (
              <div key={item.productId} className="flex justify-between text-sm">
                <span className="text-[#52605a]">
                  {item.name} × {item.quantity}
                </span>
                <span className="tabular-nums text-[#111816]">
                  ₹{item.lineTotal.toLocaleString("en-IN")}
                </span>
              </div>
            ))}
            <div className="pt-3 border-t border-[#e4e9e4] flex justify-between text-base font-bold text-[#111816]">
              <span>Order Total</span>
              <span className="tabular-nums">
                ₹{placedOrder.total.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCurrentTab("orders", placedOrder.orderNumber)}
              className="px-6 py-3 bg-[#15803d] hover:bg-[#166534] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Track This Order
            </button>
            <button
              type="button"
              onClick={() => setCurrentTab("shop")}
              className="px-6 py-3 border border-[#e4e9e4] hover:border-[#15803d] text-[#111816] text-sm font-semibold rounded-lg cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-lg mx-auto py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#111816]">Your cart is empty</h1>
        <p className="text-sm text-[#52605a]">
          Add products from GrovaMart before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => setCurrentTab("shop")}
          className="px-6 py-3 bg-[#15803d] text-white text-sm font-semibold rounded-lg cursor-pointer"
        >
          Browse Products
        </button>
      </div>
    );
  }

  return (
    <div className="py-8 space-y-8">
      <button
        type="button"
        onClick={() => setCurrentTab("shop")}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#52605a] hover:text-[#111816] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to shopping</span>
      </button>

      <div>
        <h1 className="text-3xl font-bold tracking-tight text-[#111816]">Checkout</h1>
        <p className="text-sm text-[#52605a] mt-1">
          Enter your Phagwara / LPU hostel delivery details below.
        </p>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Delivery & Payment */}
        <div className="lg:col-span-7 space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-[#b91c1c] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Saved Address Selector */}
          {savedAddresses.length > 0 && (
            <div className="bg-[#f7f9f7] border border-[#e4e9e4] rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#111816]">Saved addresses</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setCustomerName(addr.fullName);
                      setPhone(addr.phone);
                      setAddress(addr.address);
                      setCity(addr.city);
                      setPincode(addr.pincode);
                    }}
                    className="text-left p-3.5 rounded-lg bg-white border border-[#e4e9e4] hover:border-[#15803d] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-[#15803d]">{addr.label}</p>
                    <p className="text-sm font-semibold text-[#111816] mt-0.5">
                      {addr.fullName}
                    </p>
                    <p className="text-xs text-[#52605a] truncate mt-0.5">{addr.address}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white border border-[#e4e9e4] rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#111816]">Delivery details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#111816] mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111816] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#e4e9e4] rounded-lg tabular-nums focus:outline-none focus:border-[#15803d]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111816] mb-1.5">
                Delivery Address (Hostel / PG / House &amp; Landmark) *
              </label>
              <textarea
                required
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. BH-5 Room 412, LPU Campus or Law Gate Road PG"
                className="w-full px-3.5 py-2.5 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d] resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#111816] mb-1.5">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111816] mb-1.5">
                  PIN Code *
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                  placeholder="144411"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#e4e9e4] rounded-lg tabular-nums focus:outline-none focus:border-[#15803d]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111816] mb-1.5">
                Delivery Note (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Call on arrival / preferred time slot"
                className="w-full px-3.5 py-2.5 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
              />
            </div>

            {user && (
              <label className="inline-flex items-center gap-2 text-xs text-[#52605a] cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="accent-[#15803d] w-4 h-4 rounded"
                />
                <span>Save this address to my account for future orders</span>
              </label>
            )}
          </div>

          {/* Payment Method */}
          <div className="bg-white border border-[#e4e9e4] rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#111816]">Payment method</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod("COD")}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  paymentMethod === "COD"
                    ? "border-[#15803d] bg-[#ecfdf3]"
                    : "border-[#e4e9e4] hover:border-[#98a89a]"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-[#111816]">
                  <Banknote className="w-4 h-4 text-[#15803d]" />
                  <span>Cash on Delivery</span>
                </div>
                <p className="text-xs text-[#52605a] mt-1">
                  Pay in cash when your order arrives at your doorstep.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("UPI")}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  paymentMethod === "UPI"
                    ? "border-[#15803d] bg-[#ecfdf3]"
                    : "border-[#e4e9e4] hover:border-[#98a89a]"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-[#111816]">
                  <Smartphone className="w-4 h-4 text-[#15803d]" />
                  <span>UPI (Verification Pending)</span>
                </div>
                <p className="text-xs text-[#52605a] mt-1">
                  Place order now; live UPI gateway will be linked when configured.
                </p>
              </button>
            </div>

            {paymentMethod === "UPI" && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3 leading-relaxed">
                Note: Online UPI payment gateway is not configured yet. Selecting UPI records your
                order with status <strong>Awaiting Verification</strong> and does not process an
                automated charge.
              </p>
            )}
          </div>
        </div>

        {/* Right: Summary */}
        <aside className="lg:col-span-5 bg-[#f7f9f7] border border-[#e4e9e4] rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-bold text-[#111816]">Order Summary</h2>

          <div className="divide-y divide-[#e4e9e4] max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.productId} className="py-3 flex items-center gap-3">
                <img
                  src={resolveStoreProductImage(item.imageUrl, item.imageKey)}
                  alt={item.name}
                  className="w-14 h-14 rounded-lg object-cover bg-white shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#111816] truncate">{item.name}</p>
                  <p className="text-xs text-[#52605a] tabular-nums">
                    Qty {item.quantity} × ₹{item.price.toLocaleString("en-IN")}
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#111816] tabular-nums">
                  ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon */}
          <div>
            {couponCode ? (
              <div className="flex items-center justify-between text-xs text-[#15803d] bg-[#ecfdf3] px-3 py-2 rounded-lg">
                <span>
                  Coupon <strong>{couponCode}</strong> applied
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponDraft}
                  onChange={(e) => setCouponDraft(e.target.value)}
                  placeholder="Coupon (LPU10 / WELCOME50)"
                  className="flex-1 px-3 py-2 bg-white border border-[#e4e9e4] rounded-lg text-xs focus:outline-none focus:border-[#15803d]"
                />
                <button
                  type="button"
                  onClick={() => applyCoupon(couponDraft)}
                  className="px-3.5 py-2 bg-white border border-[#e4e9e4] hover:border-[#15803d] text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Apply
                </button>
              </div>
            )}
            {couponMessage && !couponCode && (
              <p className="text-xs text-[#52605a] mt-1.5">{couponMessage}</p>
            )}
          </div>

          <div className="space-y-2.5 text-sm border-t border-[#e4e9e4] pt-4">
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
                <span>Discount</span>
                <span className="tabular-nums">−₹{discount.toLocaleString("en-IN")}</span>
              </div>
            )}
            <div className="flex justify-between pt-3 border-t border-[#e4e9e4] text-lg font-bold text-[#111816]">
              <span>Total</span>
              <span className="tabular-nums">₹{total.toLocaleString("en-IN")}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#15803d] hover:bg-[#166534] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {submitting
              ? "Placing Order..."
              : `Place Order · ₹${total.toLocaleString("en-IN")}`}
          </button>
        </aside>
      </form>
    </div>
  );
};
