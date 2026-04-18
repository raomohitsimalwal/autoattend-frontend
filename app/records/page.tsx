"use client";
import { useEffect, useState, useCallback } from "react";
import AppLayout from "@/components/AppLayout";
import { apiGetAttendance } from "@/lib/api";
import { AttendanceRecord } from "@/types";
import { Search, Download, RefreshCw, Loader2, Filter, CalendarDays, X } from "lucide-react";
import { format } from "date-fns";

export default function RecordsPage() {
  const [records, setRecords]   = useState<AttendanceRecord[]>([]);
  const [loading, setLoading]   = useState(true);
  const [dateFilter, setDate]   = useState(format(new Date(), "yyyy-MM-dd"));
  const [classFilter, setCls]   = useState("");
  const [sidFilter, setSid]     = useState("");
  const [search, setSearch]     = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (dateFilter)  params.date       = dateFilter;
      if (classFilter) params.class_name = classFilter;
      if (sidFilter)   params.student_id = sidFilter;
      const { data } = await apiGetAttendance(params);
      setRecords(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [dateFilter, classFilter, sidFilter]);

  useEffect(() => { load(); }, [load]);

  const filtered = records.filter((r) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      r.name.toLowerCase().includes(q) ||
      r.student_id.toLowerCase().includes(q) ||
      r.class_name.toLowerCase().includes(q)
    );
  });

  function clearFilters() {
    setDate("");
    setCls("");
    setSid("");
    setSearch("");
  }

  function exportCSV() {
    const header = ["Student ID", "Name", "Class", "Date", "Time", "Status"];
    const rows   = filtered.map((r) => [r.student_id, r.name, r.class_name, r.date, r.time, r.status]);
    const csv    = [header, ...rows].map((row) => row.join(",")).join("\n");
    const a      = document.createElement("a");
    a.href       = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download   = "attendance_" + (dateFilter || "all") + ".csv";
    a.click();
  }

  const hasFilters = dateFilter || classFilter || sidFilter || search;

  return (
    <AppLayout>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="page-header flex items-start justify-between">
          <div>
            <h1 className="page-title">Attendance Records</h1>
            <p className="page-subtitle">
              {loading ? "Loading…" : filtered.length + " record" + (filtered.length !== 1 ? "s" : "") + " found"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} className="btn-secondary">
              <RefreshCw className={"w-4 h-4 " + (loading ? "animate-spin" : "")} />
              Refresh
            </button>
            <button onClick={exportCSV} disabled={filtered.length === 0} className="btn-primary">
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="card p-4 mb-5">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-slate-500 shrink-0">
              <Filter className="w-3.5 h-3.5" />
              <span className="text-xs font-semibold uppercase tracking-wider">Filters</span>
            </div>

            <div className="flex items-center gap-2 bg-slate-800/60 border border-slate-700 rounded-xl px-3 py-2">
              <CalendarDays className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="date"
                className="bg-transparent text-slate-200 text-sm outline-none w-36"
                value={dateFilter}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <input
              className="input-sm w-28"
              placeholder="Class…"
              value={classFilter}
              onChange={(e) => setCls(e.target.value)}
            />
            <input
              className="input-sm w-32"
              placeholder="Student ID…"
              value={sidFilter}
              onChange={(e) => setSid(e.target.value)}
            />

            <div className="relative flex-1 min-w-[160px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                className="input-sm pl-8"
                placeholder="Search name or ID…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {hasFilters && (
              <button onClick={clearFilters} className="btn-ghost text-xs gap-1 py-2">
                <X className="w-3.5 h-3.5" />Clear
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="table-wrapper">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="table-head">
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Class</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array(6).fill(0).map((_, i) => (
                    <tr key={i} className="table-row">
                      {Array(6).fill(0).map((_, j) => (
                        <td key={j} className="table-cell">
                          <div className="skeleton h-4 rounded" style={{ width: j === 1 ? "120px" : "80px" }} />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-slate-500 text-sm">
                      <Search className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      No records found for the selected filters
                    </td>
                  </tr>
                ) : (
                  filtered.map((r, i) => (
                    <tr key={i} className="table-row">
                      <td className="table-cell font-mono text-xs text-slate-400">{r.student_id}</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
                            <span className="text-slate-300 font-bold text-xs">
                              {r.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <span className="text-slate-200 font-medium">{r.name}</span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className="badge-blue">{r.class_name}</span>
                      </td>
                      <td className="table-cell text-slate-400">{r.date}</td>
                      <td className="table-cell font-mono text-slate-400">{r.time}</td>
                      <td className="table-cell">
                        <span className={r.status === "present" ? "badge-present" : "badge-absent"}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!loading && filtered.length > 0 && (
            <div className="px-4 py-3 border-t border-slate-800 bg-slate-900/40">
              <p className="text-xs text-slate-500">
                Showing {filtered.length} of {records.length} total records
              </p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
