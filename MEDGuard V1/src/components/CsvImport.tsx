import { useRef, useState } from "react";
import { Upload, FileSpreadsheet, CheckCircle2, XCircle } from "lucide-react";
import { buildRecord, loadPatients, savePatients, type PatientInput, type PatientRecord } from "@/lib/medguard";
import { useI18n } from "@/lib/i18n";

const REQUIRED_COLUMNS: (keyof PatientInput)[] = [
  "age", "is_male", "lab_crp", "lab_glukoz", "lab_kreatinin", "lab_albumin",
  "kw_metastaz", "kw_kemoterapi", "kw_radyoterapi", "kw_diyabet", "kw_hipertansiyon",
  "department_count", "missing_rate",
];

function parseCsv(text: string): { headers: string[]; rows: string[][] } {
  const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };
  const split = (line: string) => line.split(",").map((s) => s.trim().replace(/^"|"$/g, ""));
  const headers = split(lines[0]);
  const rows = lines.slice(1).map(split);
  return { headers, rows };
}

export function CsvImport({ onChanged }: { onChanged?: () => void }) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; msg: string } | null>(null);

  const handleFile = async (file: File) => {
    setStatus(null);
    try {
      const text = await file.text();
      const { headers, rows } = parseCsv(text);
      if (headers.length === 0) {
        setStatus({ kind: "err", msg: t("csv.empty") });
        return;
      }
      const missing = REQUIRED_COLUMNS.filter((c) => !headers.includes(c));
      const extra = headers.filter((h) => h !== "patient_id" && !REQUIRED_COLUMNS.includes(h as keyof PatientInput));
      if (missing.length > 0 || extra.length > 0) {
        setStatus({
          kind: "err",
          msg: t("csv.mismatch", {
            missing: missing.length ? missing.join(", ") : "—",
            extra: extra.length ? extra.join(", ") : "—",
          }),
        });
        return;
      }
      const idIdx = headers.indexOf("patient_id");
      const existing = loadPatients();
      const ids = new Set(existing.map((r) => r.patient_id.toLowerCase()));
      const added: PatientRecord[] = [];
      for (const row of rows) {
        if (row.length !== headers.length) continue;
        const input: PatientInput = { order_ilac_count: 0, genetic_test_count: 0 } as PatientInput;
        for (const col of REQUIRED_COLUMNS) {
          const idx = headers.indexOf(col);
          const v = Number(row[idx].replace(",", "."));
          if (Number.isNaN(v)) { setStatus({ kind: "err", msg: t("csv.badNumber", { col, val: row[idx] }) }); return; }
          (input as Record<string, number>)[col] = v;
        }
        const rawId = idIdx >= 0 ? row[idIdx].trim() : "";
        if (rawId && ids.has(rawId.toLowerCase())) continue;
        const rec = buildRecord(input, rawId || undefined, existing.length + added.length);
        ids.add(rec.patient_id.toLowerCase());
        added.push(rec);
      }
      if (added.length === 0) {
        setStatus({ kind: "err", msg: t("csv.noRows") });
        return;
      }
      savePatients([...existing, ...added]);
      setStatus({ kind: "ok", msg: t("csv.success", { n: added.length }) });
      onChanged?.();
    } catch (e) {
      setStatus({ kind: "err", msg: String(e) });
    }
  };

  return (
    <div className="glass rounded-2xl p-5">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:items-stretch">
        {/* Left: title + action */}
        <div className="flex flex-col">
          <div className="mb-1.5 flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            <h3 className="text-base font-bold leading-tight">{t("csv.title")}</h3>
          </div>
          <p className="mb-3 text-[11px] text-muted-foreground">{t("csv.sub")}</p>
          <input
            ref={inputRef} type="file" accept=".csv,text/csv" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
          />
          <button
            type="button" onClick={() => inputRef.current?.click()}
            className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5 text-sm font-bold text-primary transition hover:bg-primary/20"
          >
            <Upload className="h-4 w-4" /> {t("csv.choose")}
          </button>
        </div>

        {/* Right: required schema */}
        <div className="flex flex-col">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {t("csv.title")}
          </p>
          <div className="flex-1 rounded-lg border border-border bg-muted/40 p-2.5 font-mono text-[10px] leading-relaxed text-muted-foreground break-all">
            {[...REQUIRED_COLUMNS, "patient_id?"].join(", ")}
          </div>
        </div>
      </div>

      {status && (
        <div className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
          status.kind === "ok"
            ? "border-(--risk-low)/30 bg-(--risk-low)/10 text-(--risk-low)"
            : "border-(--risk-high)/30 bg-(--risk-high)/10 text-(--risk-high)"
        }`}>
          {status.kind === "ok" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span className="whitespace-pre-wrap">{status.msg}</span>
        </div>
      )}
    </div>
  );
}
