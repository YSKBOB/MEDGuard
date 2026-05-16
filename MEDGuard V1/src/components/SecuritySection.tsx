import { ShieldCheck, Lock, FileCheck2, Server, KeyRound, Award } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function SecuritySection() {
  const { t } = useI18n();
  const items = [
    { icon: Lock, title: t("sec.i1.title"), desc: t("sec.i1.desc") },
    { icon: Server, title: t("sec.i2.title"), desc: t("sec.i2.desc") },
    { icon: KeyRound, title: t("sec.i3.title"), desc: t("sec.i3.desc") },
    { icon: ShieldCheck, title: t("sec.i4.title"), desc: t("sec.i4.desc") },
  ];
  const certs = [
    { code: "ISO 27001", name: t("sec.c1") },
    { code: "ISO 13485", name: t("sec.c2") },
    { code: "HIPAA", name: t("sec.c3") },
    { code: "GDPR / KVKK", name: t("sec.c4") },
    { code: "CE-MDR", name: t("sec.c5") },
    { code: "SOC 2 Type II", name: t("sec.c6") },
  ];

  return (
    <section id="security" className="mb-16">
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <ShieldCheck className="h-3 w-3" />
          {t("sec.badge")}
        </div>
        <h3 className="text-2xl font-bold">{t("sec.title")}</h3>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{t("sec.sub")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <div key={it.title} className="glass rounded-2xl p-5">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <h4 className="text-sm font-bold">{it.title}</h4>
              <p className="mt-1 text-xs text-muted-foreground">{it.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-6 glass rounded-2xl p-6">
        <div className="mb-4 flex items-center gap-2">
          <Award className="h-5 w-5 text-primary" />
          <h4 className="text-lg font-bold">{t("sec.certsTitle")}</h4>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {certs.map((c) => (
            <div key={c.code} className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 text-[10px] font-extrabold text-primary">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold">{c.code}</p>
                <p className="text-xs text-muted-foreground">{c.name}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] text-muted-foreground">{t("sec.disclaimer")}</p>
      </div>
    </section>
  );
}
