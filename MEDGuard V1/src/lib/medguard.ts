import meta from "@/data/medguard_meta.json";

export const MODEL_META = meta;

export type PatientInput = {
  age: number;
  is_male: 0 | 1;
  lab_crp: number;
  lab_glukoz: number;
  lab_kreatinin: number;
  lab_albumin: number;
  kw_metastaz: 0 | 1;
  kw_kemoterapi: 0 | 1;
  kw_radyoterapi: 0 | 1;
  kw_diyabet: 0 | 1;
  kw_hipertansiyon: 0 | 1;
  department_count: number;
  order_ilac_count: number;
  genetic_test_count: number;
  /** Binary: 1 = genetic test performed, 0 = not performed */
  kw_genetic_test: 0 | 1;
  missing_rate: number;
};

export type PatientRecord = PatientInput & {
  patient_id: string;
  created_at: string;
  predicted_class: string;        // 4-class anatomic region
  predicted_subtype?: string;     // 11-class detailed subtype (optional)
  risk_score: number;
  risk_label: "Düşük" | "Orta" | "Yüksek";
};

// 4-class anatomic regions + 11-class subtypes share this map.
// UI uses i18n keys (class.<key>) for translation; this is a fallback.
export const CLASS_LABELS: Record<string, string> = {
  gastrointestinal: "Gastrointestinal",
  urogenital: "Ürogenital",
  toraks_jineko: "Toraks–Jineko",
  kontrol: "Kontrol / Sağlıklı",
  akciger_ca: "Akciğer Ca",
  karaciger_ca: "Karaciğer Ca",
  kolon_ca: "Kolon Ca",
  meme_ca: "Meme Ca",
  mesane_ca: "Mesane Ca",
  mide_ca: "Mide Ca",
  other: "Diğer / Belirsiz",
  over_ca: "Over Ca",
  pankreas_ca: "Pankreas Ca",
  prostat_ca: "Prostat Ca",
  renal_ca: "Renal Ca",
};

export const REGION_COLORS: Record<string, string> = {
  kontrol: "#22c55e",
  gastrointestinal: "#f97316",
  urogenital: "#8b5cf6",
  toraks_jineko: "#ec4899",
};

// ---------- Heuristic predictor (client-side, mirrors backend shape) ----------

export function guardScore(p: PatientInput, probaMax: number): number {
  let c = 0;
  c += Math.min(p.age / 90, 1) * 0.18;
  c += Math.min(p.lab_crp / 120, 1) * 0.22;
  c += Math.min(p.lab_glukoz / 280, 1) * 0.12;
  c += Math.min(p.lab_kreatinin / 4, 1) * 0.14;
  c += (1 - Math.min(p.lab_albumin / 5, 1)) * 0.14;
  c += p.missing_rate * 0.1;
  c += probaMax * 0.1;
  // Genetic test performed → small clinical-decision-support uplift (already-flagged patient)
  if (p.kw_genetic_test) c += 0.04;
  return Math.max(0, Math.min(c, 1));
}

export function riskLabel(score: number): { label: "Düşük" | "Orta" | "Yüksek"; tone: "low" | "mid" | "high" } {
  if (score < 0.35) return { label: "Düşük", tone: "low" };
  if (score < 0.65) return { label: "Orta", tone: "mid" };
  return { label: "Yüksek", tone: "high" };
}

// 4-class anatomic region probabilities
export function estimateRegionProbabilities(p: PatientInput): { cls: string; prob: number }[] {
  const base: Record<string, number> = {
    kontrol: 1,
    gastrointestinal: 1,
    urogenital: 1,
    toraks_jineko: 1,
  };
  if (p.age >= 60 && p.is_male) {
    base.urogenital += 2.5;
    base.gastrointestinal += 1.5;
  }
  if (p.age >= 50 && !p.is_male) base.toraks_jineko += 2.5;
  if (p.age >= 65) {
    base.gastrointestinal += 1.2;
    base.toraks_jineko += 0.8;
  }
  if (p.lab_kreatinin > 1.4) base.urogenital += 2.0;
  if (p.lab_albumin < 3.2) base.gastrointestinal += 1.5;
  if (p.lab_crp > 40) {
    base.toraks_jineko += 0.8;
    base.gastrointestinal += 0.6;
  }
  if (p.kw_metastaz) {
    base.gastrointestinal += 1.5;
    base.toraks_jineko += 1.0;
  }
  if (p.kw_kemoterapi || p.kw_radyoterapi) {
    base.gastrointestinal += 0.8;
    base.toraks_jineko += 0.8;
  }
  if (p.department_count <= 2 && p.order_ilac_count <= 3) base.kontrol += 2.5;

  const sum = Object.values(base).reduce((a, b) => a + b, 0);
  return Object.entries(base)
    .map(([cls, v]) => ({ cls, prob: v / sum }))
    .sort((a, b) => b.prob - a.prob);
}

