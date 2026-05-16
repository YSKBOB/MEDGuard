import { useEffect, useMemo, useState } from "react";
import {
  MODEL_META,
  buildRecord,
  clinicalAlerts,
  estimateRegionProbabilities,
  estimateSubtypeProbabilities,
  estimateMultiSpecialty,
  guardScore,
  loadPatients,
  riskLabel,
  savePatients,
  type PatientInput,
  type PatientRecord,
} from "@/lib/medguard";
import { Save, Search, AlertTriangle } from "lucide-react";
import { GenderToggle } from "@/components/GenderToggle";
import { ConfirmModal } from "@/components/ConfirmModal";
import { CsvImport } from "@/components/CsvImport";
import { PatientPlot } from "@/components/PatientPlot";
import { ClinicalPredictions } from "@/components/ClinicalPredictions";
import { AIClinicalInsight } from "@/components/AIClinicalInsight";
import { useI18n } from "@/lib/i18n";

const REGION_SUBTYPES: Record<string, string[]> = {
  gastrointestinal: ["kolon_ca", "mide_ca", "karaciger_ca", "pankreas_ca"],
  urogenital: ["prostat_ca", "mesane_ca", "renal_ca"],
  toraks_jineko: ["akciger_ca", "meme_ca", "over_ca"],
  kontrol: ["other"],
};

const RANGES: Record<string, { min: number; max: number; rangeKey: string }> = {
  age:                { min: 0,   max: 120,  rangeKey: "range.age" },
  lab_crp:            { min: 0,   max: 500,  rangeKey: "range.lab_crp" },
  lab_glukoz:         { min: 20,  max: 1000, rangeKey: "range.lab_glukoz" },
  lab_kreatinin:      { min: 0.1, max: 20,   rangeKey: "range.lab_kreatinin" },
  lab_albumin:        { min: 1,   max: 7,    rangeKey: "range.lab_albumin" },
};

const initial: PatientInput = {
  age: 58, is_male: 1, lab_crp: 12, lab_glukoz: 110, lab_kreatinin: 1.0, lab_albumin: 4.0,
  kw_metastaz: 0, kw_kemoterapi: 0, kw_radyoterapi: 0, kw_diyabet: 0, kw_hipertansiyon: 0,
  kw_genetic_test: 0,
  department_count: 2, order_ilac_count: 0, genetic_test_count: 0, missing_rate: 0.1,
};

type Field = { key: keyof PatientInput; labelKey: string; type: "number" | "toggle"; step?: number; min?: number; max?: number };

const fields: Field[] = [
  { key: "age", labelKey: "field.age", type: "number", min: 0, max: 110, step: 1 },
  { key: "lab_crp", labelKey: "field.lab_crp", type: "number", step: 0.1 },
  { key: "lab_glukoz", labelKey: "field.lab_glukoz", type: "number", step: 1 },
  { key: "lab_kreatinin", labelKey: "field.lab_kreatinin", type: "number", step: 0.1 },
  { key: "lab_albumin", labelKey: "field.lab_albumin", type: "number", step: 0.1 },
  { key: "kw_metastaz", labelKey: "field.kw_metastaz", type: "toggle" },
  { key: "kw_kemoterapi", labelKey: "field.kw_kemoterapi", type: "toggle" },
  { key: "kw_radyoterapi", labelKey: "field.kw_radyoterapi", type: "toggle" },
  { key: "kw_diyabet", labelKey: "field.kw_diyabet", type: "toggle" },
  { key: "kw_hipertansiyon", labelKey: "field.kw_hipertansiyon", type: "toggle" },
  { key: "kw_genetic_test", labelKey: "field.kw_genetic_test", type: "toggle" },
];

const toneClass = { low: "text-(--risk-low)", mid: "text-(--risk-mid)", high: "text-(--risk-high)" } as const;

