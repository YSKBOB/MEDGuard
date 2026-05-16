import { Check, Hospital, Monitor, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function PricingSection({ onSubscribe }: { onSubscribe?: (tier: "solo" | "hospital") => void }) {
  const { t } = useI18n();

  const tiers = [
    {
      key: "solo",
      icon: Monitor,
      title: t("pricing.solo.title"),
      price: t("pricing.solo.price"),
      period: t("pricing.period"),
      desc: t("pricing.solo.desc"),
      features: [
        t("pricing.solo.f1"),
        t("pricing.solo.f2"),
        t("pricing.solo.f3"),
        t("pricing.solo.f4"),
      ],
      highlight: false,
    },
    {
      key: "hospital",
      icon: Hospital,
      title: t("pricing.hospital.title"),
      price: t("pricing.hospital.price"),
      period: t("pricing.period"),
      desc: t("pricing.hospital.desc"),
      features: [
        t("pricing.hospital.f1"),
        t("pricing.hospital.f2"),
        t("pricing.hospital.f3"),
        t("pricing.hospital.f4"),
        t("pricing.hospital.f5"),
      ],
      highlight: true,
    },
  ];

  return (
    <section id="pricing" className="mb-16">
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles className="h-3 w-3" />
          {t("pricing.badge")}
        </div>
        <h3 className="text-2xl font-bold">{t("pricing.title")}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{t("pricing.sub")}</p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {tiers.map((tier) => {
          const Icon = tier.icon;
          return (
            <div
              key={tier.key}
              className={`glass relative flex flex-col rounded-2xl p-6 ${tier.highlight ? "ring-2 ring-primary/60" : ""}`}
            >
              {tier.highlight && (
                <span className="absolute -top-3 right-5 rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">
                  {t("pricing.best")}
                </span>
              )}
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h4 className="text-lg font-bold">{tier.title}</h4>
              </div>
              <p className="text-sm text-muted-foreground">{tier.desc}</p>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold brand-text">{tier.price}</span>
                <span className="text-xs text-muted-foreground">/ {tier.period}</span>
              </div>
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-(--risk-low)" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              {onSubscribe ? (
                <button
                  type="button"
                  onClick={() => onSubscribe(tier.key as "solo" | "hospital")}
                  className={`mt-6 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                    tier.highlight
                      ? "bg-primary text-primary-foreground hover:opacity-90"
                      : "border border-border bg-card hover:border-primary/60"
                  }`}
                >
                  {t("pricing.subscribe")}
                </button>
              ) : (
                <a
                  href="mailto:help@ethosoft.org?subject=MEDGUARD%20Abonelik"
                  className={`mt-6 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                    tier.highlight
                      ? "bg-primary text-primary-foreground hover:opacity-90"
                      : "border border-border bg-card hover:border-primary/60"
                  }`}
                >
                  {t("pricing.cta")}
                </a>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