// 11-class subtype probabilities (legacy / detailed)
export function estimateSubtypeProbabilities(p: PatientInput): { cls: string; prob: number }[] {
  const base: Record<string, number> = {};
  for (const c of MODEL_META.subtypes) base[c] = 1;
  if (p.age >= 60) {
    base.prostat_ca += p.is_male ? 2.2 : 0;
    base.akciger_ca += 1.8;
    base.kolon_ca += 1.4;
    base.mide_ca += 1.2;
  }
  if (p.age >= 50 && !p.is_male) {
    base.meme_ca += 2.5;
    base.over_ca += 1.6;
  }
  if (p.lab_kreatinin > 1.4) base.renal_ca += 2.2;
  if (p.lab_glukoz > 180) {
    base.pankreas_ca += 1.5;
    base.karaciger_ca += 0.8;
  }
  if (p.lab_albumin < 3.2) {
    base.pankreas_ca += 1.2;
    base.karaciger_ca += 1.0;
    base.mide_ca += 0.8;
  }
  if (p.lab_crp > 40) {
    base.akciger_ca += 0.8;
    base.kolon_ca += 0.6;
  }
  if (p.kw_metastaz) {
    base.akciger_ca += 1.0;
    base.karaciger_ca += 1.2;
    base.kolon_ca += 0.8;
  }
  if (p.kw_kemoterapi) {
    base.meme_ca += 0.6;
    base.kolon_ca += 0.6;
    base.akciger_ca += 0.6;
  }
  if (p.kw_radyoterapi) {
    base.prostat_ca += 0.8;
    base.meme_ca += 0.6;
  }
  base.other += Math.max(0, 2 - p.department_count * 0.3);
  if (p.kw_genetic_test || (p.genetic_test_count ?? 0) > 0) base.meme_ca += 0.5;

  const sum = Object.values(base).reduce((a, b) => a + b, 0);
  return Object.entries(base)
    .map(([cls, v]) => ({ cls, prob: v / sum }))
    .sort((a, b) => b.prob - a.prob);
}

// Backwards compat: existing components import estimateClassProbabilities.
// Returns the 4-class anatomic probabilities (primary task).
export function estimateClassProbabilities(p: PatientInput) {
  return estimateRegionProbabilities(p);
}

export type SpecialtyResult = {
  pct: number;
  isHigh: boolean;
  macroF1: number;
  auc: number | null;
};
export type MultiSpecialty = {
  cardiology: SpecialtyResult;
  nephrology: SpecialtyResult;
  infection: SpecialtyResult;
};

export function estimateMultiSpecialty(p: PatientInput): MultiSpecialty {
  // Heuristic high-risk probabilities for each specialty
  let card = 0.1;
  card += p.age >= 65 ? 0.25 : p.age >= 50 ? 0.12 : 0;
  card += p.kw_hipertansiyon ? 0.2 : 0;
  card += p.kw_diyabet ? 0.12 : 0;
  card += p.lab_crp > 30 ? 0.1 : 0;
  card = Math.min(card, 0.95);

  let neph = 0.05;
  neph += p.lab_kreatinin > 1.4 ? 0.45 : p.lab_kreatinin > 1.1 ? 0.18 : 0;
  neph += p.lab_albumin < 3.2 ? 0.15 : 0;
  neph += p.kw_diyabet ? 0.12 : 0;
  neph += p.age >= 70 ? 0.1 : 0;
  neph = Math.min(neph, 0.95);

  let inf = 0.06;
  inf += p.lab_crp > 80 ? 0.55 : p.lab_crp > 40 ? 0.3 : p.lab_crp > 20 ? 0.12 : 0;
  inf += p.lab_albumin < 3.0 ? 0.1 : 0;
  inf += p.age >= 75 ? 0.08 : 0;
  inf = Math.min(inf, 0.95);

  const s = MODEL_META.specialties;
  return {
    cardiology: { pct: card * 100, isHigh: card >= 0.5, macroF1: s.cardiology.macro_f1, auc: s.cardiology.auc },
    nephrology: { pct: neph * 100, isHigh: neph >= 0.5, macroF1: s.nephrology.macro_f1, auc: s.nephrology.auc },
    infection:  { pct: inf  * 100, isHigh: inf  >= 0.5, macroF1: s.infection.macro_f1,  auc: s.infection.auc  },
  };
}

