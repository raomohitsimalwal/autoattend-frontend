"use client";
import { useEffect, useRef, useState, FormEvent } from "react";
import AppLayout from "@/components/AppLayout";
import { loadModels, getDescriptor } from "@/lib/faceApi";
import { apiCreateStudent } from "@/lib/api";
import { Camera, CheckCircle2, Loader2, AlertCircle, UserPlus, Scan, ArrowRight } from "lucide-react";

type Step = "form" | "capture" | "done";

interface FormData {
  student_id: string;
  name: string;
  class: string;
  email: string;
}

const STEPS = ["Student Info", "Face Capture", "Complete"];

export default function RegisterPage() {
  const videoRef  = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [step, setStep]           = useState<Step>("form");
  const [form, setForm]           = useState<FormData>({ student_id: "", name: "", class: "", email: "" });
  const [descriptor, setDescriptor] = useState<number[] | null>(null);
  const [capturing, setCapturing]   = useState(false);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState("");
  const [modelsReady, setModelsReady] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  useEffect(() => {
    loadModels()
      .then(() => setModelsReady(true))
      .catch(() => setError("Failed to load AI models."));
    return () => stopStream();
  }, []);

  async function startStream() {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
    });
    streamRef.current = stream;
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
    }
    setCameraReady(true);
  }

  function stopStream() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraReady(false);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleFormNext(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.student_id.trim() || !form.name.trim() || !form.class.trim()) {
      setError("Student ID, Name and Class are required.");
      return;
    }
    setStep("capture");
    try {
      await startStream();
    } catch {
      setError("Camera access denied. Please allow camera permissions.");
      setStep("form");
    }
  }

  async function captureface() {
    if (!videoRef.current || !canvasRef.current) return;
    setCapturing(true);
    setError("");
    try {
      const desc = await getDescriptor(videoRef.current, canvasRef.current);
      if (!desc) {
        setError("No face detected. Look directly at the camera with good lighting.");
        return;
      }
      setDescriptor(Array.from(desc));
    } catch {
      setError("Face detection failed. Please try again.");
    } finally {
      setCapturing(false);
    }
  }

  async function handleRegister() {
    if (!descriptor) { setError("Please capture your face first."); return; }
    setLoading(true);
    setError("");
    try {
      await apiCreateStudent({ ...form, face_descriptor: descriptor });
      stopStream();
      setStep("done");
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setStep("form");
    setForm({ student_id: "", name: "", class: "", email: "" });
    setDescriptor(null);
    setError("");
    setCameraReady(false);
  }

  const stepIndex = STEPS.indexOf(
    step === "form" ? "Student Info" : step === "capture" ? "Face Capture" : "Complete"
  );

  return (
    <AppLayout>
      <div className="p-6 lg:p-8 max-w-3xl mx-auto">
        {/* Header */}
        <div className="page-header">
          <h1 className="page-title">Register Student</h1>
          <p className="page-subtitle">Enroll a new student with facial recognition data</p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-8">
          {STEPS.map((label, i) => {
            const done   = i < stepIndex;
            const active = i === stepIndex;
            return (
              <div key={label} className="flex items-center gap-2">
                <div className="flex items-center gap-2">
                  <div className={"w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold transition-all duration-300 " +
                    (done   ? "bg-emerald-500 text-white" :
                     active ? "bg-blue-600 text-white shadow-lg shadow-blue-600/40" :
                              "bg-slate-800 text-slate-500 border border-slate-700")}>
                    {done ? "✓" : i + 1}
                  </div>
                  <span className={"text-sm transition-all " +
                    (active ? "font-semibold text-white" : done ? "text-emerald-400" : "text-slate-500")}>
                    {label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <ArrowRight className={"w-4 h-4 mx-1 " + (i < stepIndex ? "text-emerald-500" : "text-slate-700")} />
                )}
              </div>
            );
          })}
        </div>

        {/* Error */}
        {error && (
          <div className="alert-error mb-5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* ── STEP 1: Form ── */}
        {step === "form" && (
          <div className="card p-6 animate-slide-up">
            <form onSubmit={handleFormNext} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Student ID *</label>
                  <input className="input" name="student_id" placeholder="e.g. STU001"
                    value={form.student_id} onChange={handleChange} required />
                </div>
                <div>
                  <label className="label">Class *</label>
                  <input className="input" name="class" placeholder="e.g. 10-A"
                    value={form.class} onChange={handleChange} required />
                </div>
              </div>
              <div>
                <label className="label">Full Name *</label>
                <input className="input" name="name" placeholder="John Doe"
                  value={form.name} onChange={handleChange} required />
              </div>
              <div>
                <label className="label">Email <span className="normal-case font-normal text-slate-500">(optional)</span></label>
                <input className="input" name="email" type="email" placeholder="student@school.edu"
                  value={form.email} onChange={handleChange} />
              </div>
              <div className="pt-1">
                <button type="submit" disabled={!modelsReady} className="btn-primary">
                  {modelsReady
                    ? <><Camera className="w-4 h-4" />Proceed to Face Capture</>
                    : <><Loader2 className="w-4 h-4 animate-spin" />Loading AI Models…</>}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ── STEP 2: Capture ── */}
        {step === "capture" && (
          <div className="card overflow-hidden animate-slide-up">
            {/* Camera viewport */}
            <div className="relative bg-slate-950 aspect-video">
              {!cameraReady && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

              {/* Corner brackets */}
              <div className="absolute top-5 left-5 w-10 h-10 border-t-2 border-l-2 border-blue-400/70 rounded-tl-xl" />
              <div className="absolute top-5 right-5 w-10 h-10 border-t-2 border-r-2 border-blue-400/70 rounded-tr-xl" />
              <div className="absolute bottom-5 left-5 w-10 h-10 border-b-2 border-l-2 border-blue-400/70 rounded-bl-xl" />
              <div className="absolute bottom-5 right-5 w-10 h-10 border-b-2 border-r-2 border-blue-400/70 rounded-br-xl" />

              {/* Face captured badge */}
              {descriptor && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-emerald-500/20 backdrop-blur-sm border border-emerald-500/40 px-4 py-2 rounded-full animate-slide-up">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-400 text-sm font-medium">Face captured!</span>
                </div>
              )}
            </div>

            {/* Controls */}
            <div className="p-4 border-t border-slate-800 bg-slate-900/60">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-200">{form.name}</p>
                  <p className="text-xs text-slate-500">{form.student_id} &middot; Class {form.class}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={captureface} disabled={capturing || !cameraReady} className="btn-secondary">
                    {capturing
                      ? <Loader2 className="w-4 h-4 animate-spin" />
                      : <Scan className="w-4 h-4" />}
                    {descriptor ? "Recapture" : "Capture Face"}
                  </button>
                  <button onClick={handleRegister} disabled={!descriptor || loading} className="btn-success">
                    {loading
                      ? <Loader2 className="w-4 h-4 animate-spin" />
                      : <UserPlus className="w-4 h-4" />}
                    Register
                  </button>
                </div>
              </div>
              {!descriptor && (
                <p className="text-xs text-slate-500 mt-3 flex items-center gap-1.5">
                  <Camera className="w-3 h-3" />
                  Look directly at the camera in a well-lit area, then click &quot;Capture Face&quot;
                </p>
              )}
            </div>
          </div>
        )}

        {/* ── STEP 3: Done ── */}
        {step === "done" && (
          <div className="card p-12 flex flex-col items-center text-center animate-slide-up">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-700/10 border border-emerald-500/30 flex items-center justify-center mb-5">
              <CheckCircle2 className="w-10 h-10 text-emerald-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Registration Complete!</h2>
            <p className="text-slate-400 text-sm mb-1">
              <span className="text-white font-medium">{form.name}</span> has been enrolled successfully.
            </p>
            <p className="text-slate-500 text-xs mb-8">
              ID: {form.student_id} &middot; Class: {form.class} &middot; Face descriptor stored
            </p>
            <div className="flex items-center gap-3">
              <button onClick={reset} className="btn-primary">
                <UserPlus className="w-4 h-4" />Register Another
              </button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
