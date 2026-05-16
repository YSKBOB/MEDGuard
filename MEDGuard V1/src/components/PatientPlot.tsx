import { useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, PolarAngleAxis,
  PolarGrid, PolarRadiusAxis, Radar, RadarChart, ReferenceArea, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { BarChart3, Activity, LineChart as LineIcon, Radar as RadarIcon } from "lucide-react";
import {
  estimateMultiSpecialty, estimateRegionProbabilities, guardScore,
  REGION_COLORS, type PatientInput,
} from "@/lib/medguard";
import { useI18n } from "@/lib/i18n";

type Mode = "probs" | "radar" | "curve" | "labs";

const tabs: { key: Mode; labelKey: string; Icon: typeof BarChart3 }[] = [
  { key: "probs", labelKey: "plot.tab.probs", Icon: BarChart3 },
  { key: "radar", labelKey: "plot.tab.radar", Icon: RadarIcon },
  { key: "curve", labelKey: "plot.tab.curve", Icon: LineIcon },
  { key: "labs",  labelKey: "plot.tab.labs",  Icon: Activity },
];

function tooltipStyle(): React.CSSProperties {
  return {
    background: "color-mix(in oklab, var(--color-card) 92%, transparent)",
    border: "1px solid var(--color-border)",
    borderRadius: 12,
    fontSize: 12,
    backdropFilter: "blur(8px)",
    color: "var(--color-foreground)",
    boxShadow: "0 10px 28px -10px rgba(0,0,0,0.25)",
  };
}

export function PatientPlot({ p }: { p: PatientInput }) {
  const { t } = useI18n();
  const [mode, setMode] = useState<Mode>("probs");

  // Recompute live from current patient input
  const probs = useMemo(() => estimateRegionProbabilities(p), [p]);
  const multi = useMemo(() => estimateMultiSpecialty(p), [p]);

  // Risk-vs-age sweep, holding everything else constant
  const curve = useMemo(() => {
    const out: { age: number; risk: number }[] = [];
    for (let a = 20; a <= 90; a += 2) {
      const q = { ...p, age: a };
      const topProb = estimateRegionProbabilities(q)[0].prob;
      out.push({ age: a, risk: +(guardScore(q, topProb) * 100).toFixed(2) });
    }
    return out;
  }, [p]);

  const probData = probs.map((r) => ({
    name: t(`class.${r.cls}`),
    cls: r.cls,
    pct: +(r.prob * 100).toFixed(2),
    fill: REGION_COLORS[r.cls] ?? "var(--color-primary)",
  }));

  const radarData = [
    { axis: t("spec.cardiology"), value: +multi.cardiology.pct.toFixed(1) },
    { axis: t("spec.nephrology"), value: +multi.nephrology.pct.toFixed(1) },
    { axis: t("spec.infection"),  value: +multi.infection.pct.toFixed(1) },
  ];

  // Normalized 0–100 lab profile (each ratio vs a "reference high")
  const labsData = [
    { axis: t("field.lab_crp"),       value: Math.min(100, (p.lab_crp / 100) * 100) },
    { axis: t("field.lab_glukoz"),    value: Math.min(100, (p.lab_glukoz / 250) * 100) },
    { axis: t("field.lab_kreatinin"), value: Math.min(100, (p.lab_kreatinin / 3) * 100) },
    { axis: t("field.lab_albumin"),   value: Math.min(100, ((5 - Math.min(p.lab_albumin, 5)) / 4) * 100) },
    { axis: t("field.age"),           value: Math.min(100, (p.age / 90) * 100) },
  ].map((d) => ({ ...d, value: +d.value.toFixed(1) }));

  return (
    <div id="plot" className="glass rounded-2xl p-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">{t("plot.title")}</h3>
          <p className="text-xs text-muted-foreground">{t("plot.sub")}</p>
        </div>
      </div>

      <div className="liquid-dock mb-5 flex w-full gap-1 overflow-x-auto p-1.5">
        <span className="liquid-dock-shine" />
        {tabs.map(({ key, labelKey, Icon }) => {
          const active = mode === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className="liquid-pill shrink-0 whitespace-nowrap"
              style={
                active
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
              <Icon className="h-4 w-4" />
              <span>{t(labelKey)}</span>
            </button>
          );
        })}
      </div>

      <div className="h-[340px] w-full">
        {mode === "probs" && (
          <ResponsiveContainer>
            <BarChart data={probData} margin={{ top: 10, right: 16, left: 0, bottom: 12 }}>
              <defs>
                <linearGradient id="barfade" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="currentColor" stopOpacity={1} />
                  <stop offset="100%" stopColor="currentColor" stopOpacity={0.55} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 5" stroke="color-mix(in oklab, var(--color-border) 80%, transparent)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} interval={0} angle={-12} dy={6} />
              <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} domain={[0, 100]} unit="%" />
              <Tooltip cursor={{ fill: "color-mix(in oklab, var(--color-primary) 8%, transparent)" }} contentStyle={tooltipStyle()} formatter={(v: number) => [`${v.toFixed(2)}%`, t("plot.prob")]} />
              <Bar dataKey="pct" radius={[10, 10, 4, 4]} maxBarSize={60}>
                {probData.map((d) => <Cell key={d.cls} fill={d.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}

        {mode === "radar" && (
          <ResponsiveContainer>
            <RadarChart data={radarData} outerRadius="78%">
              <PolarGrid stroke="color-mix(in oklab, var(--color-border) 80%, transparent)" />
              <PolarAngleAxis dataKey="axis" tick={{ fontSize: 12, fill: "var(--color-foreground)" }} />
              <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} />
              <Radar
                name={t("plot.specRisk")}
                dataKey="value"
                stroke="var(--color-primary)"
                fill="var(--color-primary)"
                fillOpacity={0.3}
                strokeWidth={2}
              />
              <Tooltip contentStyle={tooltipStyle()} formatter={(v: number) => [`${v.toFixed(1)}%`, t("plot.specRisk")]} />
              <Legend wrapperStyle={{ fontSize: 12, color: "var(--color-muted-foreground)" }} />
            </RadarChart>
          </ResponsiveContainer>
        )}

        {mode === "curve" && (
          <ResponsiveContainer>
            <LineChart data={curve} margin={{ top: 10, right: 18, left: 0, bottom: 12 }}>
              <defs>
                <linearGradient id="riskline" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="var(--risk-low)" />
                  <stop offset="55%" stopColor="var(--risk-mid)" />
                  <stop offset="100%" stopColor="var(--risk-high)" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 5" stroke="color-mix(in oklab, var(--color-border) 80%, transparent)" />
              <XAxis dataKey="age" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} label={{ value: t("field.age"), position: "insideBottom", offset: -2, fill: "var(--color-muted-foreground)", fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} domain={[0, 100]} unit="%" />
              <ReferenceArea y1={0} y2={35} fill="var(--risk-low)" fillOpacity={0.06} />
              <ReferenceArea y1={35} y2={65} fill="var(--risk-mid)" fillOpacity={0.06} />
              <ReferenceArea y1={65} y2={100} fill="var(--risk-high)" fillOpacity={0.08} />
              <ReferenceLine x={p.age} stroke="var(--color-primary)" strokeDasharray="4 4" label={{ value: `${t("field.age")} ${p.age}`, fill: "var(--color-primary)", fontSize: 11, position: "top" }} />
              <Tooltip contentStyle={tooltipStyle()} formatter={(v: number) => [`${v.toFixed(1)}%`, t("plot.risk")]} labelFormatter={(l) => `${t("field.age")}: ${l}`} />
              <Line type="monotone" dataKey="risk" stroke="url(#riskline)" strokeWidth={3} dot={false} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        )}

        {mode === "labs" && (
          <ResponsiveContainer>
            <RadarChart data={labsData} outerRadius="78%">
              <PolarGrid stroke="color-mix(in oklab, var(--color-border) 80%, transparent)" />
              <PolarAngleAxis dataKey="axis" tick={{ fontSize: 11, fill: "var(--color-foreground)" }} />
              <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} />
              <Radar
                name={t("plot.labProfile")}
                dataKey="value"
                stroke="var(--color-primary)"
                fill="var(--color-primary)"
                fillOpacity={0.28}
                strokeWidth={2}
              />
              <Tooltip contentStyle={tooltipStyle()} formatter={(v: number) => [`${v.toFixed(1)} / 100`, t("plot.labProfile")]} />
            </RadarChart>
          </ResponsiveContainer>
        )}
      </div>

      <p className="mt-3 text-[10px] text-muted-foreground">{t("plot.foot")}</p>
    </div>
  );
}
