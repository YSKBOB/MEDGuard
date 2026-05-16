import { Languages } from "lucide-react";
import { useI18n, type Lang } from "@/lib/i18n";

const OPTIONS: { code: Lang; label: string }[] = [
  { code: "tr", label: "TR" },
  { code: "en", label: "EN" },
  { code: "de", label: "DE" },
];

export function LanguageSwitcher() {
  const { lang, setLang } = useI18n();
  return (
    <div className="flex items-center gap-1 rounded-xl border border-border bg-card px-1.5 py-1 shadow-sm">
      <Languages className="h-4 w-4 text-muted-foreground" />
      {OPTIONS.map((o) => (
        <button
          key={o.code}
          type="button"
          onClick={() => setLang(o.code)}
          className={`rounded-lg px-2 py-1 text-xs font-bold transition ${
            lang === o.code
              ? "bg-primary text-primary-foreground shadow"
              : "text-muted-foreground hover:bg-accent"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
