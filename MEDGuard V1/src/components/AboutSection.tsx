import { Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function AboutSection() {
  const { t } = useI18n();
  return (
    <section id="about" className="mb-12">
      <div className="glass rounded-2xl p-6 sm:p-8">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          {t("about.title")}
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t("about.title")}
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {t("about.body")}
        </p>
      </div>
    </section>
  );
}
