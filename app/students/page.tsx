"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/AppLayout";
import { apiGetStudents, apiDeleteStudent } from "@/lib/api";
import { Student } from "@/types";
import { Users, Trash2, Loader2, UserPlus, Search, AlertCircle } from "lucide-react";
import Link from "next/link";
import { format, parseISO } from "date-fns";

export default function StudentsPage() {
  const [students, setStudents]   = useState<Student[]>([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState("");
  const [deletingId, setDeleting] = useState<string | null>(null);
  const [error, setError]         = useState("");

  async function loadStudents() {
    setLoading(true);
    setError("");
    try {
      const { data } = await apiGetStudents();
      setStudents(data);
    } catch {
      setError("Failed to load students.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadStudents(); }, []);

  async function handleDelete(id: string, name: string) {
    if (!confirm("Delete student \"" + name + "\" (" + id + ")?\nThis cannot be undone.")) return;
    setDeleting(id);
    try {
      await apiDeleteStudent(id);
      setStudents((prev) => prev.filter((s) => s.student_id !== id));
    } catch {
      setError("Failed to delete student. Please try again.");
    } finally {
      setDeleting(null);
    }
  }

  const filtered = students.filter((s) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.student_id.toLowerCase().includes(q) ||
      s.class_name.toLowerCase().includes(q)
    );
  });

  const classGroups = filtered.reduce<Record<string, number>>((acc, s) => {
    acc[s.class_name] = (acc[s.class_name] || 0) + 1;
    return acc;
  }, {});

  return (
    <AppLayout>
      <div className="p-6 lg:p-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="page-header flex items-start justify-between">
          <div>
            <h1 className="page-title">Students</h1>
            <p className="page-subtitle">
              {students.length} registered &middot; {Object.keys(classGroups).length} classes
            </p>
          </div>
          <Link href="/register-student" className="btn-primary">
            <UserPlus className="w-4 h-4" />
            Register Student
          </Link>
        </div>

        {error && (
          <div className="alert-error mb-5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Search */}
        <div className="relative mb-5">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            className="input pl-10"
            placeholder="Search by name, student ID, or class…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Class summary pills */}
        {!loading && Object.keys(classGroups).length > 0 && (
          <div className="flex flex-wrap gap-2 mb-5">
            {Object.entries(classGroups).map(([cls, count]) => (
              <button
                key={cls}
                onClick={() => setSearch(cls)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 hover:border-slate-600 text-xs font-medium text-slate-300 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                {cls}
                <span className="bg-slate-700 px-1.5 py-0.5 rounded-md text-slate-400">{count}</span>
              </button>
            ))}
            {search && (
              <button onClick={() => setSearch("")} className="px-3 py-1.5 rounded-xl bg-slate-800/50 border border-dashed border-slate-700 text-xs text-slate-500 hover:text-slate-300 transition-colors">
                Clear filter
              </button>
            )}
          </div>
        )}

        {/* Table */}
        <div className="table-wrapper">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="table-head">
                  <th>Student</th>
                  <th>ID</th>
                  <th>Class</th>
                  <th>Email</th>
                  <th>Registered</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array(5).fill(0).map((_, i) => (
                    <tr key={i} className="table-row">
                      <td className="table-cell">
                        <div className="flex items-center gap-3">
                          <div className="skeleton w-9 h-9 rounded-xl" />
                          <div className="skeleton h-4 w-28 rounded" />
                        </div>
                      </td>
                      {Array(4).fill(0).map((_, j) => (
                        <td key={j} className="table-cell">
                          <div className="skeleton h-4 w-20 rounded" />
                        </td>
                      ))}
                      <td className="table-cell" />
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-3 text-slate-500">
                        <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center">
                          <Users className="w-8 h-8 opacity-40" />
                        </div>
                        <p className="text-sm">
                          {search ? "No students match your search" : "No students registered yet"}
                        </p>
                        {!search && (
                          <Link href="/register-student" className="btn-primary text-xs py-2">
                            <UserPlus className="w-3.5 h-3.5" />Register First Student
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((s) => (
                    <tr key={s.student_id} className="table-row">
                      <td className="table-cell">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600/30 to-blue-800/30 border border-blue-500/20 flex items-center justify-center shrink-0">
                            <span className="text-blue-300 font-bold text-sm">
                              {s.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <span className="text-slate-200 font-medium">{s.name}</span>
                        </div>
                      </td>
                      <td className="table-cell font-mono text-xs text-slate-400">{s.student_id}</td>
                      <td className="table-cell">
                        <span className="badge-blue">{s.class_name}</span>
                      </td>
                      <td className="table-cell text-slate-500 text-xs">{s.email || "—"}</td>
                      <td className="table-cell text-slate-500 text-xs">
                        {format(parseISO(s.created_at), "MMM d, yyyy")}
                      </td>
                      <td className="table-cell text-right">
                        <button
                          onClick={() => handleDelete(s.student_id, s.name)}
                          disabled={deletingId === s.student_id}
                          className="p-2 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-500/10 transition-all duration-150 disabled:opacity-50"
                          title="Delete student"
                        >
                          {deletingId === s.student_id
                            ? <Loader2 className="w-4 h-4 animate-spin" />
                            : <Trash2 className="w-4 h-4" />}
                        </button>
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
                {filtered.length} student{filtered.length !== 1 ? "s" : ""} shown
              </p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
