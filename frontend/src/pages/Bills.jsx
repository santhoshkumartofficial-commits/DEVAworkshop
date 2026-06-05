import React, { useEffect, useState, useMemo } from "react";
import api from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Eye, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

const today = () => new Date().toISOString().slice(0, 10);

const emptyForm = () => ({
  vehicle_id: "",
  vehicle_number: "",
  customer_name: "",
  customer_phone: "",
  services: [],
  spare_parts: [],
  labour_charges: 0,
  advance_amount: 0,
  date: today(),
});

export default function Bills() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [list, setList] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [parts, setParts] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm());

  const load = async () => {
    const [b, v, p] = await Promise.all([
      api.get("/bills"),
      api.get("/vehicles"),
      api.get("/spare-parts"),
    ]);
    setList(b.data);
    setVehicles(v.data);
    setParts(p.data);
  };

  useEffect(() => {
    load();
  }, []);

  const total = useMemo(() => {
    const s = form.services.reduce((a, x) => a + Number(x.charge || 0), 0);
    const p = form.spare_parts.reduce(
      (a, x) => a + Number(x.qty || 0) * Number(x.price || 0),
      0
    );
    return s + p + Number(form.labour_charges || 0);
  }, [form]);

  const pending = Math.max(total - Number(form.advance_amount || 0), 0);

  const setVehicle = (id) => {
    const v = vehicles.find((x) => x.id === id);
    if (!v) return;
    setForm((f) => ({
      ...f,
      vehicle_id: v.id,
      vehicle_number: v.vehicle_number,
      customer_name: v.customer_name,
      customer_phone: v.phone,
    }));
  };

  const addService = () =>
    setForm((f) => ({
      ...f,
      services: [...f.services, { name: "", charge: 0 }],
    }));
  const updateService = (i, key, val) =>
    setForm((f) => {
      const s = [...f.services];
      s[i] = { ...s[i], [key]: val };
      return { ...f, services: s };
    });
  const removeService = (i) =>
    setForm((f) => ({
      ...f,
      services: f.services.filter((_, idx) => idx !== i),
    }));

  const addPart = () =>
    setForm((f) => ({
      ...f,
      spare_parts: [...f.spare_parts, { name: "", qty: 1, price: 0 }],
    }));
  const updatePart = (i, key, val) =>
    setForm((f) => {
      const sp = [...f.spare_parts];
      sp[i] = { ...sp[i], [key]: val };
      if (key === "name") {
        const part = parts.find((p) => p.name === val);
        if (part) sp[i].price = part.price;
      }
      return { ...f, spare_parts: sp };
    });
  const removePart = (i) =>
    setForm((f) => ({
      ...f,
      spare_parts: f.spare_parts.filter((_, idx) => idx !== i),
    }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.vehicle_number) {
      toast.error("Select a vehicle");
      return;
    }
    try {
      const payload = {
        ...form,
        labour_charges: parseFloat(form.labour_charges) || 0,
        advance_amount: parseFloat(form.advance_amount) || 0,
        services: form.services.map((s) => ({
          name: s.name,
          charge: parseFloat(s.charge) || 0,
        })),
        spare_parts: form.spare_parts.map((p) => ({
          name: p.name,
          qty: parseInt(p.qty, 10) || 0,
          price: parseFloat(p.price) || 0,
        })),
      };
      const res = await api.post("/bills", payload);
      toast.success(`Bill ${res.data.bill_number} created`);
      setOpen(false);
      setForm(emptyForm());
      load();
      nav(`/bills/${res.data.id}`);
    } catch {
      toast.error("Failed to create bill");
    }
  };

  const remove = async (b) => {
    if (!window.confirm(`Delete bill ${b.bill_number}?`)) return;
    try {
      await api.delete(`/bills/${b.id}`);
      toast.success("Deleted");
      load();
    } catch {
      toast.error("Only admin can delete");
    }
  };

  return (
    <div data-testid="bills-page">
      <PageHeader
        title="Bills"
        subtitle="Invoices & Payments"
        action={
          <Button
            onClick={() => {
              setForm(emptyForm());
              setOpen(true);
            }}
            className="rounded-sm bg-orange-600 hover:bg-orange-700"
            data-testid="add-bill-btn"
          >
            <Plus size={16} className="mr-2" /> New Bill
          </Button>
        }
      />

      <div className="bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm" data-testid="bills-table">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3 font-semibold">Bill No.</th>
              <th className="px-5 py-3 font-semibold">Vehicle</th>
              <th className="px-5 py-3 font-semibold">Customer</th>
              <th className="px-5 py-3 font-semibold">Date</th>
              <th className="px-5 py-3 font-semibold text-right">Total</th>
              <th className="px-5 py-3 font-semibold text-right">Pending</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold w-24"></th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && (
              <tr>
                <td colSpan={8} className="px-5 py-8 text-center text-slate-500">
                  No bills yet.
                </td>
              </tr>
            )}
            {list.map((b, i) => (
              <tr
                key={b.id}
                className={`${i % 2 ? "bg-slate-50/50" : "bg-white"} hover:bg-slate-100`}
                data-testid={`bill-row-${b.id}`}
              >
                <td className="px-5 py-3 font-mono font-semibold text-slate-900">
                  {b.bill_number}
                </td>
                <td className="px-5 py-3 font-mono text-slate-700">
                  {b.vehicle_number}
                </td>
                <td className="px-5 py-3 text-slate-700">{b.customer_name}</td>
                <td className="px-5 py-3 font-mono text-slate-700">{b.date}</td>
                <td className="px-5 py-3 text-right font-mono text-slate-900">
                  ₹{Number(b.total_amount).toLocaleString("en-IN")}
                </td>
                <td className="px-5 py-3 text-right font-mono text-rose-700">
                  ₹{Number(b.pending_amount).toLocaleString("en-IN")}
                </td>
                <td className="px-5 py-3">
                  <StatusBadge status={b.payment_status} />
                </td>
                <td className="px-5 py-3">
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => nav(`/bills/${b.id}`)}
                      data-testid={`view-bill-${b.id}`}
                    >
                      <Eye size={14} />
                    </Button>
                    {user?.role === "admin" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => remove(b)}
                        data-testid={`delete-bill-${b.id}`}
                      >
                        <Trash2 size={14} className="text-rose-600" />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="rounded-sm max-w-3xl max-h-[90vh] overflow-y-auto"
          data-testid="bill-dialog"
        >
          <DialogHeader>
            <DialogTitle>Create Bill</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs uppercase tracking-wider">
                  Vehicle
                </Label>
                <Select value={form.vehicle_id} onValueChange={setVehicle}>
                  <SelectTrigger
                    className="rounded-sm"
                    data-testid="bill-vehicle-select"
                  >
                    <SelectValue placeholder="Select vehicle" />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.vehicle_number} · {v.customer_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">Date</Label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="rounded-sm font-mono"
                  data-testid="bill-date-input"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs uppercase tracking-wider">
                  Services
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="rounded-sm"
                  onClick={addService}
                  data-testid="add-service-btn"
                >
                  <Plus size={12} className="mr-1" /> Service
                </Button>
              </div>
              {form.services.map((s, i) => (
                <div key={i} className="flex gap-2 mb-2">
                  <Input
                    placeholder="Service name"
                    value={s.name}
                    onChange={(e) => updateService(i, "name", e.target.value)}
                    className="rounded-sm"
                    data-testid={`service-name-${i}`}
                  />
                  <Input
                    placeholder="Charge"
                    type="number"
                    step="0.01"
                    value={s.charge}
                    onChange={(e) => updateService(i, "charge", e.target.value)}
                    className="rounded-sm font-mono w-32"
                    data-testid={`service-charge-${i}`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeService(i)}
                  >
                    <X size={14} />
                  </Button>
                </div>
              ))}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs uppercase tracking-wider">
                  Spare Parts
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="rounded-sm"
                  onClick={addPart}
                  data-testid="add-bill-part-btn"
                >
                  <Plus size={12} className="mr-1" /> Part
                </Button>
              </div>
              {form.spare_parts.map((p, i) => (
                <div key={i} className="flex gap-2 mb-2">
                  <Select
                    value={p.name}
                    onValueChange={(v) => updatePart(i, "name", v)}
                  >
                    <SelectTrigger
                      className="rounded-sm flex-1"
                      data-testid={`bill-part-name-${i}`}
                    >
                      <SelectValue placeholder="Select part" />
                    </SelectTrigger>
                    <SelectContent>
                      {parts.map((pp) => (
                        <SelectItem key={pp.id} value={pp.name}>
                          {pp.name} · ₹{pp.price} · stock {pp.quantity}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    value={p.qty}
                    onChange={(e) => updatePart(i, "qty", e.target.value)}
                    className="rounded-sm font-mono w-20"
                    data-testid={`bill-part-qty-${i}`}
                  />
                  <Input
                    type="number"
                    step="0.01"
                    value={p.price}
                    onChange={(e) => updatePart(i, "price", e.target.value)}
                    className="rounded-sm font-mono w-28"
                    data-testid={`bill-part-price-${i}`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removePart(i)}
                  >
                    <X size={14} />
                  </Button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs uppercase tracking-wider">
                  Labour Charges
                </Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.labour_charges}
                  onChange={(e) =>
                    setForm({ ...form, labour_charges: e.target.value })
                  }
                  className="rounded-sm font-mono"
                  data-testid="bill-labour-input"
                />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">
                  Advance Paid
                </Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.advance_amount}
                  onChange={(e) =>
                    setForm({ ...form, advance_amount: e.target.value })
                  }
                  className="rounded-sm font-mono"
                  data-testid="bill-advance-input"
                />
              </div>
            </div>

            <div className="bg-slate-900 text-white p-4 grid grid-cols-3 gap-4">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Total
                </div>
                <div
                  className="text-xl font-mono font-bold"
                  data-testid="bill-total"
                >
                  ₹{total.toLocaleString("en-IN")}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Advance
                </div>
                <div className="text-xl font-mono font-bold text-emerald-300">
                  ₹{Number(form.advance_amount || 0).toLocaleString("en-IN")}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Pending
                </div>
                <div
                  className="text-xl font-mono font-bold text-orange-300"
                  data-testid="bill-pending"
                >
                  ₹{pending.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="rounded-sm"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-sm bg-orange-600 hover:bg-orange-700"
                data-testid="bill-save-btn"
              >
                Save Bill
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
