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
import { Plus, Trash2, Eye, Search } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

const empty = {
  vehicle_number: "",
  customer_name: "",
  phone: "",
  vehicle_type: "Leyland",
  complaint_details: "",
  date: new Date().toISOString().slice(0, 10),
};

export default function Vehicles() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [list, setList] = useState([]);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);

  const load = (q = "") =>
    api
      .get("/vehicles", { params: q ? { search: q } : {} })
      .then((r) => setList(r.data));

  useEffect(() => {
    load();
  }, []);

  const onSearch = (e) => {
    e.preventDefault();
    load(search.trim());
  };

  const openNew = () => {
    setForm(empty);
    setOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.post("/vehicles", form);
      toast.success("Vehicle added");
      setOpen(false);
      load(search.trim());
    } catch {
      toast.error("Failed to save");
    }
  };

  const remove = async (v) => {
    if (!window.confirm(`Delete vehicle ${v.vehicle_number}?`)) return;
    try {
      await api.delete(`/vehicles/${v.id}`);
      toast.success("Deleted");
      load(search.trim());
    } catch {
      toast.error("Only admin can delete");
    }
  };

  return (
    <div data-testid="vehicles-page">
      <PageHeader
        title="Vehicles"
        subtitle="Service Records"
        action={
          <Button
            onClick={openNew}
            className="rounded-sm bg-orange-600 hover:bg-orange-700"
            data-testid="add-vehicle-btn"
          >
            <Plus size={16} className="mr-2" /> Add Vehicle
          </Button>
        }
      />

      <form onSubmit={onSearch} className="mb-4 flex gap-2 max-w-md">
        <Input
          placeholder="Search vehicle no. / customer / phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-sm"
          data-testid="vehicle-search-input"
        />
        <Button
          type="submit"
          variant="outline"
          className="rounded-sm"
          data-testid="vehicle-search-btn"
        >
          <Search size={16} />
        </Button>
      </form>

      <div className="bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm" data-testid="vehicles-table">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3 font-semibold">Vehicle No.</th>
              <th className="px-5 py-3 font-semibold">Customer</th>
              <th className="px-5 py-3 font-semibold">Phone</th>
              <th className="px-5 py-3 font-semibold">Type</th>
              <th className="px-5 py-3 font-semibold">Date</th>
              <th className="px-5 py-3 font-semibold w-32">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                  No vehicles found.
                </td>
              </tr>
            )}
            {list.map((v, i) => (
              <tr
                key={v.id}
                className={`${i % 2 ? "bg-slate-50/50" : "bg-white"} hover:bg-slate-100`}
              >
                <td className="px-5 py-3 font-mono font-semibold text-slate-900">
                  {v.vehicle_number}
                </td>
                <td className="px-5 py-3 text-slate-700">{v.customer_name}</td>
                <td className="px-5 py-3 font-mono text-slate-700">{v.phone}</td>
                <td className="px-5 py-3 text-slate-700">{v.vehicle_type}</td>
                <td className="px-5 py-3 font-mono text-slate-700">{v.date}</td>
                <td className="px-5 py-3">
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => nav(`/vehicles/${v.id}`)}
                      data-testid={`view-vehicle-${v.id}`}
                    >
                      <Eye size={14} />
                    </Button>
                    {user?.role === "admin" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => remove(v)}
                        data-testid={`delete-vehicle-${v.id}`}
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
        <DialogContent className="rounded-sm" data-testid="vehicle-dialog">
          <DialogHeader>
            <DialogTitle>Add Vehicle</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-3">
            <div>
              <Label className="text-xs uppercase tracking-wider">
                Vehicle Number
              </Label>
              <Input
                required
                value={form.vehicle_number}
                onChange={(e) =>
                  setForm({ ...form, vehicle_number: e.target.value.toUpperCase() })
                }
                className="rounded-sm font-mono"
                data-testid="veh-number-input"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Customer</Label>
              <Input
                required
                value={form.customer_name}
                onChange={(e) =>
                  setForm({ ...form, customer_name: e.target.value })
                }
                className="rounded-sm"
                data-testid="veh-customer-input"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Phone</Label>
              <Input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="rounded-sm font-mono"
                data-testid="veh-phone-input"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Type</Label>
              <Select
                value={form.vehicle_type}
                onValueChange={(v) => setForm({ ...form, vehicle_type: v })}
              >
                <SelectTrigger className="rounded-sm" data-testid="veh-type-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Leyland">Leyland</SelectItem>
                  <SelectItem value="Tata">Tata</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">
                Complaint
              </Label>
              <Input
                value={form.complaint_details}
                onChange={(e) =>
                  setForm({ ...form, complaint_details: e.target.value })
                }
                className="rounded-sm"
                data-testid="veh-complaint-input"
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
                data-testid="veh-date-input"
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
                data-testid="veh-save-btn"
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
