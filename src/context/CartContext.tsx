import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { CartItem, StoreProduct } from "../types";

const CART_STORAGE_KEY = "grovamart_cart_v1";
const COUPON_STORAGE_KEY = "grovamart_coupon_v1";
export const FREE_DELIVERY_THRESHOLD = 499;
export const STANDARD_DELIVERY_FEE = 40;

interface CartContextType {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  total: number;
  couponCode: string;
  couponMessage: string;
  isDrawerOpen: boolean;
  toastMessage: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  addToCart: (product: StoreProduct, quantity?: number, openDrawerAfter?: boolean) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => void;
  removeCoupon: () => void;
  dismissToast: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function calculatePricing(subtotal: number, rawCode: string) {
  const cleanSubtotal = Math.max(0, Math.round(subtotal));
  const deliveryCharge =
    cleanSubtotal === 0 || cleanSubtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : STANDARD_DELIVERY_FEE;
  const code = rawCode.trim().toUpperCase();
  let discount = 0;
  let validCode = "";
  let message = "";

  if (code === "LPU10") {
    if (cleanSubtotal >= 499) {
      discount = Math.min(500, Math.round(cleanSubtotal * 0.1));
      validCode = "LPU10";
      message = "10% student discount applied (up to ₹500).";
    } else if (cleanSubtotal > 0) {
      message = `Add ₹${499 - cleanSubtotal} more to unlock LPU10.`;
    }
  } else if (code === "WELCOME50") {
    if (cleanSubtotal >= 999) {
      discount = 50;
      validCode = "WELCOME50";
      message = "₹50 welcome discount applied.";
    } else if (cleanSubtotal > 0) {
      message = `Add ₹${999 - cleanSubtotal} more to unlock WELCOME50.`;
    }
  } else if (code) {
    message = "Try coupon LPU10 (₹499+) or WELCOME50 (₹999+).";
  }

  return {
    subtotal: cleanSubtotal,
    deliveryCharge,
    discount,
    total: Math.max(0, cleanSubtotal + deliveryCharge - discount),
    validCode,
    message,
  };
}

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [couponInput, setCouponInput] = useState<string>(() => {
    try {
      return localStorage.getItem(COUPON_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      if (couponInput) {
        localStorage.setItem(COUPON_STORAGE_KEY, couponInput);
      } else {
        localStorage.removeItem(COUPON_STORAGE_KEY);
      }
    } catch {
      // Ignore
    }
  }, [couponInput]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const rawSubtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const pricing = calculatePricing(rawSubtotal, couponInput);

  const addToCart = (
    product: StoreProduct,
    quantity = 1,
    openDrawerAfter = false
  ) => {
    if (product.stock <= 0) {
      setToastMessage(`${product.name} is currently out of stock.`);
      return;
    }

    const safeQty = Math.max(1, Math.floor(quantity));
    setItems((prev) => {
      const idx = prev.findIndex((item) => item.productId === product.id);
      if (idx >= 0) {
        const nextQty = Math.min(product.stock, prev[idx].quantity + safeQty);
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          price: product.price,
          stock: product.stock,
          name: product.name,
          imageKey: product.imageKey,
          imageUrl: product.imageUrl,
          quantity: nextQty,
        };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: Math.min(product.stock, safeQty),
          stock: product.stock,
          category: product.category,
          imageKey: product.imageKey,
          imageUrl: product.imageUrl,
          slug: product.slug,
        },
      ];
    });

    if (openDrawerAfter) {
      setIsDrawerOpen(true);
    } else {
      setToastMessage(`Added ${product.name} to cart.`);
    }
  };

  const updateQuantity = (productId: number, quantity: number) => {
    const safeQty = Math.floor(quantity);
    if (safeQty <= 0) {
      setItems((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? { ...item, quantity: Math.min(Math.max(1, item.stock || 99), safeQty) }
          : item
      )
    );
  };

  const removeFromCart = (productId: number) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearCart = () => {
    setItems([]);
    setCouponInput("");
  };

  const applyCoupon = (code: string) => {
    setCouponInput(code.trim().toUpperCase());
  };

  const removeCoupon = () => {
    setCouponInput("");
  };

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        subtotal: pricing.subtotal,
        deliveryCharge: pricing.deliveryCharge,
        discount: pricing.discount,
        total: pricing.total,
        couponCode: pricing.validCode,
        couponMessage: pricing.message,
        isDrawerOpen,
        toastMessage,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
        dismissToast: () => setToastMessage(null),
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
};
