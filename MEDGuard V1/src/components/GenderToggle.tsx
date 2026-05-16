import { useI18n } from "@/lib/i18n";

export function GenderToggle({
  isMale,
  onChange,
}: {
  isMale: number;
  onChange: (v: number) => void;
}) {
  const { t } = useI18n();
  const male = isMale === 1;
  return (
    <div className="col-span-2 flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
      <span className="text-sm font-medium text-foreground">{t("gender.label")}</span>
      <label className="gender-label">
        <input
          type="checkbox"
          className="gender-toggle-state"
          checked={male}
          onChange={(e) => onChange(e.target.checked ? 1 : 0)}
          aria-label={t("gender.label")}
        />
        <div className="gender-toggle">
          <div className="gender-indicator" />
          <div className="gender-labels">
            <span className={!male ? "is-active" : ""}>{t("gender.female")}</span>
            <span className={male ? "is-active" : ""}>{t("gender.male")}</span>
          </div>
        </div>
      </label>
    </div>
  );
}
