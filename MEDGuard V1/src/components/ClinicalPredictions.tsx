import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { PatientInput } from "@/lib/medguard";
import {
  PREDICTION_MODES,
  runAllPredictions,
  type PredictionMode,
  type PredictionResult,
} from "@/lib/predictions";
import {
  Activity, AlertTriangle, Brain, Droplets, HeartPulse,
  Microscope, Pill, RefreshCw, Shield, Stethoscope,
} from "lucide-react";

type Locale = "tr" | "en" | "de";

const MODE_META: Record<PredictionMode, { icon: typeof Activity; tr: string; en: string; de: string; descTr: string; descEn: string; descDe: string }> = {
  oncology:     { icon: Microscope,  tr: "Onkoloji",            en: "Oncology",            de: "Onkologie",          descTr: "Genel kanser riski (anatomik bölge ağırlıklı)", descEn: "Overall cancer risk (region-weighted)",     descDe: "Allgemeines Krebsrisiko (regionsgewichtet)" },
  mortality:    { icon: AlertTriangle,tr: "Mortalite (30g)",    en: "Mortality (30d)",     de: "Mortalität (30T)",   descTr: "CAR ve albümin temelli 30 günlük mortalite",   descEn: "30-day mortality based on CAR & albumin",   descDe: "30-Tage-Mortalität basierend auf CAR & Albumin" },
  sepsis:       { icon: Shield,      tr: "Sepsis",              en: "Sepsis",              de: "Sepsis",             descTr: "Sistemik enfeksiyon / septik şok riski",        descEn: "Systemic infection / septic shock risk",     descDe: "Systemische Infektion / septischer Schock" },
  aki:          { icon: Droplets,    tr: "Akut Böbrek Hasarı",  en: "Acute Kidney Injury", de: "Akutes Nierenversagen", descTr: "KDIGO benzeri AKI evrelendirmesi",            descEn: "KDIGO-like AKI staging",                     descDe: "KDIGO-ähnliches AKI-Staging" },
  readmission:  { icon: RefreshCw,   tr: "30-Gün Readmisyon",   en: "30-Day Readmission",  de: "30-Tage Wiederaufnahme", descTr: "Taburculuk sonrası yeniden yatış riski",     descEn: "Risk of rehospitalization after discharge",  descDe: "Risiko der Wiederaufnahme nach Entlassung" },
  mace:         { icon: HeartPulse,  tr: "Kardiyak (MACE)",     en: "Cardiac (MACE)",      de: "Kardial (MACE)",     descTr: "1 yıllık majör kardiyovasküler olay riski",     descEn: "1-year major adverse cardiac event risk",    descDe: "1-Jahres-MACE-Risiko" },
  frailty:      { icon: Activity,    tr: "Kırılganlık / PNI",   en: "Frailty / PNI",       de: "Gebrechlichkeit / PNI", descTr: "Prognostik Nütrisyonel İndeks",               descEn: "Prognostic Nutritional Index",               descDe: "Prognostischer Ernährungsindex" },
  polypharmacy: { icon: Pill,        tr: "Polifarmasi",         en: "Polypharmacy",        de: "Polypharmazie",      descTr: "İlaç yükü ve advers olay riski",                descEn: "Drug burden & adverse event risk",           descDe: "Medikamentenlast & UAW-Risiko" },
  inflammation: { icon: Brain,       tr: "Sistemik İnflamasyon",en: "Systemic Inflammation", de: "Systemische Entzündung", descTr: "CAR (CRP/Albümin) inflamasyon indeksi",   descEn: "CAR (CRP/Albumin) inflammation index",       descDe: "CAR-Entzündungsindex" },
  dataQuality:  { icon: Stethoscope, tr: "Veri Güvenilirliği",  en: "Data Reliability",    de: "Datenverlässlichkeit", descTr: "Eksik veri oranına göre tahmin güveni",       descEn: "Prediction confidence vs. missing data",     descDe: "Vorhersagevertrauen vs. fehlende Daten" },
};

