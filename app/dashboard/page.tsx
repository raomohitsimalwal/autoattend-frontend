"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/AppLayout";
import { apiGetStats } from "@/lib/api";
import { DashboardStats } from "@/types";
import { Users, UserCheck, UserX, BarChart3, TrendingUp, RefreshCw, AlertCircle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { format, parseISO } from "date-fns";

const STAT_CARDS = [
  { key: "total_students",   label: "Total Students",   icon: Users,      color: "from-blue-500/20 to-blue-600/10",    icon_color: "text-blue-400",    border: "border-blue-500/20" },
  { key: "today_present",    label: "Present Today",    icon: UserCheck,  color: "from-emerald-500/20 to-emerald-600/10", icon_color: "text-emerald-400", border: "border-emerald-500/20" },
  { key: "today_absent",     label: "Absent Today",     icon: UserX,      color: "from-red-500/20 to-red-600/10",      icon_color: "text-red-400",     border: "border-red-500/20" },
  { key: "total_attendance", label: "Total Records",    icon: BarChart3,  color: "from-violet-500/20 to-violet-600/10",icon_color: "text-violet-400",  border: "border-violet-500/20" },
];

function SkeletonCard() {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className="skeleton w-12 h-12 rounded-xl" />
      <div className="space-y-2 flex-1">
        <div className="skeleton h-6 w-16 rounded" />
        <div className="skeleton h-3 w-24 rounded" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadStats() {
    setLoading(true);
    setError("");
    try {
      const { data } = await apiGetStats();
      setStats(data);
    } catch {
      setError("Failed to load stats. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadStats(); }, []);

  const chartData = (stats?.daily_trend || [])
    .slice()
    .reverse()
    .map((d) => ({ date: format(parseISO(d.date), "MMM d"), count: d.count }));

  const attendance_pct = stats && stats.total_students > 0
    ? Math.round((stats.today_present / stats.total_students) * 100)
    : 0;

  return (
    <AppLayout>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="page-header flex items-start justify-between">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">
              {stats
                ? format(parseISO(stats.today), "EEEE, MMMM d, yyyy")
                : "Loading overview…"}
            </p>
          </div>
          <button onClick={loadStats} disabled={loading} className="btn-secondary gap-2">
            <RefreshCw className={"w-4 h-4 " + (loading ? "animate-spin" : "")} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="alert-error mb-6">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Stat cards */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          {loading
            ? Array(4).fill(0).map((_, i) => <SkeletonCard key={i} />)
            : STAT_CARDS.map(({ key, label, icon: Icon, color, icon_color, border }) => (
              <div key={key} className={"stat-card border " + border}>
                <div className={"stat-icon bg-gradient-to-br " + color}>
                  <Icon className={"w-5 h-5 " + icon_color} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white tabular-nums">
                    {stats ? (stats as any)[key] : 0}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">{label}</p>
                </div>
              </div>
            ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* Chart */}
          <div className="xl:col-span-2 card p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-400" />
                <h2 className="text-sm font-semibold text-slate-200">7-Day Attendance Trend</h2>
              </div>
              <span className="badge-blue text-[10px]">Last 7 days</span>
            </div>
            {loading ? (
              <div className="h-52 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : chartData.length === 0 ? (
              <div className="h-52 flex flex-col items-center justify-center text-slate-600">
                <BarChart3 className="w-10 h-10 mb-2" />
                <p className="text-sm">No attendance data yet</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #1e293b", borderRadius: 12, fontSize: 12, color: "#e2e8f0" }}
                    cursor={{ fill: "#1e293b" }}
                  />
                  <Bar dataKey="count" name="Present" radius={[6, 6, 0, 0]}>
                    {chartData.map((_, i) => (
                      <Cell key={i} fill={i === chartData.length - 1 ? "#3b82f6" : "#1d4ed8"} fillOpacity={i === chartData.length - 1 ? 1 : 0.7} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Today summary */}
          <div className="card p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-200 mb-4">Today&apos;s Summary</h2>
              {loading ? (
                <div className="space-y-3">
                  <div className="skeleton h-4 w-full rounded" />
                  <div className="skeleton h-4 w-3/4 rounded" />
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-slate-400">Attendance rate</span>
                    <span className="text-sm font-bold text-white">{attendance_pct}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2 mb-5">
                    <div
                      className="bg-gradient-to-r from-blue-600 to-blue-400 h-2 rounded-full transition-all duration-700"
                      style={{ width: attendance_pct + "%" }}
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        <span className="text-xs text-slate-300">Present</span>
                      </div>
                      <span className="text-sm font-bold text-emerald-400">{stats?.today_present ?? 0}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-red-400" />
                        <span className="text-xs text-slate-300">Absent</span>
                      </div>
                      <span className="text-sm font-bold text-red-400">{stats?.today_absent ?? 0}</span>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="mt-5 pt-4 border-t border-slate-800">
              <p className="text-[11px] text-slate-500 text-center">
                {stats?.total_students ?? 0} registered students
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
