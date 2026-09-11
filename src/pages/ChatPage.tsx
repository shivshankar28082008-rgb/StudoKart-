import React, { useEffect, useState, useRef } from "react";
import { Conversation, Message } from "../types";
import { apiRequest, resolveImageUrl, DEFAULT_PRODUCT_FALLBACK } from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  MessageSquare,
  Send,
  MapPin,
  Clock,
  ShieldCheck,
  Star,
  Sparkles,
  ArrowLeft,
  Info,
} from "lucide-react";

interface ChatPageProps {
  initialConversationId?: string;
  setCurrentTab: (tab: string, param?: string) => void;
  onSelectProduct: (id: number) => void;
}

const QUICK_CAMPUS_REPLIES = [
  "Hi! Is this still available?",
  "Can we meet at the Central Library entrance?",
  "Are you free around 5:30 PM today?",
  "Will you take ₹50 less?",
  "I can pay via GPay/PhonePe or Cash.",
  "I am at the meetup spot now.",
];

export const ChatPage: React.FC<ChatPageProps> = ({
  initialConversationId,
  setCurrentTab,
  onSelectProduct,
}) => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<number | null>(
    initialConversationId ? Number(initialConversationId) : null
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [inputText, setInputText] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadConversations();
    const interval = setInterval(loadConversations, 5000); // Polling for live chat experience
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (activeConvId) {
      loadMessages(activeConvId);
    }
  }, [activeConvId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadConversations = async () => {
    try {
      const data = await apiRequest<{ conversations: Conversation[] }>("/chats");
      const list = data.conversations || [];
      setConversations(list);

      if (!activeConvId && list.length > 0) {
        setActiveConvId(list[0].id);
        setActiveConversation(list[0]);
      } else if (activeConvId && list.length > 0) {
        const current = list.find((c) => c.id === activeConvId);
        if (current) setActiveConversation(current);
      }
    } catch (err) {
      console.error("Failed to load conversations:", err);
    } finally {
      setLoadingList(false);
    }
  };

  const loadMessages = async (convId: number) => {
    setLoadingMessages(true);
    try {
      const data = await apiRequest<{ messages: Message[] }>(`/chats/${convId}/messages`);
      setMessages(data.messages || []);
    } catch (err) {
      console.error("Failed to load messages:", err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || !activeConvId) return;

    setSending(true);
    if (!textToSend) setInputText("");

    try {
      const data = await apiRequest<{ message: Message }>(
        `/chats/${activeConvId}/messages`,
        {
          method: "POST",
          body: { text },
        }
      );
      setMessages((prev) => [...prev, data.message]);
      loadConversations();
    } catch (err: any) {
      alert(err.message || "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-4 shadow-sm">
        <MessageSquare className="w-12 h-12 text-[#7752fe] mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">Student Campus Chat</h2>
        <p className="text-xs text-slate-500">Please log in to chat with buyers and sellers.</p>
        <button
          onClick={() => setCurrentTab("login")}
          className="px-4 py-2 bg-[#7752fe] text-white text-xs font-bold rounded-xl cursor-pointer"
        >
          Login
        </button>
      </div>
    );
  }

  return (
    <div className="py-4 space-y-4">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Messages &amp; Meetup Chat
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Communicate with student buyers and sellers to finalize campus meetup spot and time.
        </p>
      </div>

      {/* Main Chat Container */}
      <div className="bg-white rounded-3xl border border-[#e8e3fc] shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[580px] max-h-[720px]">
        {/* Left Sidebar: Conversations (4 cols) */}
        <div
          className={`md:col-span-4 border-r border-slate-100 flex flex-col bg-[#faf8ff] ${
            activeConvId ? "hidden md:flex" : "flex"
          }`}
        >
          <div className="p-4 border-b border-slate-200/60 bg-white">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">
              Conversations ({conversations.length})
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loadingList ? (
              <div className="p-8 text-center text-xs text-slate-400">Loading chats...</div>
            ) : conversations.length > 0 ? (
              conversations.map((conv) => {
                const other = conv.with;
                const isSelected = activeConvId === conv.id;
                return (
                  <div
                    key={conv.id}
                    id={`conversation-item-${conv.id}`}
                    onClick={() => {
                      setActiveConvId(conv.id);
                      setActiveConversation(conv);
                    }}
                    className={`p-3.5 flex items-start gap-3 cursor-pointer transition ${
                      isSelected
                        ? "bg-white border-l-4 border-[#7752fe] shadow-xs"
                        : "hover:bg-slate-100/70"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-2xl bg-linear-to-br from-[#7752fe] to-[#926dff] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                      {other?.initials || "U"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black text-slate-900 truncate">
                          {other?.name || "Student"}
                        </h4>
                        <span className="text-[10px] text-slate-400">
                          {new Date(conv.updatedAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      {conv.product && (
                        <span className="text-[11px] font-bold text-[#7752fe] block truncate">
                          Item: {conv.product.name}
                        </span>
                      )}

                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {conv.lastMessage ? conv.lastMessage.text : "No messages yet"}
                      </p>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                <p>No active conversations.</p>
                <p className="text-[11px] text-slate-500">
                  Open any product listing and click "Chat with Seller" to start.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Area: Active Chat Window (8 cols) */}
        <div
          className={`md:col-span-8 flex flex-col bg-white ${
            !activeConvId ? "hidden md:flex items-center justify-center" : "flex"
          }`}
        >
          {activeConvId && activeConversation ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white shadow-xs">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setActiveConvId(null)}
                    className="md:hidden p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  <div className="w-10 h-10 rounded-2xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {activeConversation.with?.initials || "U"}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-black text-slate-900">
                        {activeConversation.with?.name}
                      </h3>
                      <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Verified Student
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#7752fe]" />
                      {activeConversation.with?.campus || "Campus"}
                    </span>
                  </div>
                </div>

                {/* Linked Product Banner button */}
                {activeConversation.product && (
                  <button
                    onClick={() => onSelectProduct(activeConversation.product!.id)}
                    className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 hover:bg-[#7752fe]/10 border border-slate-200 transition text-right max-w-[200px] cursor-pointer"
                  >
                    <img
                      src={resolveImageUrl(activeConversation.product.image)}
                      alt={activeConversation.product.name}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = DEFAULT_PRODUCT_FALLBACK;
                      }}
                      className="w-8 h-8 rounded-lg object-cover"
                    />
                    <div className="text-left truncate">
                      <span className="block text-[10px] font-extrabold text-slate-900 truncate">
                        {activeConversation.product.name}
                      </span>
                      <span className="text-[10px] font-black text-[#7752fe]">
                        ₹{activeConversation.product.price}
                      </span>
                    </div>
                  </button>
                )}
              </div>

              {/* Chat Safety Notice */}
              <div className="bg-[#faf8ff] px-4 py-2 border-b border-[#ece7ff] text-[11px] text-slate-600 flex items-center gap-2">
                <Info className="w-3.5 h-3.5 text-[#7752fe] shrink-0" />
                <span>Meetup safety: Keep conversations respectful. Never send payments before inspecting items in person.</span>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#fdfcff]">
                {loadingMessages ? (
                  <div className="py-12 text-center text-xs text-slate-400">Loading chat history...</div>
                ) : messages.length > 0 ? (
                  messages.map((msg) => {
                    const isMe = msg.mine;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-xs font-medium leading-relaxed shadow-xs ${
                            isMe
                              ? "bg-[#7752fe] text-white rounded-br-xs"
                              : "bg-white text-slate-900 border border-slate-200/80 rounded-bl-xs"
                          }`}
                        >
                          {msg.text}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 px-1">
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-16 text-center text-xs text-slate-400 space-y-2">
                    <p>No messages yet.</p>
                    <p className="text-[11px] text-slate-500">
                      Say hello to {activeConversation.with?.name} or use quick replies below.
                    </p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Reply Pills */}
              <div className="px-4 py-2 bg-white border-t border-slate-100 overflow-x-auto flex items-center gap-1.5 shrink-0">
                {QUICK_CAMPUS_REPLIES.map((reply, i) => (
                  <button
                    key={i}
                    onClick={() => handleSendMessage(reply)}
                    className="px-2.5 py-1 bg-slate-50 hover:bg-[#7752fe]/10 hover:text-[#7752fe] text-slate-600 rounded-full text-[11px] font-semibold border border-slate-200 transition shrink-0 cursor-pointer"
                  >
                    {reply}
                  </button>
                ))}
              </div>

              {/* Input Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
              >
                <input
                  id="chat-message-input"
                  type="text"
                  placeholder={`Message ${activeConversation.with?.name || "student"}...`}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#7752fe]"
                />
                <button
                  id="send-chat-btn"
                  type="submit"
                  disabled={sending || !inputText.trim()}
                  className="px-4 py-2.5 bg-[#7752fe] hover:bg-[#633eed] disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="text-center p-8 text-slate-400 text-xs space-y-2">
              <MessageSquare className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-bold text-slate-600">Select a conversation to start chatting</p>
              <p className="text-[11px] text-slate-400">
                Discuss meetup spots, test times, or details before completing deals.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