const FACTOR_LABELS: Record<string, { tr: string; en: string; de: string }> = {
  "fac.age":         { tr: "Yaş",                 en: "Age",                  de: "Alter" },
  "fac.crp":         { tr: "CRP",                 en: "CRP",                  de: "CRP" },
  "fac.crpHigh":     { tr: "Yüksek CRP",          en: "Elevated CRP",         de: "Erhöhtes CRP" },
  "fac.albLow":      { tr: "Düşük Albümin",       en: "Low Albumin",          de: "Niedriges Albumin" },
  "fac.kreat":       { tr: "Kreatinin ↑",         en: "Creatinine ↑",         de: "Kreatinin ↑" },
  "fac.glucose":     { tr: "Glukoz ↑",            en: "Glucose ↑",            de: "Glukose ↑" },
  "fac.htn":         { tr: "Hipertansiyon",       en: "Hypertension",         de: "Hypertonie" },
  "fac.diabetes":    { tr: "Diyabet",             en: "Diabetes",             de: "Diabetes" },
  "fac.metastasis":  { tr: "Metastaz",            en: "Metastasis",           de: "Metastase" },
  "fac.chemo":       { tr: "Kemoterapi",          en: "Chemotherapy",         de: "Chemotherapie" },
  "fac.immuno":      { tr: "İmmunsüpresyon",      en: "Immunosuppression",    de: "Immunsuppression" },
  "fac.car":         { tr: "CAR (CRP/Alb)",       en: "CAR (CRP/Alb)",        de: "CAR (CRP/Alb)" },
  "fac.pni":         { tr: "PNI düşüklüğü",       en: "Low PNI",              de: "Niedriger PNI" },
  "fac.polyDrug":    { tr: "İlaç yükü",           en: "Drug burden",          de: "Medikamentenlast" },
  "fac.deptCount":   { tr: "Çoklu bölüm",         en: "Multiple departments", de: "Mehrere Abteilungen" },
  "fac.missing":     { tr: "Eksik veri",          en: "Missing data",         de: "Fehlende Daten" },
};

function modeLabel(mode: PredictionMode, lang: Locale) { return MODE_META[mode][lang]; }
function modeDesc(mode: PredictionMode, lang: Locale) {
  return MODE_META[mode][("desc" + lang.charAt(0).toUpperCase() + lang.slice(1)) as "descTr" | "descEn" | "descDe"];
}
function factorLabel(key: string, lang: Locale) {
  return FACTOR_LABELS[key]?.[lang] ?? key;
}

const TONE_BG: Record<"low" | "mid" | "high", string> = {
  low: "from-(--risk-low)/25 to-(--risk-low)/5",
  mid: "from-(--risk-mid)/25 to-(--risk-mid)/5",
  high: "from-(--risk-high)/30 to-(--risk-high)/5",
};
const TONE_TEXT: Record<"low" | "mid" | "high", string> = {
  low: "text-(--risk-low)",
  mid: "text-(--risk-mid)",
  high: "text-(--risk-high)",
};

