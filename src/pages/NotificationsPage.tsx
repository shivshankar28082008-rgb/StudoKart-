import React, { useEffect, useState } from "react";
import { NotificationItem } from "../types";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Bell, CheckCheck, ShoppingBag, MessageSquare, Star, ArrowRight } from "lucide-react";

interface NotificationsPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({ setCurrentTab }) => {
  const { user, refreshNotifications, fetchUnreadCount } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotifications();
  }, []);

  const triggerRefresh = () => {
    if (typeof refreshNotifications === "function") {
      refreshNotifications();
    } else if (typeof fetchUnreadCount === "function") {
      fetchUnreadCount();
    }
  };

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ notifications: NotificationItem[] }>("/notifications");
      setNotifications(data.notifications || []);
      triggerRefresh();
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest("/notifications/read-all", { method: "PATCH" });
      loadNotifications();
      triggerRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleNotificationClick = async (notif: NotificationItem) => {
    if (!notif.isRead) {
      try {
        await apiRequest(`/notifications/${notif.id}/read`, { method: "PATCH" });
        triggerRefresh();
      } catch (e) {}
    }

    if (notif.link) {
      if (notif.link.includes("purchases")) {
        setCurrentTab("purchases");
      } else if (notif.link.includes("requests")) {
        setCurrentTab("requests");
      } else if (notif.link.includes("chat")) {
        setCurrentTab("chat");
      } else if (notif.link.includes("profile")) {
        setCurrentTab("profile");
      } else {
        setCurrentTab("browse");
      }
    } else {
      setCurrentTab("browse");
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-4 shadow-sm">
        <Bell className="w-12 h-12 text-[#7752fe] mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">Campus Alerts</h2>
        <p className="text-xs text-slate-500">Please log in to see your notifications.</p>
        <button
          onClick={() => setCurrentTab("login")}
          className="px-4 py-2 bg-[#7752fe] text-white text-xs font-bold rounded-xl"
        >
          Login
        </button>
      </div>
    );
  }

  const getIcon = (text: string) => {
    if (text.toLowerCase().includes("request") || text.toLowerCase().includes("accepted") || text.toLowerCase().includes("completed")) {
      return <ShoppingBag className="w-4 h-4 text-[#7752fe]" />;
    }
    if (text.toLowerCase().includes("review") || text.toLowerCase().includes("rated")) {
      return <Star className="w-4 h-4 text-amber-500 fill-amber-500" />;
    }
    if (text.toLowerCase().includes("message")) {
      return <MessageSquare className="w-4 h-4 text-indigo-500" />;
    }
    return <Bell className="w-4 h-4 text-[#7752fe]" />;
  };

  return (
    <div className="space-y-6 py-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-black uppercase tracking-wider text-[#7752fe] bg-[#7752fe]/10 px-3 py-1 rounded-full">
            Updates &amp; Alerts
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
            Campus Notifications
          </h1>
        </div>

        {notifications.some((n) => !n.isRead) && (
          <button
            onClick={handleMarkAllRead}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5 transition cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5 text-[#7752fe]" />
            <span>Mark all as read</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">Loading alerts...</div>
      ) : notifications.length > 0 ? (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => handleNotificationClick(n)}
              className={`p-4 rounded-2xl border transition cursor-pointer flex items-start gap-3.5 ${
                n.isRead
                  ? "bg-white border-slate-200/80 hover:border-[#7752fe]/40"
                  : "bg-[#faf8ff] border-[#e8e3fc] shadow-xs hover:border-[#7752fe]"
              }`}
            >
              <div className="w-9 h-9 rounded-xl bg-white border border-slate-100 flex items-center justify-center shrink-0 shadow-xs">
                {getIcon(n.text)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{n.text}</span>
                  <span className="text-[10px] text-slate-400 shrink-0 ml-2">
                    {n.time || new Date(n.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {!n.isRead && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#7752fe] shrink-0 mt-1.5"></span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="py-16 text-center bg-white rounded-3xl border border-slate-200 p-8 space-y-3">
          <Bell className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">No notifications yet</h3>
          <p className="text-xs text-slate-400">
            You will get notified when buyers send buy requests or sellers confirm meetup locations.
          </p>
        </div>
      )}
    </div>
  );
};
