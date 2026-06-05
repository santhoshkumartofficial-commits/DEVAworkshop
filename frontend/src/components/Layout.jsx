import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Truck,
  Wrench,
  Package,
  Receipt,
  Wallet,
  BarChart3,
  LogOut,
  Menu,
  X,
  CalendarCheck,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true, testId: "nav-dashboard" },
  { to: "/employees", label: "Employees", icon: Users, testId: "nav-employees" },
  { to: "/attendance", label: "Attendance", icon: CalendarCheck, testId: "nav-attendance" },
  { to: "/vehicles", label: "Vehicles", icon: Truck, testId: "nav-vehicles" },
  { to: "/complaints", label: "Complaints", icon: Wrench, testId: "nav-complaints" },
  { to: "/spare-parts", label: "Spare Parts", icon: Package, testId: "nav-spare-parts" },
  { to: "/bills", label: "Bills", icon: Receipt, testId: "nav-bills" },
  { to: "/expenses", label: "Expenses", icon: Wallet, testId: "nav-expenses" },
  { to: "/reports", label: "Reports", icon: BarChart3, testId: "nav-reports" },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 flex flex-col transform transition-transform no-print ${
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="px-5 py-5 border-b border-slate-800">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-orange-400 font-semibold">
                Workshop
              </div>
              <div className="font-bold text-lg leading-tight mt-1">
                G. DEVA ANTHONI
              </div>
              <div className="text-xs text-slate-400 mt-0.5">VEHICLES</div>
            </div>
            <button
              className="lg:hidden text-slate-300"
              onClick={() => setOpen(false)}
              data-testid="sidebar-close-btn"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              end={it.end}
              data-testid={it.testId}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-sm text-sm transition-colors ${
                  isActive
                    ? "bg-orange-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <it.icon size={16} />
              {it.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="text-xs text-slate-400 mb-2">Signed in as</div>
          <div className="text-sm font-medium" data-testid="signed-in-name">{user?.name}</div>
          <div className="text-xs text-slate-500 uppercase tracking-wide">
            {user?.role}
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3 w-full rounded-sm bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700"
            onClick={logout}
            data-testid="logout-btn"
          >
            <LogOut size={14} className="mr-2" /> Logout
          </Button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white border-b border-slate-200 px-4 lg:px-6 py-3 flex items-center justify-between no-print">
          <button
            className="lg:hidden text-slate-700"
            onClick={() => setOpen(true)}
            data-testid="sidebar-open-btn"
          >
            <Menu size={22} />
          </button>
          <div className="hidden lg:block">
            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500 font-semibold">
              Tinkering · Painting · Body Building
            </div>
            <div className="text-sm text-slate-700 font-mono">
              No.57, Bangalore Main Rd, Pennalur · 602105 · 9840922035 / 9626922035
            </div>
          </div>
          <div className="text-xs text-slate-500 font-mono">
            {new Date().toLocaleDateString("en-IN", {
              weekday: "short",
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
