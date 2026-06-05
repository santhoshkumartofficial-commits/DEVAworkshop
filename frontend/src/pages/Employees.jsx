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

const empty = { name: "", phone: "", designation: "", salary: "" };

export default function Employees() {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);

  const load = () => api.get("/employees").then((r) => setList(r.data));
  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setForm(empty);
    setEditing(null);
    setOpen(true);
  };
  const openEdit = (emp) => {
    setForm({
      name: emp.name,
      phone: emp.phone,
      designation: emp.designation,
      salary: emp.salary,
    });
    setEditing(emp);
    setOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    const payload = { ...form, salary: parseFloat(form.salary) };
    try {
      if (editing) {
        await api.put(`/employees/${editing.id}`, payload);
        toast.success("Employee updated");
      } else {
        await api.post("/employees", payload);
        toast.success("Employee added");
      }
      setOpen(false);
      load();
    } catch (err) {
      toast.error("Failed to save");
    }
  };

  const remove = async (emp) => {
    if (!window.confirm(`Delete ${emp.name}?`)) return;
    try {
      await api.delete(`/employees/${emp.id}`);
      toast.success("Deleted");
      load();
    } catch {
      toast.error("Only admin can delete");
    }
  };

  return (
    <div data-testid="employees-page">
      <PageHeader
        title="Employees"
        subtitle="Workforce"
        action={
          <Button
            onClick={openNew}
            className="rounded-sm bg-orange-600 hover:bg-orange-700"
            data-testid="add-employee-btn"
          >
            <Plus size={16} className="mr-2" /> Add Employee
          </Button>
        }
      />

      <div className="bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm" data-testid="employees-table">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3 font-semibold">Name</th>
              <th className="px-5 py-3 font-semibold">Phone</th>
              <th className="px-5 py-3 font-semibold">Designation</th>
              <th className="px-5 py-3 font-semibold text-right">Salary</th>
              <th className="px-5 py-3 font-semibold w-32">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                  No employees yet.
                </td>
              </tr>
            )}
            {list.map((e, i) => (
              <tr
                key={e.id}
                className={`${i % 2 ? "bg-slate-50/50" : "bg-white"} hover:bg-slate-100`}
              >
                <td className="px-5 py-3 font-medium text-slate-900">{e.name}</td>
                <td className="px-5 py-3 font-mono text-slate-700">{e.phone}</td>
                <td className="px-5 py-3 text-slate-700">{e.designation}</td>
                <td className="px-5 py-3 text-right font-mono text-slate-900">
                  ₹{Number(e.salary).toLocaleString("en-IN")}
                </td>
                <td className="px-5 py-3">
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEdit(e)}
                      data-testid={`edit-emp-${e.id}`}
                    >
                      <Pencil size={14} />
                    </Button>
                    {user?.role === "admin" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => remove(e)}
                        data-testid={`delete-emp-${e.id}`}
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
        <DialogContent className="rounded-sm" data-testid="employee-dialog">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Employee" : "Add Employee"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-3">
            <div>
              <Label className="text-xs uppercase tracking-wider">Name</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="rounded-sm"
                data-testid="emp-name-input"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Phone</Label>
              <Input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="rounded-sm font-mono"
                data-testid="emp-phone-input"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">
                Designation
              </Label>
              <Input
                required
                value={form.designation}
                onChange={(e) =>
                  setForm({ ...form, designation: e.target.value })
                }
                className="rounded-sm"
                data-testid="emp-designation-input"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Salary (₹)</Label>
              <Input
                required
                type="number"
                step="0.01"
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: e.target.value })}
                className="rounded-sm font-mono"
                data-testid="emp-salary-input"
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
                data-testid="emp-save-btn"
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
