import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShieldPlus, ArrowRight, Activity, Brain, Database, Sparkles } from "lucide-react";
import { EthosoftBadge } from "@/components/EthosoftBadge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { PricingSection } from "@/components/PricingSection";
import { FaqSection } from "@/components/FaqSection";
import { useI18n } from "@/lib/i18n";
import { getSubscription, setSubscription } from "@/lib/subscription";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MEDGUARD — Klinik Risk Ön İzleme" },
      { name: "description", content: "Doktorlar için klinik karar destek aracı: onkolojik risk değerlendirme, hasta ekleme ve veri analizi." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (getSubscription()) { navigate({ to: "/app" }); return; }
    setChecked(true);
  }, [navigate]);

  const handleSubscribe = (tier: "solo" | "hospital") => {
    setSubscription(tier);
    navigate({ to: "/app" });
  };

  if (!checked) return null;

  const features = [
    { icon: Activity, title: t("land.f1.title"), desc: t("land.f1.desc") },
    { icon: Brain, title: t("land.f2.title"), desc: t("land.f2.desc") },
    { icon: Database, title: t("land.f3.title"), desc: t("land.f3.desc") },
    { icon: Sparkles, title: t("land.f4.title"), desc: t("land.f4.desc") },
  ];

  const goPricing = () => document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth" });

  return (
    <main className="relative mx-auto w-full max-w-[1400px] px-5 pb-24 pt-10 xl:px-10">
      <header className="mb-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md">
            <ShieldPlus className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Veritas</div>
            <div className="text-lg font-bold tracking-wide">MEDGUARD</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
          <EthosoftBadge />
        </div>
      </header>

      <section className="mb-20 grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
            {t("land.badge")}
          </div>
          <h1 className="text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            <span className="brand-text">MED</span>GUARD
          </h1>
          <p className="mt-4 text-lg text-muted-foreground sm:text-xl">{t("land.tagline")}</p>
          <p className="mt-4 max-w-2xl text-sm text-muted-foreground sm:text-base">{t("land.sub")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button" onClick={goPricing}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-md transition hover:opacity-90"
            >
              {t("land.cta")} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="glass rounded-3xl p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-2xl border border-border bg-card p-4">
                  <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-bold">{f.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <FaqSection />

      <PricingSection onSubscribe={handleSubscribe} />

      <footer className="mt-20 border-t border-border pt-6 text-center text-xs text-muted-foreground">
        {t("footer.text", { year: new Date().getFullYear() })}
      </footer>
    </main>
  );
}