export function ClinicalPredictions({ p }: { p: PatientInput }) {
  const { lang } = useI18n();
  const locale = lang as Locale;
  const [mode, setMode] = useState<PredictionMode>("mortality");
  const results = useMemo(() => runAllPredictions(p), [p]);
  const current: PredictionResult = results[mode];
  const Icon = MODE_META[mode].icon;

  const heading = locale === "tr" ? "Klinik Tahmin Modülleri"
                : locale === "en" ? "Clinical Prediction Suite"
                : "Klinische Vorhersagemodule";
  const subheading = locale === "tr" ? "Heuristik · Açıklanabilir · Anlık"
                  : locale === "en" ? "Heuristic · Explainable · Real-time"
                  : "Heuristisch · Erklärbar · Echtzeit";
  const factorsLabel = locale === "tr" ? "Etkili Faktörler"
                    : locale === "en" ? "Contributing Factors"
                    : "Einflussfaktoren";
  const bandLabel = current.band === "low"
    ? (locale === "tr" ? "Düşük" : locale === "en" ? "Low" : "Niedrig")
    : current.band === "mid"
    ? (locale === "tr" ? "Orta" : locale === "en" ? "Moderate" : "Mittel")
    : (locale === "tr" ? "Yüksek" : locale === "en" ? "High" : "Hoch");

  return (
    <div className="glass rounded-2xl p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{heading}</h4>
          <p className="mt-1 text-xs text-muted-foreground">{subheading}</p>
        </div>
        <div className="hidden items-center gap-1.5 rounded-full border border-border bg-card/60 px-2.5 py-1 text-[10px] font-mono text-muted-foreground sm:flex">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
          LIVE
        </div>
      </div>

      {/* Mode switcher - liquid pills */}
      <div className="liquid-dock mb-5 flex w-full flex-wrap gap-1 p-1.5">
        <span className="liquid-dock-shine" />
        {PREDICTION_MODES.map((m) => {
          const isActive = m === mode;
          const r = results[m];
          const ModeIcon = MODE_META[m].icon;
          return (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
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
              <ModeIcon className="h-3 w-3" />
              <span>{modeLabel(m, locale)}</span>
              <span
                className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-mono ${
                  r.band === "high"
                    ? "bg-(--risk-high)/15 text-(--risk-high)"
                    : r.band === "mid"
                    ? "bg-(--risk-mid)/15 text-(--risk-mid)"
                    : "bg-(--risk-low)/15 text-(--risk-low)"
                }`}
              >
                {r.pct.toFixed(0)}%
              </span>
            </button>
          );
        })}
      </div>

      {/* Active mode detail */}
      <div className={`relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br ${TONE_BG[current.tone]} p-5`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card/70 backdrop-blur">
              <Icon className={`h-5 w-5 ${TONE_TEXT[current.tone]}`} />
            </div>
            <div>
              <p className="text-lg font-bold text-foreground">{modeLabel(mode, locale)}</p>
              <p className="text-xs text-muted-foreground">{modeDesc(mode, locale)}</p>
            </div>
          </div>
          <div className="text-right">
            <p className={`text-3xl font-extrabold ${TONE_TEXT[current.tone]}`}>{current.pct.toFixed(1)}%</p>
            <p className={`text-[10px] font-semibold uppercase tracking-wider ${TONE_TEXT[current.tone]}`}>{bandLabel}</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-background/60">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              current.tone === "high"
                ? "bg-(--risk-high)"
                : current.tone === "mid"
                ? "bg-(--risk-mid)"
                : "bg-(--risk-low)"
            }`}
            style={{ width: `${Math.min(100, current.pct).toFixed(1)}%` }}
          />
        </div>

        {/* Index + metrics */}
        <div className="mt-4 flex flex-wrap gap-2">
          {current.index && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card/60 px-2.5 py-1 text-xs">
              <span className="font-mono text-muted-foreground">{current.index.name}</span>
              <span className="font-bold text-foreground">
                {current.index.value}
                {current.index.unit ? ` ${current.index.unit}` : ""}
              </span>
            </span>
          )}
          {current.metrics?.auc !== undefined && (
            <span className="rounded-lg border border-border bg-card/60 px-2.5 py-1 text-[10px] font-mono text-muted-foreground">
              AUC {current.metrics.auc.toFixed(2)}
            </span>
          )}
          {current.metrics?.macroF1 !== undefined && (
            <span className="rounded-lg border border-border bg-card/60 px-2.5 py-1 text-[10px] font-mono text-muted-foreground">
              F1 {current.metrics.macroF1.toFixed(2)}
            </span>
          )}
        </div>

        {/* Factors */}
        {current.factors.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {factorsLabel}
            </p>
            <div className="space-y-1.5">
              {current.factors.slice(0, 5).map((f) => {
                const w = Math.max(6, Math.min(100, f.contrib * 200));
                return (
                  <div key={f.key} className="flex items-center gap-2">
                    <span className="w-32 truncate text-xs text-foreground">{factorLabel(f.key, locale)}</span>
                    <div className="flex-1 h-1.5 overflow-hidden rounded-full bg-background/70">
                      <div
                        className={`h-full rounded-full ${
                          current.tone === "high"
                            ? "bg-(--risk-high)/70"
                            : current.tone === "mid"
                            ? "bg-(--risk-mid)/70"
                            : "bg-(--risk-low)/70"
                        }`}
                        style={{ width: `${w}%` }}
                      />
                    </div>
                    <span className="w-12 text-right font-mono text-[10px] text-muted-foreground">
                      {(f.contrib * 100).toFixed(0)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
