import React, { useEffect, useState } from "react";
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
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

const empty = {
  vehicle_id: "",
  description: "",
  mechanic_id: "",
  status: "Pending",
};

export default function Complaints() {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [mechanics, setMechanics] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);

  const load = async () => {
    const [c, v, m] = await Promise.all([
      api.get("/complaints"),
      api.get("/vehicles"),
      api.get("/employees"),
    ]);
    setList(c.data);
    setVehicles(v.data);
    setMechanics(m.data);
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        mechanic_id: form.mechanic_id || null,
      };
      await api.post("/complaints", payload);
      toast.success("Complaint added");
      setOpen(false);
      setForm(empty);
      load();
    } catch {
      toast.error("Failed to save");
    }
  };

  const updateField = async (c, field, value) => {
    try {
      await api.put(`/complaints/${c.id}`, { [field]: value });
      load();
    } catch {
      toast.error("Update failed");
    }
  };

  const remove = async (c) => {
    if (!window.confirm("Delete complaint?")) return;
    try {
      await api.delete(`/complaints/${c.id}`);
      toast.success("Deleted");
      load();
    } catch {
      toast.error("Only admin can delete");
    }
  };

  return (
    <div data-testid="complaints-page">
      <PageHeader
        title="Complaints"
        subtitle="Service Queue"
        action={
          <Button
            onClick={() => {
              setForm(empty);
              setOpen(true);
            }}
            className="rounded-sm bg-orange-600 hover:bg-orange-700"
            data-testid="add-complaint-btn"
          >
            <Plus size={16} className="mr-2" /> New Complaint
          </Button>
        }
      />

      <div className="bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm" data-testid="complaints-table">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3 font-semibold">Vehicle</th>
              <th className="px-5 py-3 font-semibold">Description</th>
              <th className="px-5 py-3 font-semibold">Mechanic</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold w-12"></th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                  No complaints yet.
                </td>
              </tr>
            )}
            {list.map((c, i) => (
              <tr
                key={c.id}
                className={`${i % 2 ? "bg-slate-50/50" : "bg-white"}`}
                data-testid={`complaint-row-${c.id}`}
              >
                <td className="px-5 py-3 font-mono font-semibold text-slate-900">
                  {c.vehicle_number}
                </td>
                <td className="px-5 py-3 text-slate-700 max-w-md">
                  {c.description}
                </td>
                <td className="px-5 py-3">
                  <Select
                    value={c.mechanic_id || ""}
                    onValueChange={(v) => updateField(c, "mechanic_id", v)}
                  >
                    <SelectTrigger
                      className="rounded-sm h-8 w-40"
                      data-testid={`mechanic-select-${c.id}`}
                    >
                      <SelectValue placeholder="Assign" />
                    </SelectTrigger>
                    <SelectContent>
                      {mechanics.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className="px-5 py-3">
                  <Select
                    value={c.status}
                    onValueChange={(v) => updateField(c, "status", v)}
                  >
                    <SelectTrigger
                      className="rounded-sm h-8 w-36"
                      data-testid={`status-select-${c.id}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="In Progress">In Progress</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="mt-1">
                    <StatusBadge status={c.status} />
                  </div>
                </td>
                <td className="px-5 py-3">
                  {user?.role === "admin" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => remove(c)}
                      data-testid={`delete-complaint-${c.id}`}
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
        <DialogContent className="rounded-sm" data-testid="complaint-dialog">
          <DialogHeader>
            <DialogTitle>New Complaint</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-3">
            <div>
              <Label className="text-xs uppercase tracking-wider">Vehicle</Label>
              <Select
                value={form.vehicle_id}
                onValueChange={(v) => setForm({ ...form, vehicle_id: v })}
              >
                <SelectTrigger
                  className="rounded-sm"
                  data-testid="complaint-vehicle-select"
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
              <Label className="text-xs uppercase tracking-wider">
                Description
              </Label>
              <Input
                required
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="rounded-sm"
                data-testid="complaint-desc-input"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">
                Assign Mechanic (optional)
              </Label>
              <Select
                value={form.mechanic_id}
                onValueChange={(v) => setForm({ ...form, mechanic_id: v })}
              >
                <SelectTrigger
                  className="rounded-sm"
                  data-testid="complaint-mech-select"
                >
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  {mechanics.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name} · {m.designation}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                data-testid="complaint-save-btn"
                disabled={!form.vehicle_id}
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
