"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import AppLayout from "@/components/AppLayout";
import { loadModels, getDescriptor } from "@/lib/faceApi";
import { apiRecognize } from "@/lib/api";
import { RecognizeResult } from "@/types";
import {
  Camera, CameraOff, Loader2, CheckCircle2,
  XCircle, Clock, AlertCircle, Wifi, WifiOff, Zap,
} from "lucide-react";
import { format } from "date-fns";

type Status = "idle" | "loading-models" | "starting-camera" | "ready" | "scanning" | "error";

interface LogEntry {
  id: string;
  name: string;
  student_id: string;
  class_name: string;
  time: string;
}

const STATUS_CONFIG: Record<Status, { label: string; color: string; dot: string }> = {
  "idle":            { label: "Camera off",       color: "text-slate-500",  dot: "bg-slate-600"  },
  "loading-models":  { label: "Loading AI…",      color: "text-amber-400",  dot: "bg-amber-400"  },
  "starting-camera": { label: "Starting camera…", color: "text-amber-400",  dot: "bg-amber-400"  },
  "ready":           { label: "Scanning…",        color: "text-emerald-400",dot: "bg-emerald-400"},
  "scanning":        { label: "Recognizing…",     color: "text-blue-400",   dot: "bg-blue-400"   },
  "error":           { label: "Error",            color: "text-red-400",    dot: "bg-red-500"    },
};

