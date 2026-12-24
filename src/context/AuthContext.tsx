import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from "react";
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseProfile,
  sendPasswordResetEmail,
} from "firebase/auth";
import { auth, googleProvider, FIREBASE_PROJECT_ID } from "../firebase";
import { syncProfileToFirestore } from "../lib/firestore";
import { User } from "../types";
import { apiRequest, getToken, setToken, removeToken } from "../services/api";
import { getActiveDemoUser, setActiveDemoUser } from "../services/demoStore";

interface ExtraProfileData {
  fullName?: string;
  name?: string;
  phone?: string;
  studentId?: string;
  campus?: string;
  hostel?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  unreadNotifications: number;
  favoritesCount: number;
  favoriteIds: Set<number>;
  favorites: number[];
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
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
  logout: () => Promise<void>;
  switchDemoUser: (role: "aarav" | "priya" | "rahul") => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  refreshFavorites: () => Promise<void>;
  toggleFavorite: (productId: number) => Promise<boolean>;
  isFavorite: (productId: number) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "S"
  );
}

function buildFallbackUserFromFirebase(fbUser: FirebaseUser, extra?: ExtraProfileData): User {
  const email = fbUser.email || "";
  const displayName =
    extra?.fullName ||
    extra?.name ||
    fbUser.displayName ||
    email.split("@")[0] ||
    "Student";
  const initials = getInitials(displayName);
  return {
    id: 0,
    name: displayName,
    email,
    phone: extra?.phone || "",
    bio: "",
    campus: extra?.campus || "Main Engineering Campus",
    hostel: extra?.hostel || "Campus Hostel",
    studentId: extra?.studentId || `STU-${fbUser.uid.slice(0, 6).toUpperCase()}`,
    rating: null,
    ratingCount: 0,
    initials,
    avatarInitials: initials,
    isAdmin: false,
    isBlocked: false,
    createdAt: fbUser.metadata.creationTime || new Date().toISOString(),
  };
}

