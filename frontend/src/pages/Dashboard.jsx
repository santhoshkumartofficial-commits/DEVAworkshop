import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import { Truck, Users, Receipt, TrendingUp, TrendingDown } from "lucide-react";

const KpiCard = ({ label, value, accent, icon: Icon, testId, mono = true }) => (
  <div
    data-testid={testId}
    className={`bg-white border border-slate-200 border-l-4 ${accent} p-5`}
  >
    <div className="flex items-center justify-between">
      <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500 font-semibold">
        {label}
      </div>
      <Icon size={16} className="text-slate-400" />
    </div>
    <div
      className={`text-4xl font-bold tracking-tighter text-slate-900 mt-3 ${
        mono ? "font-mono" : ""
      }`}
    >
      {value}
    </div>
  </div>
);

const inr = (n) =>
  "₹" +
  Number(n || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  });

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/dashboard").then((r) => setData(r.data));
  }, []);

  if (!data) {
    return (
      <div className="text-sm text-slate-500" data-testid="dashboard-loading">
        Loading dashboard…
      </div>
    );
  }

  return (
    <div data-testid="dashboard-page">
      <PageHeader
        title="Workshop Dashboard"
        subtitle="Overview"
        testId="dashboard-header"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          testId="kpi-vehicles"
          label="Total Vehicles"
          value={data.total_vehicles}
          accent="border-l-orange-600"
          icon={Truck}
        />
        <KpiCard
          testId="kpi-employees"
          label="Employees"
          value={data.total_employees}
          accent="border-l-blue-700"
          icon={Users}
        />
        <KpiCard
          testId="kpi-pending-bills"
          label="Pending Bills"
          value={data.pending_bills}
          accent="border-l-amber-500"
          icon={Receipt}
        />
        <KpiCard
          testId="kpi-monthly-income"
          label="Monthly Income"
          value={inr(data.monthly_income)}
          accent="border-l-emerald-600"
          icon={TrendingUp}
        />
        <KpiCard
          testId="kpi-monthly-expenses"
          label="Monthly Expenses"
          value={inr(data.monthly_expenses)}
          accent="border-l-rose-600"
          icon={TrendingDown}
        />
      </div>

      <div className="mt-8 bg-white border border-slate-200">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500 font-semibold">
              Latest activity
            </div>
            <h3 className="text-lg font-semibold text-slate-900">
              Recent Complaints
            </h3>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="recent-complaints-table">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3 font-semibold">Vehicle</th>
                <th className="px-5 py-3 font-semibold">Description</th>
                <th className="px-5 py-3 font-semibold">Mechanic</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recent_complaints.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-6 text-center text-slate-500">
                    No complaints yet.
                  </td>
                </tr>
              )}
              {data.recent_complaints.map((c, i) => (
                <tr
                  key={c.id}
                  className={`${i % 2 ? "bg-slate-50/50" : "bg-white"} hover:bg-slate-100`}
                >
                  <td className="px-5 py-3 font-mono text-slate-800">
                    {c.vehicle_number}
                  </td>
                  <td className="px-5 py-3 text-slate-700">{c.description}</td>
                  <td className="px-5 py-3 text-slate-700">
                    {c.mechanic_name || "—"}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
