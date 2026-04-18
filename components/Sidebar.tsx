"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearSession, getUser } from "@/lib/auth";
import {
  LayoutDashboard, Camera, UserPlus,
  ClipboardList, Users, LogOut,
} from "lucide-react";

const NAV = [
  { href: "/dashboard",        label: "Dashboard",        icon: LayoutDashboard, desc: "Overview & stats" },
  { href: "/attendance",       label: "Live Attendance",  icon: Camera,          desc: "Start a session" },
  { href: "/register-student", label: "Register Student", icon: UserPlus,        desc: "Add face data" },
  { href: "/records",          label: "Records",          icon: ClipboardList,   desc: "View history" },
  { href: "/students",         label: "Students",         icon: Users,           desc: "Manage students" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const user = getUser();

  return (
    <aside className="w-[240px] shrink-0 bg-slate-950 border-r border-slate-800/80 flex flex-col h-screen sticky top-0">
      {/* Brand */}
      <div className="px-5 py-6 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-600/30 shrink-0">
            <Camera className="w-4.5 h-4.5 text-white w-[18px] h-[18px]" />
          </div>
          <div>
            <p className="text-white font-bold text-sm tracking-tight leading-none">AutoAttend</p>
            <p className="text-slate-500 text-[11px] mt-0.5 leading-none">v1.0  ·  Admin</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 mb-3 text-[10px] font-bold uppercase tracking-widest text-slate-600">Navigation</p>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link key={href} href={href}
              className={active ? "nav-link-active" : "nav-link-inactive"}>
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
              {active && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white/60" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="px-3 pb-4 border-t border-slate-800/80 pt-3">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800/40 mb-1">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center shrink-0">
            <span className="text-white text-xs font-bold">
              {(user?.name || "A").charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-semibold truncate">{user?.name || "Admin"}</p>
            <p className="text-slate-500 text-[10px] capitalize">{user?.role || "admin"}</p>
          </div>
        </div>
        <button
          onClick={() => { clearSession(); router.push("/"); }}
          className="nav-link-inactive w-full mt-1">
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
