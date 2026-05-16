import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PatientAdd } from "@/components/PatientAdd";
import { DatasetExplorer } from "@/components/DatasetExplorer";
import { NavDock } from "@/components/NavDock";
import { EthosoftBadge } from "@/components/EthosoftBadge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { AboutSection } from "@/components/AboutSection";
import { FaqSection } from "@/components/FaqSection";
import { FeedbackSection } from "@/components/FeedbackSection";
import { MODEL_META, loadPatients } from "@/lib/medguard";
import { useI18n } from "@/lib/i18n";
import { ShieldPlus, Download, LogOut } from "lucide-react";
import { clearSubscription, getSubscription } from "@/lib/subscription";

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [
      { title: "MEDGUARD — Klinik Panel" },
      { name: "description", content: "MEDGUARD abone paneli: hasta ekleme, sorgu, veriseti ve risk değerlendirme." },
    ],
  }),
  component: AppPage,
});

function AppPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [tier, setTier] = useState<string>("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [totalRows, setTotalRows] = useState<number>(MODEL_META.rows);
  const { t } = useI18n();

  useEffect(() => {
    const sub = getSubscription();
    if (!sub) { navigate({ to: "/" }); return; }
    setTier(sub.tier);
    setReady(true);
  }, [navigate]);

  useEffect(() => {
    if (ready) setTotalRows(loadPatients().length);
  }, [refreshKey, ready]);

  if (!ready) return null;

  const stats = [
    { label: t("stat.rows"), value: totalRows.toLocaleString("tr-TR") },
    { label: t("stat.features"), value: String(MODEL_META.features) },
    { label: t("stat.classes"), value: String(MODEL_META.classes.length) },
    { label: t("stat.f1"), value: MODEL_META.macro_f1.toFixed(3) },
  ];

  const downloadModelResults = () => {
    const payload = {
      generated_at: new Date().toISOString(),
      model: MODEL_META.model,
      target: MODEL_META.target,
      dataset: { rows: MODEL_META.rows, features: MODEL_META.features, local_patients: totalRows },
      classes: MODEL_META.classes.map((c) => ({ key: c, label: t(`class.${c}`) })),
      subtypes: MODEL_META.subtypes.map((c) => ({ key: c, label: t(`class.${c}`) })),
      specialties: MODEL_META.specialties,
      metrics: { accuracy: MODEL_META.accuracy, macro_f1: MODEL_META.macro_f1, weighted_f1: MODEL_META.weighted_f1, cv: "5-fold stratified" },
      patients: loadPatients(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medguard_results_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleLogout = () => { clearSubscription(); navigate({ to: "/" }); };

  return (
    <main className="relative mx-auto w-full max-w-[1600px] px-5 pb-32 pt-10 xl:px-10">
      <header className="mb-12 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md">
            <ShieldPlus className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Veritas</div>
            <div className="text-lg font-bold tracking-wide">MEDGUARD</div>
          </div>
          <span className="ml-2 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
            {tier === "hospital" ? t("pricing.hospital.title") : t("pricing.solo.title")}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
          <EthosoftBadge />
          <button
            type="button" onClick={handleLogout}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold hover:border-primary/60"
            title={t("sub.end")}
          >
            <LogOut className="h-3.5 w-3.5" /> {t("sub.end")}
          </button>
        </div>
      </header>

      <section className="mb-12">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
          {t("hero.badge")}
        </div>
        <h1 className="text-5xl font-black tracking-tight text-foreground sm:text-6xl">
          <span className="brand-text">MED</span>GUARD
        </h1>
        <p className="mt-3 max-w-2xl text-base text-muted-foreground sm:text-lg">{t("hero.sub")}</p>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="glass rounded-2xl p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">{s.label}</div>
              <div className="mt-1 text-2xl font-bold brand-text" suppressHydrationWarning>{s.value}</div>
            </div>
          ))}
        </div>
      </section>

      <AboutSection />

      <section className="mb-16">
        <PatientAdd onChanged={() => setRefreshKey((k) => k + 1)} />
      </section>

      <section className="mb-16">
        <DatasetExplorer refreshKey={refreshKey} />
      </section>

      <section id="model" className="mb-16 grid gap-6 lg:grid-cols-2">
        <div className="glass rounded-2xl p-6">
          <div className="mb-2 flex items-start justify-between gap-3">
            <h3 className="text-lg font-bold">{t("model.title")}</h3>
            <button
              type="button" onClick={downloadModelResults}
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/20"
            >
              <Download className="h-3.5 w-3.5" />
              {t("model.download")}
            </button>
          </div>
          <p className="mb-4 text-sm text-muted-foreground">{t("model.desc")}</p>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <Stat k={t("model.accuracy")} v={`${(MODEL_META.accuracy * 100).toFixed(1)}%`} />
            <Stat k={t("model.macroF1")} v={MODEL_META.macro_f1.toFixed(3)} />
            <Stat k={t("model.weightedF1")} v={MODEL_META.weighted_f1.toFixed(3)} />
            <Stat k={t("model.target")} v={MODEL_META.target} />
          </dl>

          <h4 className="mt-6 mb-2 text-sm font-semibold text-muted-foreground">{t("model.specialtiesTitle")}</h4>
          <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
            <Stat k={t("spec.cardiology")} v={`F1 ${MODEL_META.specialties.cardiology.macro_f1.toFixed(2)} · AUC ${MODEL_META.specialties.cardiology.auc?.toFixed(2)}`} />
            <Stat k={t("spec.nephrology")} v={`F1 ${MODEL_META.specialties.nephrology.macro_f1.toFixed(2)} · AUC ${MODEL_META.specialties.nephrology.auc?.toFixed(2)}`} />
            <Stat k={t("spec.infection")} v={`F1 ${MODEL_META.specialties.infection.macro_f1.toFixed(2)} · AUC ${MODEL_META.specialties.infection.auc?.toFixed(2)}`} />
          </dl>
        </div>
        <div id="classes" className="glass rounded-2xl p-6">
          <h3 className="mb-2 text-lg font-bold">{t("model.classesTitle")}</h3>
          <p className="mb-4 text-sm text-muted-foreground">{t("model.classesDesc", { n: MODEL_META.classes.length })}</p>
          <div className="flex flex-wrap gap-2">
            {MODEL_META.classes.map((c) => (
              <span key={c} className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">{t(`class.${c}`)}</span>
            ))}
            {MODEL_META.subtypes.map((c) => (
              <span key={c} className="rounded-full border border-border bg-secondary px-3 py-1.5 text-xs font-medium">{t(`class.${c}`)}</span>
            ))}
          </div>
        </div>
      </section>

      <FaqSection />

      <FeedbackSection />

      <footer className="mt-20 border-t border-border pt-6 text-center text-xs text-muted-foreground">
        {t("footer.text", { year: new Date().getFullYear() })}
      </footer>

      <NavDock />
    </main>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <dt className="text-xs uppercase tracking-wider text-muted-foreground">{k}</dt>
      <dd className="mt-1 text-lg font-bold text-foreground">{v}</dd>
    </div>
  );
}
