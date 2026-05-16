import type { PatientRecord } from "@/lib/medguard";

export type ClinicalSignal = {
  key: string;
  label: string;
  severity: "low" | "medium" | "high";
};

export type ClinicalInsightResult = {
  insight: string;
  detectedSignals: ClinicalSignal[];
  riskTone: "low" | "medium" | "high";
};

const TEMPLATES: Record<string, string[]> = {
  high: [
    "Kritik klinik göstergeler hastanın yüksek risk profiline yaklaştığını gösteriyor.",
    "Yoğun klinik bulgular ve takip ihtiyacı nedeniyle hasta yüksek öncelikli değerlendirilmelidir.",
    "Risk paterni, yakın izlem ve dikkatli klinik değerlendirme gerektiren bir tabloya işaret ediyor.",
  ],
  medium: [
    "Orta düzey klinik risk paterni tespit edildi; takip sürecinde ek bulgular izlenmelidir.",
    "Mevcut bulgular orta riskli bir hasta profili oluşturuyor.",
    "Klinik veriler, hastanın kontrol altında izlenmesi gereken bir risk seviyesinde olduğunu gösteriyor.",
  ],
  low: [
    "Belirgin yüksek risk göstergesi saptanmadı; mevcut profil düşük riskle uyumludur.",
    "Klinik sinyaller düşük riskli hasta profiline daha yakın görünmektedir.",
    "Mevcut verilerde acil yüksek risk paterni öne çıkmamaktadır.",
  ],
  metastasis: [
    "Metastazla ilişkili bulgular risk skoruna anlamlı katkı sağlıyor.",
    "Sekonder yayılım göstergeleri klinik karmaşıklığı artırıyor.",
    "Metastatik patern, hasta önceliklendirmesinde önemli bir risk faktörü olarak değerlendirilmelidir.",
  ],
  highCrp: [
    "Yüksek CRP değeri inflamatuvar yükün arttığını düşündürmektedir.",
    "CRP seviyesindeki artış klinik risk değerlendirmesinde dikkat çekiyor.",
    "İnflamasyon göstergeleri risk profilini yükselten faktörler arasında yer alıyor.",
  ],
  lowAlbumin: [
    "Düşük albümin değeri genel klinik kırılganlık açısından dikkat çekmektedir.",
    "Albümin düşüklüğü, hastanın sistemik durumuyla ilişkili ek risk sinyali oluşturuyor.",
    "Beslenme ve sistemik rezerv göstergesi olarak albümin seviyesi izlem gerektiriyor.",
  ],
  treatmentBurden: [
    "Yoğun tedavi ve işlem geçmişi klinik karmaşıklığı artırıyor.",
    "Çoklu işlem/ilaç yükü hasta yönetiminde ek dikkat gerektiriyor.",
    "Tedavi yoğunluğu, risk skorunu etkileyen önemli bileşenlerden biri olarak öne çıkıyor.",
  ],
  multiDept: [
    "Birden fazla bölüm ilişkisi, hastanın multidisipliner yönetimini gerektiriyor.",
    "Çoklu bölüm katılımı klinik tablonun karmaşıklığına işaret ediyor.",
  ],
  highCreatinine: [
    "Kreatinin yüksekliği renal fonksiyon açısından dikkatli izlem gerektiriyor.",
    "Böbrek fonksiyon göstergelerindeki sapma ek risk faktörü oluşturuyor.",
  ],
  highGlucose: [
    "Glukoz değerlerindeki yükseklik metabolik kontrol açısından izlem gerektiriyor.",
    "Hiperglisemik eğilim genel risk profiline katkı sağlıyor.",
  ],
};

function pickDeterministic(pool: string[], seed: number): string {
  return pool[Math.abs(seed) % pool.length];
}

function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return h;
}

export function generateClinicalInsight(p: PatientRecord): ClinicalInsightResult {
  const seed = hashId(p.patient_id ?? "P-0");
  const signals: ClinicalSignal[] = [];

  const risk = p.risk_score ?? 0;
  const riskTone: "low" | "medium" | "high" =
    risk >= 0.65 ? "high" : risk >= 0.35 ? "medium" : "low";

  // Detect signals
  if (p.kw_metastaz) signals.push({ key: "metastasis", label: "Metastasis signal", severity: "high" });
  if (p.kw_kemoterapi) signals.push({ key: "chemo", label: "Chemotherapy", severity: "medium" });
  if (p.kw_radyoterapi) signals.push({ key: "radio", label: "Radiotherapy", severity: "medium" });
  if (p.kw_diyabet) signals.push({ key: "dm", label: "Diabetes", severity: "medium" });
  if (p.kw_hipertansiyon) signals.push({ key: "htn", label: "Hypertension", severity: "medium" });
  if (p.lab_crp >= 50) signals.push({ key: "crp", label: "High CRP", severity: "high" });
  else if (p.lab_crp >= 20) signals.push({ key: "crp", label: "Elevated CRP", severity: "medium" });
  if (p.lab_albumin < 3.2) signals.push({ key: "alb", label: "Low albumin", severity: "high" });
  else if (p.lab_albumin < 3.5) signals.push({ key: "alb", label: "Borderline albumin", severity: "medium" });
  if (p.lab_kreatinin > 1.4) signals.push({ key: "kreat", label: "Creatinine ↑", severity: "high" });
  if (p.lab_glukoz > 180) signals.push({ key: "glu", label: "High glucose", severity: "medium" });
  if ((p.order_ilac_count ?? 0) >= 10) signals.push({ key: "rx", label: "Treatment burden", severity: "medium" });
  if ((p.department_count ?? 0) >= 5) signals.push({ key: "dept", label: "Multiple departments", severity: "medium" });
  if (p.kw_genetic_test) signals.push({ key: "gtest", label: "Genetic test on file", severity: "low" });
  if (riskTone === "low" && signals.length === 0)
    signals.push({ key: "lowRisk", label: "Low-risk profile", severity: "low" });

  // Build sentences (2-4)
  const sentences: string[] = [];
  sentences.push(pickDeterministic(TEMPLATES[riskTone], seed));

  if (p.kw_metastaz) sentences.push(pickDeterministic(TEMPLATES.metastasis, seed + 1));
  if (p.lab_crp >= 50) sentences.push(pickDeterministic(TEMPLATES.highCrp, seed + 2));
  else if (p.lab_crp >= 20 && sentences.length < 3) sentences.push(pickDeterministic(TEMPLATES.highCrp, seed + 2));
  if (p.lab_albumin < 3.5 && sentences.length < 4) sentences.push(pickDeterministic(TEMPLATES.lowAlbumin, seed + 3));
  if ((p.order_ilac_count ?? 0) >= 10 && sentences.length < 4)
    sentences.push(pickDeterministic(TEMPLATES.treatmentBurden, seed + 4));
  if ((p.department_count ?? 0) >= 5 && sentences.length < 4)
    sentences.push(pickDeterministic(TEMPLATES.multiDept, seed + 5));
  if (p.lab_kreatinin > 1.4 && sentences.length < 4)
    sentences.push(pickDeterministic(TEMPLATES.highCreatinine, seed + 6));
  if (p.lab_glukoz > 180 && sentences.length < 4)
    sentences.push(pickDeterministic(TEMPLATES.highGlucose, seed + 7));

  const insight = sentences.slice(0, 4).join(" ");

  return { insight, detectedSignals: signals.slice(0, 8), riskTone };
}