export function clinicalAlerts(p: PatientInput): string[] {
  // Returns i18n keys; UI translates them.
  const a: string[] = [];
  if (p.lab_crp > 30) a.push("alert.crp");
  if (p.lab_albumin < 3.5) a.push("alert.albumin");
  if (p.lab_kreatinin > 1.4) a.push("alert.kreatinin");
  if (p.age >= 70) a.push("alert.age");
  if (p.lab_glukoz > 200) a.push("alert.glukoz");
  return a;
}

// ---------- Synthetic seed dataset + patient store ----------

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pad(n: number, w = 5) { return n.toString().padStart(w, "0"); }

export function generateSeedDataset(n = MODEL_META.rows): PatientRecord[] {
  const rand = mulberry32(42);
  const out: PatientRecord[] = [];
  const baseTime = Date.UTC(2024, 0, 1);
  for (let i = 0; i < n; i++) {
    const is_male: 0 | 1 = rand() < 0.5 ? 1 : 0;
    const p: PatientInput = {
      age: Math.round(20 + rand() * 70),
      is_male,
      lab_crp: +(rand() * 80).toFixed(1),
      lab_glukoz: Math.round(70 + rand() * 200),
      lab_kreatinin: +(0.5 + rand() * 3).toFixed(2),
      lab_albumin: +(2.5 + rand() * 2.5).toFixed(2),
      kw_metastaz: rand() < 0.18 ? 1 : 0,
      kw_kemoterapi: rand() < 0.22 ? 1 : 0,
      kw_radyoterapi: rand() < 0.18 ? 1 : 0,
      kw_diyabet: rand() < 0.25 ? 1 : 0,
      kw_hipertansiyon: rand() < 0.3 ? 1 : 0,
      department_count: 1 + Math.floor(rand() * 6),
      order_ilac_count: Math.floor(rand() * 15),
      genetic_test_count: Math.floor(rand() * 3),
      kw_genetic_test: rand() < 0.25 ? 1 : 0,
      missing_rate: +(rand() * 0.3).toFixed(2),
    };
    const region = estimateRegionProbabilities(p);
    const sub = estimateSubtypeProbabilities(p);
    const score = guardScore(p, region[0].prob);
    const r = riskLabel(score);
    out.push({
      ...p,
      patient_id: `P-${pad(i + 1)}`,
      created_at: new Date(baseTime + i * 3600_000).toISOString(),
      predicted_class: region[0].cls,
      predicted_subtype: sub[0].cls,
      risk_score: +score.toFixed(3),
      risk_label: r.label,
    });
  }
  return out;
}

// v2 store key — bumped so old 11-class records get regenerated
const STORE_KEY = "medguard_patients_v2";

export function loadPatients(): PatientRecord[] {
  if (typeof window === "undefined") return generateSeedDataset();
  const raw = window.localStorage.getItem(STORE_KEY);
  if (!raw) {
    const seed = generateSeedDataset();
    window.localStorage.setItem(STORE_KEY, JSON.stringify(seed));
    return seed;
  }
  try { return JSON.parse(raw) as PatientRecord[]; }
  catch {
    const seed = generateSeedDataset();
    window.localStorage.setItem(STORE_KEY, JSON.stringify(seed));
    return seed;
  }
}

export function savePatients(list: PatientRecord[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORE_KEY, JSON.stringify(list));
}

export function buildRecord(p: PatientInput, customId?: string, existingCount = 0): PatientRecord {
  const region = estimateRegionProbabilities(p);
  const sub = estimateSubtypeProbabilities(p);
  const score = guardScore(p, region[0].prob);
  const r = riskLabel(score);
  return {
    ...p,
    patient_id: customId?.trim() || `P-${pad(existingCount + 1)}`,
    created_at: new Date().toISOString(),
    predicted_class: region[0].cls,
    predicted_subtype: sub[0].cls,
    risk_score: +score.toFixed(3),
    risk_label: r.label,
  };
}
