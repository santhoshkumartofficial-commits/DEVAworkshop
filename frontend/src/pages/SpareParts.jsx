import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import PageHeader from "@/components/PageHeader";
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
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

const empty = { name: "", quantity: 0, price: 0, vendor_name: "" };

export default function SpareParts() {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);

  const load = () => api.get("/spare-parts").then((r) => setList(r.data));
  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setForm(empty);
    setEditing(null);
    setOpen(true);
  };
  const openEdit = (p) => {
    setForm({
      name: p.name,
      quantity: p.quantity,
      price: p.price,
      vendor_name: p.vendor_name,
    });
    setEditing(p);
    setOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      quantity: parseInt(form.quantity, 10),
      price: parseFloat(form.price),
    };
    try {
      if (editing) {
        await api.put(`/spare-parts/${editing.id}`, payload);
        toast.success("Part updated");
      } else {
        await api.post("/spare-parts", payload);
        toast.success("Part added");
      }
      setOpen(false);
      load();
    } catch {
      toast.error("Save failed");
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete ${p.name}?`)) return;
    try {
      await api.delete(`/spare-parts/${p.id}`);
      toast.success("Deleted");
      load();
    } catch {
      toast.error("Only admin can delete");
    }
  };

  return (
    <div data-testid="spare-parts-page">
      <PageHeader
        title="Spare Parts"
        subtitle="Stock & Pricing"
        action={
          <Button
            onClick={openNew}
            className="rounded-sm bg-orange-600 hover:bg-orange-700"
            data-testid="add-part-btn"
          >
            <Plus size={16} className="mr-2" /> Add Part
          </Button>
        }
      />

      <div className="bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm" data-testid="parts-table">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3 font-semibold">Part Name</th>
              <th className="px-5 py-3 font-semibold">Vendor</th>
              <th className="px-5 py-3 font-semibold text-right">Stock</th>
              <th className="px-5 py-3 font-semibold text-right">Price</th>
              <th className="px-5 py-3 font-semibold w-32">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                  No parts yet.
                </td>
              </tr>
            )}
            {list.map((p, i) => (
              <tr
                key={p.id}
                className={`${i % 2 ? "bg-slate-50/50" : "bg-white"} hover:bg-slate-100`}
              >
                <td className="px-5 py-3 font-medium text-slate-900">{p.name}</td>
                <td className="px-5 py-3 text-slate-700">{p.vendor_name}</td>
                <td
                  className={`px-5 py-3 text-right font-mono font-semibold ${
                    p.quantity <= 5 ? "text-rose-600" : "text-slate-900"
                  }`}
                >
                  {p.quantity}
                </td>
                <td className="px-5 py-3 text-right font-mono text-slate-900">
                  ₹{Number(p.price).toLocaleString("en-IN")}
                </td>
                <td className="px-5 py-3">
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEdit(p)}
                      data-testid={`edit-part-${p.id}`}
                    >
                      <Pencil size={14} />
                    </Button>
                    {user?.role === "admin" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => remove(p)}
                        data-testid={`delete-part-${p.id}`}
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
        <DialogContent className="rounded-sm" data-testid="part-dialog">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Part" : "Add Part"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-3">
            <div>
              <Label className="text-xs uppercase tracking-wider">Name</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="rounded-sm"
                data-testid="part-name-input"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Vendor</Label>
              <Input
                required
                value={form.vendor_name}
                onChange={(e) =>
                  setForm({ ...form, vendor_name: e.target.value })
                }
                className="rounded-sm"
                data-testid="part-vendor-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs uppercase tracking-wider">
                  Quantity
                </Label>
                <Input
                  required
                  type="number"
                  value={form.quantity}
                  onChange={(e) =>
                    setForm({ ...form, quantity: e.target.value })
                  }
                  className="rounded-sm font-mono"
                  data-testid="part-qty-input"
                />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">
                  Price (₹)
                </Label>
                <Input
                  required
                  type="number"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="rounded-sm font-mono"
                  data-testid="part-price-input"
                />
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
                data-testid="part-save-btn"
              >
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
