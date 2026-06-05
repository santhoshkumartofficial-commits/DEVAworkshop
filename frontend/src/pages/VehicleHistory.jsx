import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function VehicleHistory() {
  const { id } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get(`/vehicles/${id}/history`).then((r) => setData(r.data));
  }, [id]);

  if (!data) return <div className="text-slate-500">Loading...</div>;
  const { vehicle, complaints, bills } = data;

  return (
    <div data-testid="vehicle-history-page">
      <Button
        variant="ghost"
        className="mb-2"
        onClick={() => nav(-1)}
        data-testid="back-btn"
      >
        <ArrowLeft size={16} className="mr-2" /> Back
      </Button>
      <PageHeader
        title={vehicle.vehicle_number}
        subtitle={`${vehicle.vehicle_type} · ${vehicle.customer_name}`}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="bg-white border border-slate-200 p-5">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-3">
            Vehicle Details
          </div>
          <dl className="text-sm space-y-2">
            <div className="flex justify-between">
              <dt className="text-slate-500">Customer</dt>
              <dd className="font-medium text-slate-900">{vehicle.customer_name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Phone</dt>
              <dd className="font-mono text-slate-900">{vehicle.phone}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Type</dt>
              <dd className="text-slate-900">{vehicle.vehicle_type}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Entry Date</dt>
              <dd className="font-mono text-slate-900">{vehicle.date}</dd>
            </div>
            <div className="pt-2 border-t border-slate-100">
              <dt className="text-slate-500 mb-1">Initial Complaint</dt>
              <dd className="text-slate-800">
                {vehicle.complaint_details || "—"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="bg-white border border-slate-200 p-5 lg:col-span-2">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-3">
            Complaints ({complaints.length})
          </div>
          {complaints.length === 0 ? (
            <div className="text-sm text-slate-500">No complaints logged.</div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {complaints.map((c) => (
                <li
                  key={c.id}
                  className="py-3 flex items-start justify-between gap-4"
                  data-testid={`history-complaint-${c.id}`}
                >
                  <div className="min-w-0">
                    <div className="text-sm text-slate-900">{c.description}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Mechanic: {c.mechanic_name || "—"} ·{" "}
                      {new Date(c.created_at).toLocaleDateString("en-IN")}
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-slate-200 p-5 lg:col-span-3">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-3">
            Bills ({bills.length})
          </div>
          {bills.length === 0 ? (
            <div className="text-sm text-slate-500">No bills yet.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2">Bill No.</th>
                  <th className="py-2">Date</th>
                  <th className="py-2 text-right">Total</th>
                  <th className="py-2 text-right">Paid</th>
                  <th className="py-2 text-right">Pending</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {bills.map((b) => (
                  <tr
                    key={b.id}
                    className="border-t border-slate-100"
                    data-testid={`history-bill-${b.id}`}
                  >
                    <td className="py-2 font-mono">{b.bill_number}</td>
                    <td className="py-2 font-mono">{b.date}</td>
                    <td className="py-2 text-right font-mono">
                      ₹{Number(b.total_amount).toLocaleString("en-IN")}
                    </td>
                    <td className="py-2 text-right font-mono">
                      ₹{Number(b.advance_amount).toLocaleString("en-IN")}
                    </td>
                    <td className="py-2 text-right font-mono">
                      ₹{Number(b.pending_amount).toLocaleString("en-IN")}
                    </td>
                    <td className="py-2">
                      <StatusBadge status={b.payment_status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
