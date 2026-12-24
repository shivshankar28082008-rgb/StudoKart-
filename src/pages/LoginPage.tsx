import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { LogIn, AlertCircle, CheckCircle2 } from "lucide-react";

interface LoginPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
}

const DEMO_STUDENTS: Array<{
  role: "aarav" | "priya" | "rahul";
  name: string;
  hostel: string;
  initials: string;
}> = [
  { role: "aarav", name: "Aarav Sharma", hostel: "A Block Hostel", initials: "AS" },
  { role: "priya", name: "Priya Patel", hostel: "B Block Hostel", initials: "PP" },
  { role: "rahul", name: "Rahul M.", hostel: "A Block Hostel", initials: "RM" },
];

const GoogleIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);

export const LoginPage: React.FC<LoginPageProps> = ({ setCurrentTab }) => {
  const { login, loginWithGoogle, sendPasswordReset, switchDemoUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<"aarav" | "priya" | "rahul" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfoMessage(null);

    try {
      await login(email.trim(), password);
      setCurrentTab("browse");
    } catch (err: any) {
      setError(err.message || "Invalid student credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError(null);
    setInfoMessage(null);

    try {
      await loginWithGoogle();
      setCurrentTab("browse");
    } catch (err: any) {
      setError(err.message || "Google sign-in failed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setResetLoading(true);
    setError(null);
    setInfoMessage(null);

    try {
      await sendPasswordReset(email.trim());
      setInfoMessage("Password reset link sent to your email. Please check your inbox.");
    } catch (err: any) {
      setError(err.message || "Could not send password reset email.");
    } finally {
      setResetLoading(false);
    }
  };

  const handleDemoLogin = async (role: "aarav" | "priya" | "rahul") => {
    setDemoLoadingRole(role);
    setError(null);
    setInfoMessage(null);

    try {
      await switchDemoUser(role);
      setCurrentTab("browse");
    } catch (err: any) {
      setError(err.message || "Demo login failed. Please try again.");
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const isBusy = loading || googleLoading || resetLoading || demoLoadingRole !== null;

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
        <div
          id="login-error-alert"
          className="p-3.5 bg-red-50 text-red-700 text-xs font-semibold rounded-2xl border border-red-200 flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {infoMessage && (
        <div
          id="login-info-alert"
          className="p-3.5 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-2xl border border-emerald-200 flex items-start gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{infoMessage}</span>
        </div>
      )}

      {/* Login Card */}
      <div className="bg-white rounded-3xl border border-[#e8e3fc] p-6 sm:p-8 shadow-xs space-y-5">
        <button
          id="login-google-btn"
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isBusy}
          className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 font-bold text-xs rounded-xl border border-slate-200 shadow-xs flex items-center justify-center gap-2.5 transition cursor-pointer"
        >
          <GoogleIcon />
          <span>{googleLoading ? "Signing in with Google..." : "Continue with Google"}</span>
        </button>

        <div className="relative flex items-center">
          <div className="flex-grow border-t border-slate-200" />
          <span className="shrink-0 mx-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            or login with email
          </span>
          <div className="flex-grow border-t border-slate-200" />
        </div>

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
            <div className="flex items-center justify-between mb-1">
              <label className="block font-bold text-slate-700">Password</label>
              <button
                id="login-forgot-password-btn"
                type="button"
                onClick={handleForgotPassword}
                disabled={isBusy}
                className="text-[11px] font-semibold text-[#7752fe] hover:underline cursor-pointer disabled:opacity-50"
              >
                {resetLoading ? "Sending..." : "Forgot password?"}
              </button>
            </div>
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
            disabled={isBusy}
            className="w-full py-3 bg-[#7752fe] hover:bg-[#633eed] disabled:opacity-50 text-white font-black rounded-xl shadow-md shadow-[#7752fe]/25 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? "Logging in..." : "Login to Student Account"}</span>
          </button>
        </form>

        {/* One-Click Demo Student Login */}
        <div className="space-y-3 pt-1">
          <div className="relative flex items-center">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink-0 mx-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              quick demo login
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <div className="grid grid-cols-1 gap-2">
            {DEMO_STUDENTS.map((demo) => {
              const isLoadingThis = demoLoadingRole === demo.role;
              return (
                <button
                  key={demo.role}
                  id={`demo-login-${demo.role}-btn`}
                  type="button"
                  onClick={() => handleDemoLogin(demo.role)}
                  disabled={isBusy}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e8e3fc] bg-[#faf8ff] hover:bg-[#7752fe]/10 hover:border-[#7752fe]/40 disabled:opacity-50 flex items-center justify-between text-left transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#7752fe]/15 text-[#7752fe] text-xs font-black flex items-center justify-center">
                      {demo.initials}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-800 leading-tight">
                        {demo.name}
                      </div>
                      <div className="text-[10px] font-medium text-slate-500">
                        Demo Student • {demo.hostel}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#7752fe]">
                    {isLoadingThis ? "Signing in..." : "Login →"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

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
