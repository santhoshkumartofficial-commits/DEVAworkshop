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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

const TYPES = ["Fuel", "Salary", "Spare Purchase", "Workshop", "Electricity"];
const empty = {
  type: "Fuel",
  amount: "",
  description: "",
  date: new Date().toISOString().slice(0, 10),
};

export default function Expenses() {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);

  const load = () => api.get("/expenses").then((r) => setList(r.data));
  useEffect(() => {
    load();
  }, []);

  const total = list.reduce((s, e) => s + Number(e.amount), 0);

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.post("/expenses", { ...form, amount: parseFloat(form.amount) });
      toast.success("Expense added");
      setOpen(false);
      setForm(empty);
      load();
    } catch {
      toast.error("Save failed");
    }
  };

  const remove = async (e) => {
    if (!window.confirm("Delete expense?")) return;
    try {
      await api.delete(`/expenses/${e.id}`);
      toast.success("Deleted");
      load();
    } catch {
      toast.error("Only admin can delete");
    }
  };

  return (
    <div data-testid="expenses-page">
      <PageHeader
        title="Expenses"
        subtitle="Outflow Tracker"
        action={
          <Button
            onClick={() => {
              setForm(empty);
              setOpen(true);
            }}
            className="rounded-sm bg-orange-600 hover:bg-orange-700"
            data-testid="add-expense-btn"
          >
            <Plus size={16} className="mr-2" /> Add Expense
          </Button>
        }
      />

      <div className="mb-4 bg-slate-900 text-white p-5 inline-block">
        <div className="text-[10px] uppercase tracking-[0.18em] text-orange-400 font-semibold">
          Total Logged
        </div>
        <div
          className="text-3xl font-bold font-mono mt-1"
          data-testid="expenses-total"
        >
          ₹{total.toLocaleString("en-IN")}
        </div>
      </div>

      <div className="bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm" data-testid="expenses-table">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3 font-semibold">Date</th>
              <th className="px-5 py-3 font-semibold">Type</th>
              <th className="px-5 py-3 font-semibold">Description</th>
              <th className="px-5 py-3 font-semibold text-right">Amount</th>
              <th className="px-5 py-3 font-semibold w-16"></th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                  No expenses yet.
                </td>
              </tr>
            )}
            {list.map((e, i) => (
              <tr
                key={e.id}
                className={`${i % 2 ? "bg-slate-50/50" : "bg-white"}`}
              >
                <td className="px-5 py-3 font-mono text-slate-700">{e.date}</td>
                <td className="px-5 py-3 text-slate-900 font-medium">{e.type}</td>
                <td className="px-5 py-3 text-slate-700">{e.description}</td>
                <td className="px-5 py-3 text-right font-mono text-slate-900">
                  ₹{Number(e.amount).toLocaleString("en-IN")}
                </td>
                <td className="px-5 py-3">
                  {user?.role === "admin" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => remove(e)}
                      data-testid={`delete-expense-${e.id}`}
                    >
                      <Trash2 size={14} className="text-rose-600" />
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-sm" data-testid="expense-dialog">
          <DialogHeader>
            <DialogTitle>Add Expense</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-3">
            <div>
              <Label className="text-xs uppercase tracking-wider">Type</Label>
              <Select
                value={form.type}
                onValueChange={(v) => setForm({ ...form, type: v })}
              >
                <SelectTrigger
                  className="rounded-sm"
                  data-testid="expense-type-select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Amount (₹)</Label>
              <Input
                required
                type="number"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="rounded-sm font-mono"
                data-testid="expense-amount-input"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Description</Label>
              <Input
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="rounded-sm"
                data-testid="expense-desc-input"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Date</Label>
              <Input
                required
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="rounded-sm font-mono"
                data-testid="expense-date-input"
              />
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
                data-testid="expense-save-btn"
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
