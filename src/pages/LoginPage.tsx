import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { LogIn, AlertCircle } from "lucide-react";

interface LoginPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ setCurrentTab }) => {
  const { login, switchDemoUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    setError(null);
    try {
      await switchDemoUser("aarav");
      setCurrentTab("browse");
    } catch (err: any) {
      setError(err.message || "Demo login is temporarily unavailable. Please try again.");
    } finally {
      setDemoLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await login(email.trim(), password);
      setCurrentTab("browse");
    } catch (err: any) {
      setError(err.message || "Invalid student credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-12 py-6 space-y-6">
      <div className="text-center">
        <img
          src="https://i.ibb.co/SXRW910S/Chat-GPT-Image-Sep-2-2026-12-54-40-AM.png"
          alt="StudoKart Logo"
          className="w-14 h-14 object-cover rounded-2xl mx-auto shadow-lg shadow-[#7752fe]/25 mb-3 border border-[#e8e3fc]"
        />
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Welcome back to StudoKart
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Login to access your campus deals, chats, and buy requests.
        </p>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 text-red-700 text-xs font-semibold rounded-2xl border border-red-200 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Login Card */}
      <div className="bg-white rounded-3xl border border-[#e8e3fc] p-6 sm:p-8 shadow-xs space-y-5">
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">College Email / Username</label>
            <input
              id="login-email-input"
              type="email"
              required
              placeholder="student@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-[#7752fe]"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Password</label>
            <input
              id="login-password-input"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-[#7752fe]"
            />
          </div>

          <button
            id="login-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#7752fe] hover:bg-[#633eed] disabled:opacity-50 text-white font-black rounded-xl shadow-md shadow-[#7752fe]/25 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? "Logging in..." : "Login to Student Account"}</span>
          </button>
        </form>

        <div className="relative flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">or try the demo</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <button
          type="button"
          onClick={handleDemoLogin}
          disabled={loading || demoLoading}
          className="w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-black rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          <span>{demoLoading ? "Opening demo account..." : "Continue with Demo Student"}</span>
        </button>
        <p className="text-[10px] text-center text-slate-500">
          Explore StudoKart instantly with a sample student account. No password required.
        </p>

        <div className="text-center pt-2">
          <p className="text-xs text-slate-500">
            Don't have an account yet?{" "}
            <button
              onClick={() => setCurrentTab("register")}
              className="font-bold text-[#7752fe] hover:underline cursor-pointer"
            >
              Register here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
