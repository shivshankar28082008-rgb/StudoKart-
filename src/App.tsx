import React, { useState } from "react";
import { AuthProvider } from "./context/AuthContext";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { ErrorBoundary } from "./components/ErrorBoundary";

// Pages
import { HomePage } from "./pages/HomePage";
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
import { AboutPage } from "./pages/AboutPage";

function MainApp() {
  const [currentTab, setCurrentTab] = useState<string>("home");
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [searchParam, setSearchParam] = useState<string>("");
  const [chatConvIdParam, setChatConvIdParam] = useState<string>("");
  const [profileUserIdParam, setProfileUserIdParam] = useState<string>("");

  const handleNavigate = (tab: string, param?: string) => {
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (tab === "browse") {
      setSearchParam(param || "");
    } else if (tab === "chat") {
      setChatConvIdParam(param || "");
    } else if (tab === "profile") {
      setProfileUserIdParam(param || "");
    }

    if (tab !== "details") {
      setSelectedProductId(null);
    }
    setCurrentTab(tab);
  };

  const handleSelectProduct = (id: number) => {
    setSelectedProductId(id);
    setCurrentTab("details");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fdfcff] text-slate-900 font-sans antialiased selection:bg-[#7752fe]/20 selection:text-[#7752fe]">
      {/* Top Navbar */}
      <Navbar currentTab={currentTab} setCurrentTab={handleNavigate} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4">
        {currentTab === "home" && (
          <HomePage
            onSelectProduct={handleSelectProduct}
            setCurrentTab={handleNavigate}
          />
        )}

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

        {currentTab === "about" && (
          <AboutPage />
        )}
      </main>

      {/* Footer */}
      <Footer setCurrentTab={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
