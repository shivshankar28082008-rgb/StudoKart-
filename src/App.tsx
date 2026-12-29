import React, { useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider, useCart } from "./context/CartContext";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { CartDrawer } from "./components/CartDrawer";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { StoreProduct } from "./types";

// GrovaMart Storefront Pages
import { GrovaHomePage } from "./pages/GrovaHomePage";
import { ShopPage } from "./pages/ShopPage";
import { CategoriesPage } from "./pages/CategoriesPage";
import { GrovaProductDetailsPage } from "./pages/GrovaProductDetailsPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { OrdersPage } from "./pages/OrdersPage";
import { AccountPage } from "./pages/AccountPage";
import { ContactPage } from "./pages/ContactPage";
import { AboutPage } from "./pages/AboutPage";

// Preserved StudoKart Campus Exchange & Account Pages
import { BrowsePage } from "./pages/BrowsePage";
import { ProductDetailsPage } from "./pages/ProductDetailsPage";
import { SellPage } from "./pages/SellPage";
import { MyPurchasesPage } from "./pages/MyPurchasesPage";
import { MyRequestsPage } from "./pages/MyRequestsPage";
import { ChatPage } from "./pages/ChatPage";
import { FavoritesPage } from "./pages/FavoritesPage";
import { ProfilePage } from "./pages/ProfilePage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { AdminPage } from "./pages/AdminPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";

function MainApp() {
  const { addToCart, toastMessage, dismissToast } = useCart();
  const [currentTab, setCurrentTab] = useState<string>("home");
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [selectedStoreProductRef, setSelectedStoreProductRef] = useState<string | number | null>(null);
  const [searchParam, setSearchParam] = useState<string>("");
  const [shopParam, setShopParam] = useState<string>("");
  const [ordersParam, setOrdersParam] = useState<string>("");
  const [chatConvIdParam, setChatConvIdParam] = useState<string>("");
  const [profileUserIdParam, setProfileUserIdParam] = useState<string>("");

  const handleNavigate = (tab: string, param?: string) => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (tab === "home") {
      document.title = "GrovaMart — Shop Smart. Live Better.";
    }

    if (tab === "browse") {
      setSearchParam(param || "");
    } else if (tab === "shop") {
      setShopParam(param || "");
    } else if (tab === "orders") {
      setOrdersParam(param || "");
    } else if (tab === "chat") {
      setChatConvIdParam(param || "");
    } else if (tab === "profile") {
      setProfileUserIdParam(param || "");
    }

    if (tab !== "details") {
      setSelectedProductId(null);
    }
    if (tab !== "product-details") {
      setSelectedStoreProductRef(null);
    }
    setCurrentTab(tab);
  };

  const handleSelectProduct = (id: number) => {
    setSelectedProductId(id);
    setCurrentTab("details");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectStoreProduct = (product: StoreProduct) => {
    setSelectedStoreProductRef(product.slug || product.id);
    setCurrentTab("product-details");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBuyNow = (product: StoreProduct, quantity: number) => {
    addToCart(product, quantity, false);
    handleNavigate("checkout");
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111816] font-sans antialiased selection:bg-[#15803d]/15 selection:text-[#15803d]">
      {/* Top Navbar */}
      <Navbar currentTab={currentTab} setCurrentTab={handleNavigate} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4">
        {/* GrovaMart Storefront */}
        {currentTab === "home" && (
          <GrovaHomePage
            onSelectProduct={handleSelectStoreProduct}
            onBuyNow={handleBuyNow}
            setCurrentTab={handleNavigate}
          />
        )}

        {currentTab === "shop" && (
          <ShopPage
            initialParam={shopParam}
            onSelectProduct={handleSelectStoreProduct}
            onBuyNow={handleBuyNow}
          />
        )}

        {currentTab === "categories" && (
          <CategoriesPage setCurrentTab={handleNavigate} />
        )}

        {currentTab === "product-details" && selectedStoreProductRef !== null && (
          <GrovaProductDetailsPage
            productRef={selectedStoreProductRef}
            onBack={() => handleNavigate("shop")}
            onSelectProduct={handleSelectStoreProduct}
            onBuyNow={handleBuyNow}
          />
        )}

        {currentTab === "checkout" && (
          <CheckoutPage setCurrentTab={handleNavigate} />
        )}

        {currentTab === "orders" && (
          <OrdersPage
            initialOrderNumber={ordersParam}
            setCurrentTab={handleNavigate}
          />
        )}

        {currentTab === "account" && (
          <AccountPage setCurrentTab={handleNavigate} />
        )}

        {currentTab === "contact" && <ContactPage />}

        {currentTab === "about" && (
          <AboutPage setCurrentTab={handleNavigate} />
        )}

        {/* Preserved StudoKart Campus Exchange Routes */}
        {currentTab === "browse" && (
          <BrowsePage
            key={searchParam}
            initialQuery={searchParam}
            onSelectProduct={handleSelectProduct}
            setCurrentTab={handleNavigate}
          />
        )}

        {currentTab === "details" && selectedProductId && (
          <ProductDetailsPage
            productId={selectedProductId}
            onBack={() => handleNavigate("browse")}
            setCurrentTab={handleNavigate}
          />
        )}

        {currentTab === "sell" && (
          <SellPage setCurrentTab={handleNavigate} />
        )}

        {currentTab === "purchases" && (
          <MyPurchasesPage
            setCurrentTab={handleNavigate}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {currentTab === "requests" && (
          <MyRequestsPage
            setCurrentTab={handleNavigate}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {currentTab === "chat" && (
          <ChatPage
            initialConversationId={chatConvIdParam}
            setCurrentTab={handleNavigate}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {currentTab === "favorites" && (
          <FavoritesPage
            setCurrentTab={handleNavigate}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {currentTab === "profile" && (
          <ProfilePage
            userIdParam={profileUserIdParam}
            setCurrentTab={handleNavigate}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {currentTab === "notifications" && (
          <NotificationsPage setCurrentTab={handleNavigate} />
        )}

        {currentTab === "admin" && (
          <AdminPage
            setCurrentTab={handleNavigate}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {currentTab === "login" && (
          <LoginPage setCurrentTab={handleNavigate} />
        )}

        {currentTab === "register" && (
          <RegisterPage setCurrentTab={handleNavigate} />
        )}
      </main>

      {/* Footer */}
      <Footer setCurrentTab={handleNavigate} />

      {/* Slide-over Cart Drawer */}
      <CartDrawer onNavigate={handleNavigate} />

      {/* Subtle Cart Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-[#111816] text-white text-sm px-4 py-3 rounded-xl shadow-lg border border-white/10"
        >
          <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="ml-1 text-white/60 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CartProvider>
          <MainApp />
        </CartProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
