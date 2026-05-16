import { useEffect, useMemo, useState } from "react";
import { BrainCircuit, Sparkles, Activity } from "lucide-react";
import type { PatientRecord } from "@/lib/medguard";
import { generateClinicalInsight, type ClinicalSignal } from "@/utils/clinicalInsightEngine";

const TONE_COLOR: Record<"low" | "medium" | "high", string> = {
  low: "var(--risk-low)",
  medium: "var(--risk-mid)",
  high: "var(--risk-high)",
};

function ChipColor(sev: ClinicalSignal["severity"]) {
  return TONE_COLOR[sev];
}

export function AIClinicalInsight({ p }: { p: PatientRecord }) {
  const result = useMemo(() => generateClinicalInsight(p), [p]);
  const [typed, setTyped] = useState("");
  const [analyzing, setAnalyzing] = useState(true);

  useEffect(() => {
    setAnalyzing(true);
    setTyped("");
    const analyzeDelay = window.setTimeout(() => setAnalyzing(false), 650);
    return () => window.clearTimeout(analyzeDelay);
  }, [p.patient_id, result.insight]);

  useEffect(() => {
    if (analyzing) return;
    let i = 0;
    const full = result.insight;
    const id = window.setInterval(() => {
      i += 2;
      setTyped(full.slice(0, i));
      if (i >= full.length) window.clearInterval(id);
    }, 18);
    return () => window.clearInterval(id);
  }, [analyzing, result.insight]);

  const glowColor = TONE_COLOR[result.riskTone];

  return (
    <div
      className="glass relative overflow-hidden rounded-3xl p-6"
      style={{
        boxShadow:
          `0 0 0 1px color-mix(in oklab, ${glowColor} 35%, transparent), ` +
          `0 20px 50px -20px color-mix(in oklab, ${glowColor} 55%, transparent), ` +
          `inset 0 1px 0 0 rgba(255,255,255,0.08)`,
      }}
    >
      {/* Ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full opacity-40 blur-3xl"
        style={{ background: `radial-gradient(circle, ${glowColor}, transparent 70%)` }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-20 h-56 w-56 rounded-full opacity-30 blur-3xl"
        style={{ background: `radial-gradient(circle, var(--color-primary), transparent 70%)` }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-card/70 backdrop-blur"
            style={{ boxShadow: `0 0 24px -6px ${glowColor}` }}
          >
            <BrainCircuit className="h-5 w-5 text-primary" />
            <span
              className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 animate-ping rounded-full"
              style={{ background: glowColor }}
            />
            <span
              className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full"
              style={{ background: glowColor }}
            />
          </div>
          <div>
            <h3 className="text-lg font-bold tracking-tight">AI Clinical Insight</h3>
            <p className="text-xs text-muted-foreground">
              Lightweight local NLP interpretation based on detected clinical risk patterns.
            </p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-primary">
          <Sparkles className="h-3 w-3" />
          Local NLP Engine
        </div>
      </div>

      <div className="relative mt-5 rounded-2xl border border-border bg-card/40 p-4 backdrop-blur">
        {analyzing ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Activity className="h-4 w-4 animate-pulse text-primary" />
            <span>Local NLP Engine analyzing clinical patterns…</span>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-foreground">
            {typed}
            {typed.length < result.insight.length && (
              <span className="ml-0.5 inline-block h-3 w-1.5 translate-y-0.5 animate-pulse bg-primary" />
            )}
          </p>
        )}
      </div>

      {result.detectedSignals.length > 0 && (
        <div className="relative mt-4 flex flex-wrap gap-2">
          {result.detectedSignals.map((s) => {
            const c = ChipColor(s.severity);
            return (
              <span
                key={s.key + s.label}
                className="rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur"
                style={{
                  borderColor: `color-mix(in oklab, ${c} 45%, transparent)`,
                  background: `color-mix(in oklab, ${c} 12%, transparent)`,
                  color: c,
                  boxShadow: `0 0 12px -4px ${c}`,
                }}
              >
                {s.label}
              </span>
            );
          })}
        </div>
      )}

      <p className="relative mt-4 text-[10px] italic text-muted-foreground">
        Bu yorum yalnızca karar destek amaçlıdır; klinik karar yerine geçmez.
      </p>
    </div>
  );
}
