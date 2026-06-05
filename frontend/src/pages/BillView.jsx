import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Printer, MessageCircle, Plus } from "lucide-react";
import { toast } from "sonner";

const WORKSHOP = {
  name: "G. DEVA ANTHONI VEHICLES",
  tagline: "Tinkering · Painting · Body Building",
  address: "No.57, Bangalore Main Rd, Pennalur · 602105",
  phone: "9840922035 / 9626922035",
};

export default function BillView() {
  const { id } = useParams();
  const nav = useNavigate();
  const [bill, setBill] = useState(null);
  const [pay, setPay] = useState("");

  const load = () => api.get(`/bills/${id}`).then((r) => setBill(r.data));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!bill) return <div className="text-slate-500">Loading...</div>;

  const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
  const servicesTotal = bill.services.reduce(
    (s, x) => s + Number(x.charge),
    0
  );
  const partsTotal = bill.spare_parts.reduce(
    (s, x) => s + Number(x.qty) * Number(x.price),
    0
  );

  const addPayment = async () => {
    const amt = parseFloat(pay);
    if (!amt || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    try {
      await api.post(`/bills/${id}/pay`, { amount: amt });
      toast.success(`₹${amt} payment added`);
      setPay("");
      load();
    } catch {
      toast.error("Payment failed");
    }
  };

  const shareWhatsApp = () => {
    const phone = (bill.customer_phone || "").replace(/\D/g, "");
    const lines = [
      `*${WORKSHOP.name}*`,
      WORKSHOP.tagline,
      "",
      `Bill: *${bill.bill_number}*`,
      `Vehicle: ${bill.vehicle_number}`,
      `Date: ${bill.date}`,
      "",
      "Services:",
      ...bill.services.map((s) => `• ${s.name} — ${inr(s.charge)}`),
      "",
      "Spare Parts:",
      ...bill.spare_parts.map(
        (p) => `• ${p.name} x${p.qty} — ${inr(p.qty * p.price)}`
      ),
      "",
      `Labour: ${inr(bill.labour_charges)}`,
      `*Total: ${inr(bill.total_amount)}*`,
      `Paid: ${inr(bill.advance_amount)}`,
      `Pending: ${inr(bill.pending_amount)}`,
      "",
      WORKSHOP.address,
      WORKSHOP.phone,
    ];
    const msg = encodeURIComponent(lines.join("\n"));
    const url = phone
      ? `https://wa.me/91${phone}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
    window.open(url, "_blank");
  };

  return (
    <div data-testid="bill-view-page">
      <div className="flex items-center justify-between mb-4 no-print">
        <Button variant="ghost" onClick={() => nav(-1)} data-testid="bill-back-btn">
          <ArrowLeft size={16} className="mr-2" /> Back
        </Button>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="rounded-sm"
            onClick={() => window.print()}
            data-testid="print-bill-btn"
          >
            <Printer size={16} className="mr-2" /> Print / Save PDF
          </Button>
          <Button
            className="rounded-sm bg-emerald-600 hover:bg-emerald-700"
            onClick={shareWhatsApp}
            data-testid="whatsapp-bill-btn"
          >
            <MessageCircle size={16} className="mr-2" /> WhatsApp
          </Button>
        </div>
      </div>

      <div
        className="bg-white border border-slate-300 max-w-3xl mx-auto p-8 print-area"
        id="bill-print"
      >
        <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
          <div>
            <div className="text-2xl font-extrabold tracking-tight text-slate-900">
              {WORKSHOP.name}
            </div>
            <div className="text-xs uppercase tracking-[0.2em] text-orange-600 font-semibold mt-1">
              {WORKSHOP.tagline}
            </div>
            <div className="text-xs text-slate-600 mt-2 font-mono">
              {WORKSHOP.address}
              <br />
              {WORKSHOP.phone}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
              Bill
            </div>
            <div
              className="text-xl font-bold font-mono text-slate-900"
              data-testid="bill-number"
            >
              {bill.bill_number}
            </div>
            <div className="text-xs text-slate-600 mt-1 font-mono">{bill.date}</div>
            <div className="mt-2">
              <StatusBadge status={bill.payment_status} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
              Customer
            </div>
            <div className="font-semibold text-slate-900">
              {bill.customer_name}
            </div>
            <div className="text-slate-700 font-mono">{bill.customer_phone}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
              Vehicle
            </div>
            <div className="font-semibold font-mono text-slate-900">
              {bill.vehicle_number}
            </div>
          </div>
        </div>

        <table className="w-full mt-6 text-sm">
          <thead>
            <tr className="border-b border-slate-300 text-left text-[10px] uppercase tracking-wider text-slate-600">
              <th className="py-2 font-semibold">Description</th>
              <th className="py-2 font-semibold text-right w-16">Qty</th>
              <th className="py-2 font-semibold text-right w-24">Rate</th>
              <th className="py-2 font-semibold text-right w-28">Amount</th>
            </tr>
          </thead>
          <tbody>
            {bill.services.length > 0 && (
              <tr>
                <td colSpan={4} className="pt-3 text-[10px] uppercase tracking-wider text-orange-600 font-bold">
                  Services
                </td>
              </tr>
            )}
            {bill.services.map((s, i) => (
              <tr key={`s${i}`} className="border-b border-slate-100">
                <td className="py-2 text-slate-800">{s.name}</td>
                <td className="py-2 text-right font-mono">1</td>
                <td className="py-2 text-right font-mono">{inr(s.charge)}</td>
                <td className="py-2 text-right font-mono">{inr(s.charge)}</td>
              </tr>
            ))}
            {bill.spare_parts.length > 0 && (
              <tr>
                <td colSpan={4} className="pt-3 text-[10px] uppercase tracking-wider text-orange-600 font-bold">
                  Spare Parts
                </td>
              </tr>
            )}
            {bill.spare_parts.map((p, i) => (
              <tr key={`p${i}`} className="border-b border-slate-100">
                <td className="py-2 text-slate-800">{p.name}</td>
                <td className="py-2 text-right font-mono">{p.qty}</td>
                <td className="py-2 text-right font-mono">{inr(p.price)}</td>
                <td className="py-2 text-right font-mono">
                  {inr(p.qty * p.price)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end mt-4">
          <div className="w-72 text-sm">
            <div className="flex justify-between py-1">
              <span className="text-slate-600">Services subtotal</span>
              <span className="font-mono">{inr(servicesTotal)}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-600">Parts subtotal</span>
              <span className="font-mono">{inr(partsTotal)}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-600">Labour</span>
              <span className="font-mono">{inr(bill.labour_charges)}</span>
            </div>
            <div className="flex justify-between py-2 border-t-2 border-slate-900 mt-1 text-base font-bold">
              <span>Total</span>
              <span className="font-mono">{inr(bill.total_amount)}</span>
            </div>
            <div className="flex justify-between py-1 text-emerald-700">
              <span>Paid</span>
              <span className="font-mono">{inr(bill.advance_amount)}</span>
            </div>
            <div className="flex justify-between py-1 text-rose-700 font-bold">
              <span>Pending</span>
              <span className="font-mono">{inr(bill.pending_amount)}</span>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-4 border-t border-slate-200 text-[10px] uppercase tracking-wider text-slate-500 text-center">
          Thank you · Drive safe
        </div>
      </div>

      {bill.pending_amount > 0 && (
        <div className="mt-6 max-w-3xl mx-auto bg-white border border-slate-200 p-5 no-print">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-2">
            Record Payment
          </div>
          <div className="flex gap-2">
            <Input
              type="number"
              step="0.01"
              placeholder="Amount"
              value={pay}
              onChange={(e) => setPay(e.target.value)}
              className="rounded-sm font-mono max-w-xs"
              data-testid="payment-amount-input"
            />
            <Button
              onClick={addPayment}
              className="rounded-sm bg-orange-600 hover:bg-orange-700"
              data-testid="record-payment-btn"
            >
              <Plus size={16} className="mr-2" /> Add Payment
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
