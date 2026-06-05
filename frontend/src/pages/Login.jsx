import React, { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Wrench } from "lucide-react";

function formatError(detail) {
  if (!detail) return "Login failed";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d) => d.msg || JSON.stringify(d)).join(" ");
  return String(detail);
}

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@deva.workshop");
  const [password, setPassword] = useState("admin@123");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      toast.success("Welcome back");
      navigate("/");
    } catch (err) {
      toast.error(formatError(err.response?.data?.detail) || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const useAdmin = () => {
    setEmail("admin@deva.workshop");
    setPassword("admin@123");
  };
  const useStaff = () => {
    setEmail("staff@deva.workshop");
    setPassword("staff@123");
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left visual */}
      <div className="relative hidden lg:block">
        <img
          src="https://images.pexels.com/photos/7019365/pexels-photo-7019365.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=900&w=1200"
          alt="Workshop"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-slate-900/80" />
        <div className="relative z-10 h-full flex flex-col justify-between p-12 text-slate-100">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-600 flex items-center justify-center rounded-sm">
                <Wrench size={18} />
              </div>
              <div className="text-[11px] uppercase tracking-[0.22em] text-orange-300 font-semibold">
                Workshop Management
              </div>
            </div>
            <h1 className="text-5xl font-bold tracking-tight mt-8 leading-[1.05]">
              G. DEVA
              <br />
              ANTHONI
              <br />
              <span className="text-orange-400">VEHICLES</span>
            </h1>
            <p className="mt-6 text-slate-300 max-w-md text-sm leading-relaxed">
              Tinkering · Painting · Body Building Works for Leyland & Tata heavy
              commercial vehicles.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-400 space-y-1">
            <div>No.57, Bangalore Main Road, Pennalur Post</div>
            <div>Irrungattukottai, Sriperumbudur – 602105</div>
            <div className="text-orange-300 mt-2">+91 9840922035 · +91 9626922035</div>
          </div>
        </div>
      </div>

      {/* Right form */}
      <div className="flex items-center justify-center p-6 bg-slate-50">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8 text-center">
            <div className="text-2xl font-bold">G. DEVA ANTHONI VEHICLES</div>
            <div className="text-xs text-slate-500">Workshop Management</div>
          </div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-slate-500 font-semibold">
            Sign in
          </div>
          <h2 className="text-3xl font-bold tracking-tight mt-1 text-slate-900">
            Welcome back
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            Use your workshop credentials to continue.
          </p>

          <form className="mt-8 space-y-4" onSubmit={submit}>
            <div>
              <Label className="text-xs uppercase tracking-wider text-slate-600">
                Email
              </Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 rounded-sm font-mono"
                data-testid="login-email-input"
                required
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-slate-600">
                Password
              </Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 rounded-sm font-mono"
                data-testid="login-password-input"
                required
              />
            </div>
            <Button
              type="submit"
              disabled={submitting}
              className="w-full rounded-sm bg-orange-600 hover:bg-orange-700"
              data-testid="login-submit-btn"
            >
              {submitting ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-4">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-2">
              Quick fill
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-sm"
                onClick={useAdmin}
                data-testid="fill-admin-btn"
              >
                Admin
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-sm"
                onClick={useStaff}
                data-testid="fill-staff-btn"
              >
                Staff
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
