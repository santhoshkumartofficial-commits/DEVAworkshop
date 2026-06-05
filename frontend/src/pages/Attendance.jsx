import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const STATUSES = ["Present", "Absent", "Half-Day"];

export default function Attendance() {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [employees, setEmployees] = useState([]);
  const [records, setRecords] = useState({}); // emp_id -> status

  const load = async () => {
    const [emp, att] = await Promise.all([
      api.get("/employees"),
      api.get(`/attendance?date=${date}`),
    ]);
    setEmployees(emp.data);
    const r = {};
    att.data.forEach((a) => (r[a.employee_id] = a.status));
    setRecords(r);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const mark = async (emp_id, status) => {
    try {
      await api.post("/attendance", { employee_id: emp_id, date, status });
      setRecords({ ...records, [emp_id]: status });
      toast.success(`Marked ${status}`);
    } catch {
      toast.error("Failed");
    }
  };

  return (
    <div data-testid="attendance-page">
      <PageHeader title="Attendance" subtitle="Daily Roster" />

      <div className="bg-white border border-slate-200 p-5 mb-4 flex items-end gap-4">
        <div>
          <Label className="text-xs uppercase tracking-wider">Date</Label>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-sm font-mono w-44"
            data-testid="attendance-date"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3 font-semibold">Employee</th>
              <th className="px-5 py-3 font-semibold">Designation</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold">Mark</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((e, i) => (
              <tr
                key={e.id}
                className={`${i % 2 ? "bg-slate-50/50" : "bg-white"}`}
              >
                <td className="px-5 py-3 font-medium text-slate-900">{e.name}</td>
                <td className="px-5 py-3 text-slate-700">{e.designation}</td>
                <td className="px-5 py-3">
                  {records[e.id] ? (
                    <StatusBadge status={records[e.id]} />
                  ) : (
                    <span className="text-slate-400 text-xs">Not marked</span>
                  )}
                </td>
                <td className="px-5 py-3">
                  <div className="flex gap-2">
                    {STATUSES.map((s) => (
                      <Button
                        key={s}
                        size="sm"
                        variant={records[e.id] === s ? "default" : "outline"}
                        onClick={() => mark(e.id, s)}
                        className={`rounded-sm text-xs ${
                          records[e.id] === s
                            ? "bg-slate-900 hover:bg-slate-800 text-white"
                            : ""
                        }`}
                        data-testid={`mark-${s}-${e.id}`}
                      >
                        {s}
                      </Button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
