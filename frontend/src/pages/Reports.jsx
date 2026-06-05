import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

const PERIODS = [
  { v: "daily", label: "Daily" },
  { v: "weekly", label: "Weekly" },
  { v: "monthly", label: "Monthly" },
];

const csvEscape = (v) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const downloadCSV = (filename, rows) => {
  const csv = rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export default function Reports() {
  const [period, setPeriod] = useState("monthly");
  const [data, setData] = useState(null);

  const load = (p) => api.get(`/reports?period=${p}`).then((r) => setData(r.data));

  useEffect(() => {
    load(period);
  }, [period]);

  const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

  const exportBills = () => {
    if (!data) return;
    const rows = [["Bill No.", "Date", "Vehicle", "Customer", "Total", "Paid", "Pending", "Status"]];
    data.bills.forEach((b) =>
      rows.push([
        b.bill_number,
        b.date,
        b.vehicle_number,
        b.customer_name,
        b.total_amount,
        b.advance_amount,
        b.pending_amount,
        b.payment_status,
      ])
    );
    downloadCSV(`bills-${period}-${data.start}_to_${data.end}.csv`, rows);
  };

  const exportExpenses = () => {
    if (!data) return;
    const rows = [["Date", "Type", "Description", "Amount"]];
    data.expenses.forEach((e) =>
      rows.push([e.date, e.type, e.description || "", e.amount])
    );
    downloadCSV(`expenses-${period}-${data.start}_to_${data.end}.csv`, rows);
  };

  return (
    <div data-testid="reports-page">
      <PageHeader title="Reports" subtitle="Performance" />

      <div className="flex flex-wrap gap-2 mb-6">
        {PERIODS.map((p) => (
          <Button
            key={p.v}
            variant={period === p.v ? "default" : "outline"}
            className={`rounded-sm ${
              period === p.v
                ? "bg-orange-600 hover:bg-orange-700"
                : ""
            }`}
            onClick={() => setPeriod(p.v)}
            data-testid={`period-${p.v}`}
          >
            {p.label}
          </Button>
        ))}
        <div className="flex-1" />
        <Button
          variant="outline"
          className="rounded-sm"
          onClick={exportBills}
          data-testid="export-bills-btn"
        >
          <Download size={14} className="mr-2" /> Bills CSV
        </Button>
        <Button
          variant="outline"
          className="rounded-sm"
          onClick={exportExpenses}
          data-testid="export-expenses-btn"
        >
          <Download size={14} className="mr-2" /> Expenses CSV
        </Button>
      </div>

      {!data ? (
        <div className="text-slate-500">Loading...</div>
      ) : (
        <>
          <div className="text-xs text-slate-500 font-mono mb-4">
            {data.start} → {data.end}
          </div>

          <div className="grid gap-4 md:grid-cols-4 mb-6">
            <Card
              label="Vehicles Serviced"
              value={data.vehicles_serviced}
              testId="kpi-vehicles"
            />
            <Card
              label="Total Income"
              value={inr(data.total_income)}
              accent="text-emerald-400"
              testId="kpi-income"
            />
            <Card
              label="Total Expenses"
              value={inr(data.total_expenses)}
              accent="text-rose-400"
              testId="kpi-expenses"
            />
            <Card
              label="Pending Payments"
              value={inr(data.pending_payments)}
              accent="text-orange-400"
              testId="kpi-pending"
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 p-5">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-3">
                Most Used Spare Parts
              </div>
              {data.spare_usage.length === 0 ? (
                <div className="text-sm text-slate-500">No usage data.</div>
              ) : (
                <ul className="text-sm divide-y divide-slate-100">
                  {data.spare_usage.slice(0, 8).map((s) => (
                    <li
                      key={s.name}
                      className="py-2 flex justify-between"
                      data-testid={`spare-row-${s.name}`}
                    >
                      <span className="text-slate-800">{s.name}</span>
                      <span className="font-mono font-semibold">{s.qty}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white border border-slate-200 p-5">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-3">
                Expenses by Type
              </div>
              {data.expense_by_type.length === 0 ? (
                <div className="text-sm text-slate-500">No expenses.</div>
              ) : (
                <ul className="text-sm divide-y divide-slate-100">
                  {data.expense_by_type.map((e) => (
                    <li
                      key={e.type}
                      className="py-2 flex justify-between"
                      data-testid={`expense-type-${e.type}`}
                    >
                      <span className="text-slate-800">{e.type}</span>
                      <span className="font-mono font-semibold">
                        {inr(e.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Card({ label, value, accent = "text-white", testId }) {
  return (
    <div className="bg-slate-900 text-white p-5" data-testid={testId}>
      <div className="text-[10px] uppercase tracking-[0.18em] text-orange-400 font-semibold">
        {label}
      </div>
      <div className={`text-2xl font-bold font-mono mt-2 ${accent}`}>{value}</div>
    </div>
  );
}
