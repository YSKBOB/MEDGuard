import { useEffect, useMemo, useState } from "react";
import { loadPatients, MODEL_META, type PatientRecord } from "@/lib/medguard";
import { useI18n } from "@/lib/i18n";

type RiskFilter = "all" | "low" | "mid" | "high";
type SexFilter = "all" | "male" | "female";

const RISK_TO_LABEL: Record<Exclude<RiskFilter, "all">, "Düşük" | "Orta" | "Yüksek"> = {
  low: "Düşük", mid: "Orta", high: "Yüksek",
};

export function DatasetExplorer({ refreshKey }: { refreshKey: number }) {
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const all = useMemo(() => (mounted ? loadPatients() : []), [refreshKey, mounted]);

  const [q, setQ] = useState("P-");
  const [cls, setCls] = useState<string>("all");
  const [risk, setRisk] = useState<RiskFilter>("all");
  const [sex, setSex] = useState<SexFilter>("all");
  const [ageMin, setAgeMin] = useState(0);
  const [ageMax, setAgeMax] = useState(110);
  const [page, setPage] = useState(0);
  const pageSize = 20;

  const filtered = useMemo(() => {
    return all.filter((r: PatientRecord) => {
      if (q && q !== "P-" && !r.patient_id.toLowerCase().includes(q.toLowerCase())) return false;
      if (cls !== "all" && r.predicted_class !== cls) return false;
      if (risk !== "all" && r.risk_label !== RISK_TO_LABEL[risk]) return false;
      if (sex !== "all" && r.is_male !== (sex === "male" ? 1 : 0)) return false;
      if (r.age < ageMin || r.age > ageMax) return false;
      return true;
    });
  }, [all, q, cls, risk, sex, ageMin, ageMax]);

  const pageRows = filtered.slice(page * pageSize, page * pageSize + pageSize);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  return (
    <div id="dataset" className="space-y-4">
      <div className="glass rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold">{t("ds.title")}</h3>
            <p className="text-sm text-muted-foreground" suppressHydrationWarning>
              {t("ds.totalFiltered", { n: all.length, f: filtered.length })}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="float-group">
            <input
              id="f-q" type="text" required placeholder=" " value={q}
              onChange={(e) => {
                const v = e.target.value;
                setQ(v.startsWith("P-") ? v : "P-" + v.replace(/^P?-?/i, ""));
                setPage(0);
              }}
              onKeyDown={(e) => {
                const tt = e.currentTarget;
                if ((e.key === "Backspace" || e.key === "Delete") && tt.selectionStart !== null && tt.selectionStart <= 2) e.preventDefault();
              }}
              className="float-input"
            />
            <label htmlFor="f-q" className="float-label">{t("ds.search")}</label>
          </div>
          <div className="float-group">
            <select id="f-cls" value={cls} onChange={(e) => { setCls(e.target.value); setPage(0); }} className="float-input">
              <option value="all">{t("ds.all")}</option>
              {[...MODEL_META.classes, ...MODEL_META.subtypes].map((k) => (
                <option key={k} value={k}>{t(`class.${k}`)}</option>
              ))}
            </select>
            <label htmlFor="f-cls" className="float-label float-label-static">{t("ds.classCol")}</label>
          </div>
          <div className="float-group">
            <select id="f-risk" value={risk} onChange={(e) => { setRisk(e.target.value as RiskFilter); setPage(0); }} className="float-input">
              <option value="all">{t("ds.all")}</option>
              <option value="low">{t("risk.low")}</option>
              <option value="mid">{t("risk.mid")}</option>
              <option value="high">{t("risk.high")}</option>
            </select>
            <label htmlFor="f-risk" className="float-label float-label-static">{t("ds.riskCol")}</label>
          </div>
          <div className="float-group">
            <select id="f-sex" value={sex} onChange={(e) => { setSex(e.target.value as SexFilter); setPage(0); }} className="float-input">
              <option value="all">{t("ds.all")}</option>
              <option value="male">{t("gender.male")}</option>
              <option value="female">{t("gender.female")}</option>
            </select>
            <label htmlFor="f-sex" className="float-label float-label-static">{t("ds.sexCol")}</label>
          </div>
          <div className="float-group">
            <input id="f-amin" type="number" required placeholder=" " value={ageMin}
              onChange={(e) => setAgeMin(Number(e.target.value))} className="float-input" />
            <label htmlFor="f-amin" className="float-label">{t("ds.ageMin")}</label>
          </div>
          <div className="float-group">
            <input id="f-amax" type="number" required placeholder=" " value={ageMax}
              onChange={(e) => setAgeMax(Number(e.target.value))} className="float-input" />
            <label htmlFor="f-amax" className="float-label">{t("ds.ageMax")}</label>
          </div>
        </div>
      </div>

      <div className="glass overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <Th>{t("ds.col.id")}</Th>
                <Th>{t("ds.col.age")}</Th>
                <Th>{t("ds.col.sex")}</Th>
                <Th>{t("ds.col.crp")}</Th>
                <Th>{t("ds.col.glukoz")}</Th>
                <Th>{t("ds.col.kreatinin")}</Th>
                <Th>{t("ds.col.albumin")}</Th>
                <Th>{t("ds.col.class")}</Th>
                <Th>{t("ds.col.risk")}</Th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r) => (
                <tr key={r.patient_id} className="border-t border-border hover:bg-muted/30">
                  <Td className="font-mono">{r.patient_id}</Td>
                  <Td>{r.age}</Td>
                  <Td>{r.is_male ? t("sex.short.m") : t("sex.short.f")}</Td>
                  <Td>{r.lab_crp}</Td>
                  <Td>{r.lab_glukoz}</Td>
                  <Td>{r.lab_kreatinin}</Td>
                  <Td>{r.lab_albumin}</Td>
                  <Td>{t(`class.${r.predicted_class}`)}</Td>
                  <Td><RiskPill rec={r} /></Td>
                </tr>
              ))}
              {pageRows.length === 0 && (
                <tr><td colSpan={9} className="p-6 text-center text-sm text-muted-foreground">{t("ds.empty")}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-border bg-muted/40 px-4 py-2 text-xs">
          <span className="text-muted-foreground">{t("ds.page", { a: page + 1, b: totalPages })}</span>
          <div className="flex gap-2">
            <button type="button" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="rounded-md border border-border bg-card px-3 py-1 disabled:opacity-50">{t("ds.prev")}</button>
            <button type="button" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="rounded-md border border-border bg-card px-3 py-1 disabled:opacity-50">{t("ds.next")}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) { return <th className="px-3 py-2 font-semibold">{children}</th>; }
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-2 ${className}`}>{children}</td>;
}

function RiskPill({ rec }: { rec: PatientRecord }) {
  const { t } = useI18n();
  const tone =
    rec.risk_label === "Yüksek" ? "bg-(--risk-high)/15 text-(--risk-high)" :
    rec.risk_label === "Orta"   ? "bg-(--risk-mid)/15 text-(--risk-mid)"   :
                                  "bg-(--risk-low)/15 text-(--risk-low)";
  const label =
    rec.risk_label === "Yüksek" ? t("risk.high") :
    rec.risk_label === "Orta"   ? t("risk.mid")  : t("risk.low");
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>
      {label} · {(rec.risk_score * 100).toFixed(0)}%
    </span>
  );
}