export function PatientAdd({ onChanged }: { onChanged?: () => void }) {
  const { t } = useI18n();
  const [p, setP] = useState<PatientInput>(initial);
  const [customId, setCustomId] = useState("P-");
  const [queryId, setQueryId] = useState("P-");
  const [queryResult, setQueryResult] = useState<PatientRecord | null | undefined>(undefined);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [nanConfirmOpen, setNanConfirmOpen] = useState(false);
  const [rawInputs, setRawInputs] = useState<Partial<Record<keyof PatientInput, string>>>({});

  const warnings = useMemo(() => {
    const out: string[] = [];
    for (const [key, r] of Object.entries(RANGES)) {
      const v = p[key as keyof PatientInput] as number;
      if (typeof v !== "number" || Number.isNaN(v) || v < r.min || v > r.max) out.push(t(r.rangeKey));
    }
    return out;
  }, [p, t]);

  const nanFields = useMemo(() => {
    const out: string[] = [];
    for (const f of fields) {
      if (f.type !== "number") continue;
      const v = p[f.key] as number;
      if (typeof v !== "number" || Number.isNaN(v)) out.push(t(f.labelKey));
    }
    return out;
  }, [p, t]);

  const result = useMemo(() => {
    const probs = estimateRegionProbabilities(p);
    const top = probs[0];
    const score = guardScore(p, top.prob);
    const risk = riskLabel(score);
    const alerts = clinicalAlerts(p);
    const multi = estimateMultiSpecialty(p);
    const subAll = estimateSubtypeProbabilities(p);
    return { probs, top, score, risk, alerts, multi, subAll };
  }, [p]);

  const [activeRegion, setActiveRegion] = useState<string>(result.top.cls);
  useEffect(() => { setActiveRegion(result.top.cls); }, [result.top.cls]);

  const regionSubtypes = useMemo(() => {
    const keys = REGION_SUBTYPES[activeRegion] ?? [];
    const filtered = result.subAll.filter((r) => keys.includes(r.cls));
    const sum = filtered.reduce((a, b) => a + b.prob, 0) || 1;
    return filtered
      .map((r) => ({ cls: r.cls, prob: r.prob / sum }))
      .sort((a, b) => b.prob - a.prob);
  }, [activeRegion, result.subAll]);

  const riskLabelText =
    result.risk.tone === "low" ? t("risk.low") :
    result.risk.tone === "mid" ? t("risk.mid") : t("risk.high");

  const update = (k: keyof PatientInput, v: number) => setP((prev) => ({ ...prev, [k]: v as PatientInput[typeof k] }));

  const performSave = () => {
    const list = loadPatients();
    const raw = customId.trim();
    const hasContent = raw && raw !== "P-" && raw !== "P";
    if (hasContent) {
      const dup = list.some((r) => r.patient_id.toLowerCase() === raw.toLowerCase());
      if (dup) {
        setErrorMsg(t("pa.dupId", { id: raw }));
        setSavedMsg(null);
        window.setTimeout(() => setErrorMsg(null), 3500);
        return;
      }
    }
    const sanitized: PatientInput = { ...p };
    for (const f of fields) {
      if (f.type !== "number") continue;
      const v = sanitized[f.key] as number;
      if (typeof v !== "number" || Number.isNaN(v)) (sanitized as Record<string, number>)[f.key as string] = 0;
    }
    const rec = buildRecord(sanitized, hasContent ? raw : "", list.length);
    const next = [...list, rec];
    savePatients(next);
    setSavedMsg(t("pa.saved", { id: rec.patient_id, n: next.length }));
    setErrorMsg(null);
    setCustomId("P-");
    onChanged?.();
    window.setTimeout(() => setSavedMsg(null), 3500);
  };

  const handleSave = () => {
    if (nanFields.length > 0) { setNanConfirmOpen(true); return; }
    if (warnings.length > 0) { setConfirmOpen(true); return; }
    performSave();
  };

  const handleIdChange = (val: string) => {
    if (!val.startsWith("P-")) { setCustomId("P-" + val.replace(/^P?-?/i, "")); return; }
    setCustomId(val);
  };

  const handleQuery = () => {
    const list = loadPatients();
    const found = list.find((r) => r.patient_id.toLowerCase() === queryId.trim().toLowerCase());
    setQueryResult(found ?? null);
  };

  const queryRiskText = (rec: PatientRecord) =>
    rec.risk_label === "Yüksek" ? t("risk.high") :
    rec.risk_label === "Orta"   ? t("risk.mid")  : t("risk.low");

  return (
    <div className="space-y-6">
    <div id="add" className="grid gap-6 lg:grid-cols-[minmax(360px,1fr)_2fr]">
      <div className="space-y-4">
        <div className="glass rounded-2xl p-6">
          <h3 className="mb-1 text-lg font-bold">{t("pa.title")}</h3>
          <p className="mb-4 text-sm text-muted-foreground">{t("pa.sub")}</p>

          <div className="float-group mb-4">
            <input
              id="patient-id" type="text" required placeholder=" " value={customId}
              onChange={(e) => handleIdChange(e.target.value)}
              onKeyDown={(e) => {
                const tt = e.currentTarget;
                if ((e.key === "Backspace" || e.key === "Delete") && tt.selectionStart !== null && tt.selectionStart <= 2) e.preventDefault();
              }}
              className="float-input"
            />
            <label htmlFor="patient-id" className="float-label">{t("pa.id")}</label>
          </div>

          <div className="mb-4">
            <GenderToggle isMale={p.is_male} onChange={(v) => update("is_male", v)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            {fields.map((f) => {
              const val = p[f.key] as number;
              if (f.type === "toggle") {
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => update(f.key, val ? 0 : 1)}
                    className={`col-span-1 flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2.5 text-left text-sm transition hover:border-primary/60 ${val ? "ring-1 ring-primary/60" : ""}`}
                  >
                    <span>{t(f.labelKey)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${val ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
                      {val ? t("toggle.yes") : t("toggle.no")}
                    </span>
                  </button>
                );
              }
              const inputId = `field-${f.key}`;
              const raw = rawInputs[f.key];
              const displayVal = raw !== undefined ? raw : Number.isNaN(val as number) ? "NaN" : String(val);
              return (
                <div key={f.key} className="float-group col-span-1">
                  <input
                    id={inputId} type="text" inputMode="decimal" required placeholder=" " value={displayVal}
                    onFocus={() => setRawInputs((prev) => ({ ...prev, [f.key]: "" }))}
                    onChange={(e) => setRawInputs((prev) => ({ ...prev, [f.key]: e.target.value }))}
                    onBlur={(e) => {
                      const s = e.target.value.trim();
                      const n = s === "" ? Number.NaN : Number(s.replace(",", "."));
                      update(f.key, n);
                      setRawInputs((prev) => { const next = { ...prev }; delete next[f.key]; return next; });
                    }}
                    onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                    className="float-input"
                  />
                  <label htmlFor={inputId} className="float-label">{t(f.labelKey)}</label>
                </div>
              );
            })}
          </div>
          {warnings.length > 0 && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-(--risk-high)/40 bg-(--risk-high)/10 px-3 py-2.5 text-xs text-(--risk-high)">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-bold">{t("pa.invalidTitle")}</div>
                <ul className="mt-1 space-y-0.5">{warnings.map((w) => <li key={w}>• {w}</li>)}</ul>
              </div>
            </div>
          )}
          <button
            type="button" onClick={handleSave}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground shadow-md transition hover:opacity-90"
          >
            <Save className="h-4 w-4" />{t("pa.save")}
          </button>
          {savedMsg && <p className="mt-3 rounded-lg border border-(--risk-low)/30 bg-(--risk-low)/10 px-3 py-2 text-xs text-(--risk-low)">{savedMsg}</p>}
          {errorMsg && <p className="mt-3 rounded-lg border border-(--risk-high)/30 bg-(--risk-high)/10 px-3 py-2 text-xs text-(--risk-high)">{errorMsg}</p>}
        </div>
      </div>

      <div id="risk" className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Metric label={t("pa.metricRisk")} value={riskLabelText} sub={`${(result.score * 100).toFixed(1)}%`} tone={result.risk.tone} />
          <Metric label={t("pa.metricClass")} value={t(`class.${result.top.cls}`)} sub={t("pa.heuristic")} />
          <Metric label={t("pa.metricConf")} value={`${(result.top.prob * 100).toFixed(1)}%`} sub={t("pa.metricConfSub", { acc: (MODEL_META.accuracy * 100).toFixed(1) })} />
        </div>

        <div className="glass rounded-2xl p-6">
          <h4 className="mb-4 text-sm font-semibold text-muted-foreground">{t("pa.probTitle")}</h4>

          {/* Sliding liquid-glass region selector */}
          <div className="liquid-dock mb-5 flex w-full gap-1 overflow-x-auto p-1.5">
            <span className="liquid-dock-shine" />
            {result.probs.map((row) => {
              const pct = row.prob * 100;
              const isActive = row.cls === activeRegion;
              return (
                <button
                  key={row.cls}
                  type="button"
                  onClick={() => setActiveRegion(row.cls)}
                  className="liquid-pill shrink-0 whitespace-nowrap"
                  style={
                    isActive
                      ? {
                          color: "var(--color-primary)",
                          background:
                            "linear-gradient(135deg, color-mix(in oklab, var(--color-primary) 22%, transparent), color-mix(in oklab, var(--color-primary) 8%, transparent))",
                          boxShadow:
                            "0 1px 0 0 rgba(255,255,255,0.5) inset, 0 6px 16px -6px color-mix(in oklab, var(--color-primary) 55%, transparent)",
                        }
                      : undefined
                  }
                >
                  <span>{t(`class.${row.cls}`)}</span>
                  <span className="text-[10px] font-mono opacity-80">{pct.toFixed(1)}%</span>
                </button>
              );
            })}
          </div>

          {/* Subtype probability tiles for selected region */}
          {regionSubtypes.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {regionSubtypes.map((row, i) => {
                const pct = row.prob * 100;
                const isTop = i === 0;
                return (
                  <div
                    key={row.cls}
                    className={`liquid-tile flex flex-col items-center text-center ${isTop ? "ring-1 ring-primary/60" : ""}`}
                  >
                    <div className="liquid-ring" style={{ ["--pct" as string]: pct.toFixed(1) }}>
                      <span>{pct.toFixed(1)}%</span>
                    </div>
                    <p className="mt-3 text-sm font-semibold text-foreground">{t(`class.${row.cls}`)}</p>
                    {isTop && (
                      <p className="mt-1 text-[10px] uppercase tracking-wider text-primary">
                        {t("pa.metricClass")}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">—</p>
          )}
        </div>

        {/* Multi-specialty panel */}
        <div className="glass rounded-2xl p-6">
          <h4 className="mb-4 text-sm font-semibold text-muted-foreground">{t("pa.multiTitle")}</h4>
          <div className="grid gap-3 sm:grid-cols-3">
            <SpecCard title={t("spec.cardiology")} r={result.multi.cardiology} />
            <SpecCard title={t("spec.nephrology")} r={result.multi.nephrology} />
            <SpecCard title={t("spec.infection")} r={result.multi.infection} />
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <h4 className="mb-3 text-sm font-semibold text-muted-foreground">{t("pa.alertsTitle")}</h4>
          {result.alerts.length === 0 ? (
            <p className="text-sm text-(--risk-low)">{t("pa.noAlerts")}</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {result.alerts.map((aKey) => (
                <li key={aKey} className="flex items-start gap-2 rounded-lg border border-(--risk-high)/30 bg-(--risk-high)/10 px-3 py-2">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-(--risk-high)" />
                  <span>{t(aKey)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

      </div>

      <ConfirmModal
        open={confirmOpen}
        title={t("pa.confirmTitle")} description={t("pa.confirmDesc")}
        warnings={warnings} confirmLabel={t("pa.yes")} cancelLabel={t("pa.no")}
        onConfirm={() => { setConfirmOpen(false); performSave(); }}
        onCancel={() => setConfirmOpen(false)}
      />
      <ConfirmModal
        open={nanConfirmOpen} tone="blue"
        title={t("pa.nanTitle")} description={t("pa.nanDesc")}
        warnings={nanFields} confirmLabel={t("pa.yes")} cancelLabel={t("pa.no")}
        onConfirm={() => {
          setNanConfirmOpen(false);
          if (warnings.length > 0) setConfirmOpen(true);
          else performSave();
        }}
        onCancel={() => setNanConfirmOpen(false)}
      />
    </div>

    <CsvImport onChanged={onChanged} />

    {/* Query + linked predictions/plot — aligned with main dashboard grid */}
    <section id="plot" className="grid gap-6 lg:grid-cols-[minmax(360px,1fr)_2fr]">
        <div className="space-y-4">
          <div className="glass rounded-2xl p-6">
            <h3 className="mb-1 text-lg font-bold">{t("pa.queryTitle")}</h3>
            <p className="mb-4 text-xs text-muted-foreground">{t("plot.sub")}</p>
            <div className="flex gap-2">
              <div className="float-group flex-1">
                <input
                  id="query-id" type="text" required placeholder=" " value={queryId}
                  onChange={(e) => { const v = e.target.value; setQueryId(v.startsWith("P-") ? v : "P-" + v.replace(/^P?-?/i, "")); }}
                  onKeyDown={(e) => {
                    const tt = e.currentTarget;
                    if ((e.key === "Backspace" || e.key === "Delete") && tt.selectionStart !== null && tt.selectionStart <= 2) e.preventDefault();
                  }}
                  className="float-input"
                />
                <label htmlFor="query-id" className="float-label">{t("pa.queryPh")}</label>
              </div>
              <button type="button" onClick={handleQuery}
                className="inline-flex items-center gap-1 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">
                <Search className="h-4 w-4" /> {t("pa.search")}
              </button>
            </div>
            {queryResult === null && <p className="mt-3 text-sm text-muted-foreground">{t("pa.notfound")}</p>}
            {queryResult && (
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-border bg-card p-3 text-xs">
                <Info k={t("pa.infoId")} v={queryResult.patient_id} />
                <Info k={t("pa.infoAgeSex")} v={`${queryResult.age} / ${queryResult.is_male ? t("sex.short.m") : t("sex.short.f")}`} />
                <Info k={t("pa.infoClass")} v={t(`class.${queryResult.predicted_class}`)} />
                <Info k={t("pa.infoRisk")} v={`${queryRiskText(queryResult)} (${(queryResult.risk_score * 100).toFixed(1)}%)`} />
                <Info k={t("pa.infoCrp")} v={String(queryResult.lab_crp)} />
                <Info k={t("pa.infoAlb")} v={String(queryResult.lab_albumin)} />
              </div>
            )}
          </div>
          {queryResult && <AIClinicalInsight p={queryResult} />}
        </div>

        <div className="space-y-4 min-w-0">
          {queryResult ? (
            <>
              <ClinicalPredictions p={queryResult} />
              <PatientPlot p={queryResult} />
            </>
          ) : (
            <div className="glass rounded-2xl p-10 flex items-center justify-center min-h-[280px]">
              <p className="text-sm text-muted-foreground text-center max-w-md">
                {t("pa.queryHint")}
              </p>
            </div>
          )}
        </div>
    </section>
    </div>
  );
}

function Metric({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: "low" | "mid" | "high" }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`mt-2 text-2xl font-extrabold ${tone ? toneClass[tone] : "text-foreground"}`}>{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{sub}</div>
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{k}</div>
      <div className="font-semibold text-foreground">{v}</div>
    </div>
  );
}

function SpecCard({ title, r }: { title: string; r: { pct: number; isHigh: boolean; macroF1: number; auc: number | null } }) {
  const { t } = useI18n();
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{title}</p>
      <p className={`mt-1 text-lg font-bold ${r.isHigh ? "text-(--risk-high)" : "text-(--risk-low)"}`}>
        {r.isHigh ? t("pa.high") : t("pa.low")}
      </p>
      <p className="text-xs text-muted-foreground">{t("pa.highRiskPct", { pct: r.pct.toFixed(1) })}</p>
      <p className="mt-1 text-[10px] font-mono text-muted-foreground">
        F1 {r.macroF1.toFixed(2)}{r.auc !== null ? ` · AUC ${r.auc.toFixed(2)}` : ""}
      </p>
    </div>
  );
}