export default function AttendancePage() {
  const videoRef  = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef  = useRef<ReturnType<typeof setInterval> | null>(null);

  const [status, setStatus]     = useState<Status>("idle");
  const [active, setActive]     = useState(false);
  const [log, setLog]           = useState<LogEntry[]>([]);
  const [last, setLast]         = useState<RecognizeResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [classFilter, setCF]    = useState("");
  const [scanCount, setSC]      = useState(0);

  const scan = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setStatus("scanning");
    setSC((c) => c + 1);
    try {
      const desc = await getDescriptor(videoRef.current, canvasRef.current);
      if (!desc) { setStatus("ready"); return; }
      const { data } = await apiRecognize(Array.from(desc), classFilter || undefined);
      setLast(data);
      if (data.matched && !data.already_marked) {
        setLog((prev) => [
          {
            id: (data.student_id || "") + "-" + Date.now(),
            name: data.name || "",
            student_id: data.student_id || "",
            class_name: data.class_name || "",
            time: data.time || format(new Date(), "HH:mm:ss"),
          },
          ...prev.slice(0, 49),
        ]);
      }
    } catch (err) {
      console.error("Scan error:", err);
    } finally {
      setStatus("ready");
    }
  }, [classFilter]);

  async function startCamera() {
    setErrorMsg("");
    setStatus("loading-models");
    try {
      await loadModels();
    } catch {
      setErrorMsg("Failed to load AI models. Make sure npm install completed successfully.");
      setStatus("error");
      return;
    }
    setStatus("starting-camera");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setErrorMsg("Camera access denied. Please allow camera permissions in your browser.");
      setStatus("error");
      return;
    }
    setActive(true);
    setStatus("ready");
  }

  function stopCamera() {
    if (timerRef.current) clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx && canvasRef.current) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setActive(false);
    setStatus("idle");
    setLast(null);
    setSC(0);
  }

  useEffect(() => {
    if (active) {
      timerRef.current = setInterval(scan, 2500);
      return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }
  }, [active, scan]);

  useEffect(() => () => stopCamera(), []);

  const cfg = STATUS_CONFIG[status];

  return (
    <AppLayout>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="page-header flex items-start justify-between">
          <div>
            <h1 className="page-title">Live Attendance</h1>
            <p className="page-subtitle">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
          </div>
          <div className="flex items-center gap-3">
            <input
              className="input-sm w-32"
              placeholder="Class filter…"
              value={classFilter}
              onChange={(e) => setCF(e.target.value)}
              disabled={active}
            />
            {!active ? (
              <button
                onClick={startCamera}
                disabled={status === "loading-models" || status === "starting-camera"}
                className="btn-primary"
              >
                {(status === "loading-models" || status === "starting-camera") ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
                Start Camera
              </button>
            ) : (
              <button onClick={stopCamera} className="btn-danger">
                <CameraOff className="w-4 h-4" />
                Stop
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
          {/* Camera panel */}
          <div className="xl:col-span-3 card overflow-hidden">
            {/* Camera viewport */}
            <div className="relative bg-slate-950 aspect-video w-full">
              {/* Idle placeholder */}
              {!active && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                  <div className="w-20 h-20 rounded-2xl bg-slate-800/80 flex items-center justify-center">
                    <Camera className="w-10 h-10 text-slate-600" />
                  </div>
                  <p className="text-slate-500 text-sm font-medium">Camera is off</p>
                  <p className="text-slate-600 text-xs">Click &quot;Start Camera&quot; to begin</p>
                </div>
              )}

              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                muted
                playsInline
                style={{ display: active ? "block" : "none" }}
              />
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full"
                style={{ display: active ? "block" : "none" }}
              />

              {/* Corner scan lines when active */}
              {active && (
                <>
                  <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-blue-400/60 rounded-tl-lg" />
                  <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-blue-400/60 rounded-tr-lg" />
                  <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-blue-400/60 rounded-bl-lg" />
                  <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-blue-400/60 rounded-br-lg" />
                </>
              )}

              {/* Status pill */}
              <div className="absolute top-3 left-3 flex items-center gap-2 bg-slate-950/80 backdrop-blur-sm px-3 py-1.5 rounded-full border border-slate-800">
                <span className={"w-2 h-2 rounded-full shrink-0 " + cfg.dot + (status === "ready" ? " animate-pulse" : "")} />
                <span className={"text-xs font-medium " + cfg.color}>{cfg.label}</span>
              </div>

              {/* Scan counter */}
              {active && (
                <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-slate-950/80 backdrop-blur-sm px-3 py-1.5 rounded-full border border-slate-800">
                  <Zap className="w-3 h-3 text-blue-400" />
                  <span className="text-xs text-slate-300">{scanCount} scans</span>
                </div>
              )}
            </div>

            {/* Result strip */}
            {last && (
              <div className={"p-4 border-t flex items-center gap-3 " +
                (last.matched ? "bg-emerald-500/5 border-emerald-500/20" : "bg-slate-900 border-slate-800")}>
                {last.matched
                  ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  : <XCircle className="w-5 h-5 text-slate-500 shrink-0" />}
                <div className="flex-1 min-w-0">
                  {last.matched ? (
                    <>
                      <p className="text-sm font-semibold text-white">
                        {last.name}
                        {last.already_marked && (
                          <span className="ml-2 badge-amber text-[10px]">already marked</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {last.student_id} &middot; {last.class_name} &middot; dist: {last.distance}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-slate-400">{last.message || "Face not recognized"}</p>
                  )}
                </div>
                {last.matched && !last.already_marked && (
                  <span className="badge-present shrink-0">Marked ✓</span>
                )}
              </div>
            )}

            {/* Error strip */}
            {errorMsg && (
              <div className="p-4 border-t border-red-500/20 bg-red-500/5 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <p className="text-sm text-red-400">{errorMsg}</p>
              </div>
            )}
          </div>

          {/* Log panel */}
          <div className="xl:col-span-2 card flex flex-col min-h-0" style={{ maxHeight: "520px" }}>
            <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                <h2 className="text-sm font-semibold text-slate-200">Session Log</h2>
              </div>
              <div className="flex items-center gap-2">
                {active
                  ? <span className="flex items-center gap-1.5 text-xs text-emerald-400"><Wifi className="w-3 h-3" />Live</span>
                  : <span className="flex items-center gap-1.5 text-xs text-slate-500"><WifiOff className="w-3 h-3" />Offline</span>}
                <span className="badge-blue text-[10px]">{log.length}</span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60">
              {log.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-52 text-slate-600 gap-2">
                  <Camera className="w-8 h-8 opacity-40" />
                  <p className="text-sm">No attendance marked yet</p>
                  <p className="text-xs opacity-60">Start the camera to begin</p>
                </div>
              ) : (
                log.map((entry, i) => (
                  <div key={entry.id} className={"flex items-center gap-3 px-4 py-3 hover:bg-slate-800/30 transition-colors " + (i === 0 ? "animate-slide-up" : "")}>
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600/40 to-blue-800/40 border border-blue-500/20 flex items-center justify-center shrink-0">
                      <span className="text-blue-300 font-bold text-sm">
                        {entry.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-200 truncate">{entry.name}</p>
                      <p className="text-xs text-slate-500">{entry.student_id} &middot; {entry.class_name}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-mono text-slate-400">{entry.time}</p>
                      <span className="badge-present text-[10px]">present</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