export function getFriendlyAuthError(err: any): string {
  const code = String(err?.code || "");
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password. Please check your credentials or register a new account.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Please login instead.";
    case "auth/weak-password":
      return "Password must be at least 6 characters long.";
    case "auth/too-many-requests":
      return "Too many login attempts. Please wait a moment and try again.";
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed before finishing. Please try again.";
    case "auth/cancelled-popup-request":
      return "Sign-in request was cancelled. Please try again.";
    case "auth/popup-blocked":
      return "Popup was blocked by your browser. Please allow popups for this site and try again.";
    case "auth/unauthorized-domain":
      return `This domain (${window.location.hostname}) is not authorized in Firebase Console. Add it under Authentication → Settings → Authorized domains in project ${FIREBASE_PROJECT_ID}.`;
    case "auth/operation-not-allowed":
      return `This sign-in method is not enabled in Firebase Console (project ${FIREBASE_PROJECT_ID}). Please enable it under Authentication → Sign-in method.`;
    case "auth/network-request-failed":
      return "Network error while contacting Firebase. Please check your internet connection.";
    default:
      return err?.message || "Authentication failed. Please try again.";
  }
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());
  const skipNextAuthSyncRef = useRef(false);

  const refreshNotifications = async () => {
    if (!getToken() && !getActiveDemoUser()) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const data = await apiRequest<{ unreadCount: number }>("/notifications");
      setUnreadNotifications(data.unreadCount || 0);
    } catch {
      // Ignore when offline or unauthenticated
    }
  };

  const refreshFavorites = async () => {
    if (!getToken() && !getActiveDemoUser()) {
      setFavoriteIds(new Set());
      return;
    }
    try {
      const data = await apiRequest<{ favoriteIds: number[] }>("/favorites");
      setFavoriteIds(new Set(data.favoriteIds || []));
    } catch {
      // Ignore when offline or unauthenticated
    }
  };

  const syncFirebaseUserWithBackend = async (
    fbUser: FirebaseUser,
    extra?: ExtraProfileData
  ) => {
    const idToken = await fbUser.getIdToken();
    try {
      const data = await apiRequest<{ token: string; user: User }>("/auth/firebase", {
        method: "POST",
        body: {
          idToken,
          ...(extra || {}),
        },
      });
      setToken(data.token);
      setActiveDemoUser(null);
      setUser(data.user);
      syncProfileToFirestore(fbUser, extra).catch(() => {});
      await Promise.all([refreshNotifications(), refreshFavorites()]);
    } catch (err: any) {
      // If the API returned an explicit account/auth error (e.g. blocked), surface it
      const msg = String(err?.message || "");
      if (msg.toLowerCase().includes("blocked")) {
        signOut(auth).catch(() => {});
        removeToken();
        setActiveDemoUser(null);
        setUser(null);
        throw err;
      }
      // Static hosting fallback (e.g. GitHub Pages / Hostinger without Node backend)
      console.warn("Backend auth sync unavailable, using verified Firebase profile:", msg);
      syncProfileToFirestore(fbUser, extra).catch(() => {});
      const fallbackUser = buildFallbackUserFromFirebase(fbUser, extra);
      setActiveDemoUser(fallbackUser);
      setUser(fallbackUser);
    }
  };

  const refreshUser = async () => {
    const token = getToken();
    if (!token) {
      if (auth.currentUser) {
        try {
          await syncFirebaseUserWithBackend(auth.currentUser);
        } catch {
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest<{ user: User }>("/auth/me");
      setUser(data.user);
    } catch {
      removeToken();
      if (auth.currentUser) {
        try {
          await syncFirebaseUserWithBackend(auth.currentUser);
        } catch {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Clear any legacy localStorage token left from before Firebase Auth integration
    try {
      localStorage.removeItem("studokart_token");
    } catch {
      // Ignore
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (skipNextAuthSyncRef.current) {
        skipNextAuthSyncRef.current = false;
        setLoading(false);
        return;
      }

      if (fbUser) {
        try {
          await syncFirebaseUserWithBackend(fbUser);
        } catch {
          setUser(null);
        }
      } else if (!getToken()) {
        setUser(null);
        setFavoriteIds(new Set());
        setUnreadNotifications(0);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    const cleanEmail = email.trim();
    skipNextAuthSyncRef.current = true;
    try {
      const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
      await syncFirebaseUserWithBackend(credential.user);
    } catch (fbErr: any) {
      skipNextAuthSyncRef.current = false;
      const code = String(fbErr?.code || "");
      const canFallbackToBackend =
        code === "auth/user-not-found" ||
        code === "auth/invalid-credential" ||
        code === "auth/operation-not-allowed";

      if (canFallbackToBackend) {
        try {
          const data = await apiRequest<{ token: string; user: User }>("/auth/login", {
            method: "POST",
            body: { email: cleanEmail, password },
          });
          setToken(data.token);
          setUser(data.user);
          await Promise.all([refreshNotifications(), refreshFavorites()]);
          return;
        } catch (backendErr: any) {
          // If backend explicitly says blocked, show that exact message
          const backendMsg = String(backendErr?.message || "");
          if (backendMsg.toLowerCase().includes("blocked")) {
            throw backendErr;
          }
          if (code === "auth/operation-not-allowed") {
            throw new Error(backendMsg || getFriendlyAuthError(fbErr));
          }
          throw new Error(getFriendlyAuthError(fbErr));
        }
      }

      throw new Error(getFriendlyAuthError(fbErr));
    }
  };

  const loginWithGoogle = async () => {
    skipNextAuthSyncRef.current = true;
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await syncFirebaseUserWithBackend(result.user);
    } catch (fbErr: any) {
      skipNextAuthSyncRef.current = false;
      throw new Error(getFriendlyAuthError(fbErr));
    }
  };

  const sendPasswordReset = async (email: string) => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      throw new Error("Please enter your registered email address first.");
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
    } catch (fbErr: any) {
      throw new Error(getFriendlyAuthError(fbErr));
    }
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

    skipNextAuthSyncRef.current = true;
    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        payload.email,
        payload.password
      );
      if (payload.fullName) {
        await updateFirebaseProfile(credential.user, {
          displayName: payload.fullName,
        }).catch(() => {});
      }
      await syncFirebaseUserWithBackend(credential.user, payload);
    } catch (fbErr: any) {
      skipNextAuthSyncRef.current = false;
      const code = String(fbErr?.code || "");

      // If Email/Password isn't enabled yet in Firebase Console, fall back to backend registration
      if (code === "auth/operation-not-allowed") {
        const data = await apiRequest<{ token: string; user: User }>("/auth/register", {
          method: "POST",
          body: payload,
        });
        setToken(data.token);
        setUser(data.user);
        await Promise.all([refreshNotifications(), refreshFavorites()]);
        return;
      }

      throw new Error(getFriendlyAuthError(fbErr));
    }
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
    if (profileData.name && auth.currentUser) {
      updateFirebaseProfile(auth.currentUser, {
        displayName: profileData.name,
      }).catch(() => {});
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore Firebase signOut error if user only had a backend session
    }
    removeToken();
    setActiveDemoUser(null);
    setUser(null);
    setFavoriteIds(new Set());
    setUnreadNotifications(0);
  };

  const switchDemoUser = async (role: "aarav" | "priya" | "rahul") => {
    try {
      const data = await apiRequest<{ token: string; user: User }>("/auth/switch-demo", {
        method: "POST",
        body: { role },
      });
      setToken(data.token);
      setActiveDemoUser(null);
      setUser(data.user);
      await Promise.all([refreshNotifications(), refreshFavorites()]);
    } catch (err: any) {
      // Static hosting fallback (Vercel / GitHub Pages without Node backend)
      const fallbackProfiles: Record<"aarav" | "priya" | "rahul", User> = {
        aarav: {
          id: 2,
          name: "Aarav Sharma",
          email: "aarav@student.edu",
          phone: "",
          bio: "",
          campus: "Bharatiya Institute of Technology",
          hostel: "A Block Hostel",
          studentId: "BIT2023001",
          rating: null,
          ratingCount: 0,
          initials: "AS",
          avatarInitials: "AS",
          isAdmin: false,
          isBlocked: false,
          createdAt: new Date().toISOString(),
        },
        priya: {
          id: 4,
          name: "Priya Patel",
          email: "priya@student.edu",
          phone: "",
          bio: "",
          campus: "Bharatiya Institute of Technology",
          hostel: "B Block Hostel",
          studentId: "BIT2023003",
          rating: null,
          ratingCount: 0,
          initials: "PP",
          avatarInitials: "PP",
          isAdmin: false,
          isBlocked: false,
          createdAt: new Date().toISOString(),
        },
        rahul: {
          id: 3,
          name: "Rahul M.",
          email: "rahul@student.edu",
          phone: "",
          bio: "",
          campus: "Bharatiya Institute of Technology",
          hostel: "A Block Hostel",
          studentId: "BIT2023002",
          rating: null,
          ratingCount: 0,
          initials: "RM",
          avatarInitials: "RM",
          isAdmin: false,
          isBlocked: false,
          createdAt: new Date().toISOString(),
        },
      };
      console.warn("Demo backend unavailable, using preview student profile:", err?.message || err);
      removeToken();
      setActiveDemoUser(fallbackProfiles[role]);
      setUser(fallbackProfiles[role]);
      await Promise.all([refreshNotifications(), refreshFavorites()]);
    }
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
        loginWithGoogle,
        sendPasswordReset,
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
