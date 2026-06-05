import React from "react";

const colorMap = {
  Pending: "bg-amber-100 text-amber-800 border-amber-200",
  "In Progress": "bg-blue-100 text-blue-800 border-blue-200",
  Completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Paid: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Partial: "bg-amber-100 text-amber-800 border-amber-200",
  Unpaid: "bg-rose-100 text-rose-800 border-rose-200",
  Present: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Absent: "bg-rose-100 text-rose-800 border-rose-200",
  "Half-Day": "bg-amber-100 text-amber-800 border-amber-200",
};

export default function StatusBadge({ status }) {
  const cls = colorMap[status] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-sm border text-[10px] uppercase tracking-wider font-bold ${cls}`}
    >
      {status}
    </span>
  );
}
