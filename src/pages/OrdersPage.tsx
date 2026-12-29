import React, { useEffect, useState } from "react";
import { Search, Package, CheckCircle2, XCircle } from "lucide-react";
import { StoreOrder, OrderStatus } from "../types";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";

const TRACK_STEPS: OrderStatus[] = [
  "Order Placed",
  "Confirmed",
  "Processing",
  "Shipped",
  "Out for Delivery",
  "Delivered",
];

interface OrdersPageProps {
  initialOrderNumber?: string;
  setCurrentTab: (tab: string, param?: string) => void;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({
  initialOrderNumber = "",
  setCurrentTab,
}) => {
  const { user } = useAuth();
  const [myOrders, setMyOrders] = useState<StoreOrder[]>([]);
  const [loadingMy, setLoadingMy] = useState(false);

  const [orderInput, setOrderInput] = useState(initialOrderNumber);
  const [phoneInput, setPhoneInput] = useState("");
  const [trackedOrder, setTrackedOrder] = useState<StoreOrder | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackingBusy, setTrackingBusy] = useState(false);

  useEffect(() => {
    if (!user) {
      setMyOrders([]);
      return;
    }
    setLoadingMy(true);
    apiRequest<{ orders: StoreOrder[] }>("/store/orders/my")
      .then((res) => {
        const list = res.orders || [];
        setMyOrders(list);
        if (initialOrderNumber) {
          const found = list.find(
            (o) => o.orderNumber.toUpperCase() === initialOrderNumber.toUpperCase()
          );
          if (found) setTrackedOrder(found);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingMy(false));
  }, [user, initialOrderNumber]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = orderInput.trim().toUpperCase();
    if (!num) return;
    setTrackingBusy(true);
    setTrackError(null);
    try {
      const qs = phoneInput.trim()
        ? `?phone=${encodeURIComponent(phoneInput.trim())}`
        : "";
      const res = await apiRequest<{ order: StoreOrder }>(
        `/store/orders/track/${encodeURIComponent(num)}${qs}`
      );
      setTrackedOrder(res.order);
    } catch (err: any) {
      setTrackedOrder(null);
      setTrackError(err.message || "Unable to find that order.");
    } finally {
      setTrackingBusy(false);
    }
  };

  const renderTracker = (order: StoreOrder) => {
    const isCancelled = order.status === "Cancelled";
    const currentStepIdx = TRACK_STEPS.indexOf(order.status);

    return (
      <div className="bg-white border border-[#e4e9e4] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#e4e9e4] pb-5">
          <div>
            <p className="text-xs font-mono text-[#52605a]">{order.orderNumber}</p>
            <h2 className="text-xl font-bold text-[#111816] mt-0.5">
              {order.status}
            </h2>
            <p className="text-xs text-[#52605a] mt-1">
              Placed on {new Date(order.createdAt).toLocaleString("en-IN")} ·{" "}
              {order.paymentMethod === "UPI"
                ? "UPI (Verification Pending)"
                : "Cash on Delivery"}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-[#52605a]">Total Amount</p>
            <p className="text-2xl font-bold text-[#111816] tabular-nums">
              ₹{order.total.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {/* Status Pipeline */}
        {isCancelled ? (
          <div className="p-4 rounded-xl bg-red-50 text-[#b91c1c] text-sm font-medium flex items-center gap-2.5">
            <XCircle className="w-5 h-5 shrink-0" />
            <span>This order has been cancelled.</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {TRACK_STEPS.map((step, idx) => {
              const reached = currentStepIdx >= idx;
              return (
                <div
                  key={step}
                  className={`p-3 rounded-xl border text-center space-y-1.5 ${
                    reached
                      ? "border-[#15803d] bg-[#ecfdf3] text-[#111816]"
                      : "border-[#e4e9e4] bg-[#f7f9f7] text-[#52605a]"
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 mx-auto ${
                      reached ? "text-[#15803d]" : "text-[#b5bfb6]"
                    }`}
                  />
                  <p className="text-xs font-semibold leading-tight">{step}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Items */}
        <div className="space-y-2 border-t border-[#e4e9e4] pt-5">
          <h3 className="text-sm font-semibold text-[#111816]">Items</h3>
          {order.items.map((item) => (
            <div key={item.productId} className="flex justify-between text-sm">
              <span className="text-[#52605a]">
                {item.name} × {item.quantity}
              </span>
              <span className="tabular-nums text-[#111816]">
                ₹{item.lineTotal.toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </div>

        {/* Timeline History */}
        <div className="space-y-3 border-t border-[#e4e9e4] pt-5">
          <h3 className="text-sm font-semibold text-[#111816]">Tracking Updates</h3>
          <div className="space-y-3">
            {order.statusHistory
              .slice()
              .reverse()
              .map((entry, idx) => (
                <div key={idx} className="text-sm flex flex-col sm:flex-row sm:justify-between gap-1">
                  <div>
                    <span className="font-semibold text-[#111816]">{entry.status}</span>
                    {entry.note && (
                      <span className="text-[#52605a]"> — {entry.note}</span>
                    )}
                  </div>
                  <span className="text-xs text-[#52605a] tabular-nums shrink-0">
                    {new Date(entry.timestamp).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="py-10 space-y-12 max-w-5xl mx-auto">
      <div className="border-b border-[#e4e9e4] pb-6">
        <p className="text-xs font-medium text-[#15803d] mb-1">Order Management</p>
        <h1 className="text-3xl font-bold tracking-tight text-[#111816]">
          Orders &amp; Tracking
        </h1>
        <p className="text-sm text-[#52605a] mt-1">
          Track any GrovaMart order using its Order ID and checkout phone number.
        </p>
      </div>

      {/* Track Form */}
      <form
        onSubmit={handleTrack}
        className="bg-[#f7f9f7] border border-[#e4e9e4] rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-semibold text-[#111816] mb-1.5">
            Order ID
          </label>
          <input
            type="text"
            required
            value={orderInput}
            onChange={(e) => setOrderInput(e.target.value)}
            placeholder="e.g. GM-2026-1001"
            className="w-full px-3.5 py-2.5 bg-white border border-[#e4e9e4] rounded-lg text-sm font-mono focus:outline-none focus:border-[#15803d]"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-xs font-semibold text-[#111816] mb-1.5">
            Checkout Mobile Number {user ? "(optional for your orders)" : "*"}
          </label>
          <input
            type="tel"
            required={!user}
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder="10-digit mobile number"
            className="w-full px-3.5 py-2.5 bg-white border border-[#e4e9e4] rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#15803d]"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={trackingBusy}
            className="w-full py-2.5 px-4 bg-[#15803d] hover:bg-[#166534] disabled:opacity-50 text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{trackingBusy ? "..." : "Track"}</span>
          </button>
        </div>
      </form>

      {trackError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-[#b91c1c]">
          {trackError}
        </div>
      )}

      {trackedOrder && renderTracker(trackedOrder)}

      {/* Logged-in Order History */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#111816]">Your Order History</h2>
        {!user ? (
          <div className="p-8 rounded-2xl border border-[#e4e9e4] bg-white text-center space-y-3">
            <Package className="w-8 h-8 text-[#98a89a] mx-auto" strokeWidth={1.5} />
            <p className="text-sm text-[#52605a]">
              Sign in to view all past GrovaMart orders saved to your account.
            </p>
            <button
              type="button"
              onClick={() => setCurrentTab("login")}
              className="px-5 py-2.5 bg-[#15803d] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Sign In
            </button>
          </div>
        ) : loadingMy ? (
          <div className="h-32 rounded-2xl bg-[#f7f9f7] animate-pulse" />
        ) : myOrders.length === 0 ? (
          <div className="p-8 rounded-2xl border border-[#e4e9e4] bg-white text-center space-y-3">
            <p className="text-sm text-[#52605a]">You have not placed any orders yet.</p>
            <button
              type="button"
              onClick={() => setCurrentTab("shop")}
              className="px-5 py-2.5 bg-[#15803d] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Start Shopping
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {myOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-[#e4e9e4] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#52605a]">
                    <span className="font-mono font-semibold text-[#111816]">
                      {order.orderNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(order.createdAt).toLocaleDateString("en-IN")}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#15803d]">{order.status}</span>
                  </div>
                  <p className="text-sm text-[#52605a] mt-1">
                    {order.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-base font-bold text-[#111816] tabular-nums">
                    ₹{order.total.toLocaleString("en-IN")}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTrackedOrder(order);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="px-4 py-2 text-xs font-semibold border border-[#e4e9e4] hover:border-[#15803d] rounded-lg cursor-pointer"
                  >
                    View Tracking
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
