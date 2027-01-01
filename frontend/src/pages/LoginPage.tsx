import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Boxes, ShieldCheck, Truck, Store, ArrowRight, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { extractErrorMessage } from "../lib/api-client";

const DEMO_ACCOUNTS = [
  {
    role: "Admin",
    email: "admin@distriflow.io",
    password: "Password123!",
    hint: "Full portal + approvals",
    icon: ShieldCheck,
    accent:
      "border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50/70 dark:border-indigo-900 dark:hover:border-indigo-600 dark:hover:bg-indigo-950/50",
  },
  {
    role: "Distributor",
    email: "distributor@distriflow.io",
    password: "Password123!",
    hint: "Inventory + fulfillment",
    icon: Truck,
    accent:
      "border-cyan-200 hover:border-cyan-400 hover:bg-cyan-50/70 dark:border-cyan-900 dark:hover:border-cyan-600 dark:hover:bg-cyan-950/50",
  },
  {
    role: "Dealer",
    email: "dealer@distriflow.io",
    password: "Password123!",
    hint: "Browse SKUs + place orders",
    icon: Store,
    accent:
      "border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50/70 dark:border-emerald-900 dark:hover:border-emerald-600 dark:hover:bg-emerald-950/50",
  },
] as const;

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const performLogin = async (targetEmail: string, targetPassword: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(targetEmail, targetPassword);
      toast.success(`Welcome back, ${user.name}`);
      navigate("/dashboard");
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to sign in"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void performLogin(email, password);
  };

  const handleDemoLogin = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    void performLogin(demoEmail, demoPassword);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50 dark:bg-slate-950">
      {/* Brand / Value panel */}
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 shadow-lg shadow-indigo-500/30">
            <Boxes className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">DistriFlow</p>
            <p className="text-xs text-indigo-200/80">Supply Chain Operations</p>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Unified dealer & distributor operations, built for scale.
          </h1>
          <p className="text-slate-300 text-base leading-relaxed">
            Onboard regional partners, manage SKU stock levels with real-time reorder alerts,
            process transactional purchase orders, and track 6-month revenue analytics from one
            workspace.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
            <div>
              <p className="text-2xl font-bold text-white">RBAC</p>
              <p className="text-xs text-slate-400">3 role scopes</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">ACID</p>
              <p className="text-xs text-slate-400">Locked stock updates</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">JWT</p>
              <p className="text-xs text-slate-400">Refresh rotation</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          DistriFlow v2.0 • Express + TypeScript + MySQL + Redis + React
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-2.5 mb-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Boxes className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-slate-900 dark:text-white">DistriFlow</span>
          </div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Sign in to your workspace
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Enter your partner credentials or use a 1-click demo role below.
            </p>
          </div>

          {/* 1-Click Demo Login */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1-Click Demo Login
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {DEMO_ACCOUNTS.map(({ role, email: demoEmail, password: demoPassword, hint, icon: Icon, accent }) => (
                <button
                  key={role}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoLogin(demoEmail, demoPassword)}
                  className={`flex flex-col items-start rounded-xl border bg-white dark:bg-slate-900 p-3 text-left transition-all disabled:opacity-60 ${accent}`}
                >
                  <Icon className="h-4 w-4 text-slate-700 dark:text-slate-200" />
                  <span className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                    {role}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                    {hint}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            <span className="mx-3 text-xs text-slate-400">or sign in with email</span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:opacity-60 transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            New dealer or distributor?{" "}
            <Link
              to="/signup"
              className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              Request onboarding
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

