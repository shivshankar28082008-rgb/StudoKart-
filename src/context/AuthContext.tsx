import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User } from "../types";
import { apiRequest, getToken, setToken, removeToken } from "../services/api";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  unreadNotifications: number;
  favoritesCount: number;
  favoriteIds: Set<number>;
  favorites: number[];
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    fullName?: string;
    name?: string;
    email: string;
    password: string;
    phone?: string;
    studentId: string;
    campus: string;
    hostel: string;
  }) => Promise<void>;
  updateProfile: (data: {
    name?: string;
    phone?: string;
    campus?: string;
    hostel?: string;
    bio?: string;
  }) => Promise<void>;
  logout: () => void;
  switchDemoUser: (role: "aarav" | "priya" | "rahul" | "admin") => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  refreshFavorites: () => Promise<void>;
  toggleFavorite: (productId: number) => Promise<boolean>;
  isFavorite: (productId: number) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());

  const refreshUser = async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest<{ user: User }>("/auth/me");
      setUser(data.user);
    } catch (err) {
      console.warn("Session expired or invalid, clearing token");
      removeToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const refreshNotifications = async () => {
    if (!getToken()) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const data = await apiRequest<{ unreadCount: number }>("/notifications");
      setUnreadNotifications(data.unreadCount || 0);
    } catch (err) {
      // Ignore
    }
  };

  const refreshFavorites = async () => {
    if (!getToken()) {
      setFavoriteIds(new Set());
      return;
    }
    try {
      const data = await apiRequest<{ favoriteIds: number[] }>("/favorites");
      setFavoriteIds(new Set(data.favoriteIds || []));
    } catch (err) {
      // Ignore
    }
  };

  useEffect(() => {
    refreshUser().then(() => {
      refreshNotifications();
      refreshFavorites();
    });
  }, []);

  const login = async (email: string, password: string) => {
    const data = await apiRequest<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setToken(data.token);
    setUser(data.user);
    await Promise.all([refreshNotifications(), refreshFavorites()]);
  };

  const register = async (formData: {
    fullName?: string;
    name?: string;
    email: string;
    password: string;
    phone?: string;
    studentId: string;
    campus: string;
    hostel: string;
  }) => {
    const payload = {
      fullName: (formData.fullName || formData.name || "").trim(),
      name: (formData.name || formData.fullName || "").trim(),
      email: formData.email.trim(),
      password: formData.password,
      phone: (formData.phone || "").trim(),
      studentId: formData.studentId.trim(),
      campus: formData.campus.trim(),
      hostel: formData.hostel.trim(),
    };
    const data = await apiRequest<{ token: string; user: User }>("/auth/register", {
      method: "POST",
      body: payload,
    });
    setToken(data.token);
    setUser(data.user);
    await Promise.all([refreshNotifications(), refreshFavorites()]);
  };

  const updateProfile = async (profileData: {
    name?: string;
    phone?: string;
    campus?: string;
    hostel?: string;
    bio?: string;
  }) => {
    const data = await apiRequest<{ user: User; message: string }>("/users/me", {
      method: "PATCH",
      body: profileData,
    });
    setUser(data.user);
  };

  const logout = () => {
    removeToken();
    setUser(null);
    setFavoriteIds(new Set());
    setUnreadNotifications(0);
  };

  const switchDemoUser = async (role: "aarav" | "priya" | "rahul" | "admin") => {
    const data = await apiRequest<{ token: string; user: User }>("/auth/switch-demo", {
      method: "POST",
      body: { role },
    });
    setToken(data.token);
    setUser(data.user);
    await Promise.all([refreshNotifications(), refreshFavorites()]);
  };

  const toggleFavorite = async (productId: number): Promise<boolean> => {
    if (!user) throw new Error("Please log in to save favorites.");
    const currentlyFav = favoriteIds.has(productId);

    if (currentlyFav) {
      await apiRequest(`/favorites/${productId}`, { method: "DELETE" });
      const next = new Set(favoriteIds);
      next.delete(productId);
      setFavoriteIds(next);
      return false;
    } else {
      await apiRequest(`/favorites/${productId}`, { method: "POST" });
      const next = new Set(favoriteIds);
      next.add(productId);
      setFavoriteIds(next);
      return true;
    }
  };

  const isFavorite = (productId: number) => {
    return favoriteIds.has(productId);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadNotifications,
        favoritesCount: favoriteIds.size,
        favoriteIds,
        favorites: Array.from(favoriteIds),
        login,
        register,
        updateProfile,
        logout,
        switchDemoUser,
        refreshUser,
        refreshNotifications,
        fetchUnreadCount: refreshNotifications,
        refreshFavorites,
        toggleFavorite,
        isFavorite,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
