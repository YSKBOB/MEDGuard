import { Activity, Brain, Layers, Database, UserPlus, Stethoscope, BrainCircuit, Info, HelpCircle, Mail, LineChart } from "lucide-react";
import { useEffect, useState, type MouseEvent } from "react";
import { useI18n } from "@/lib/i18n";

function smoothScroll(e: MouseEvent<HTMLAnchorElement>, id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  history.replaceState(null, "", `#${id}`);
}

type IconType = typeof Activity;

function Pill({ id, label, Icon, collapsed }: { id: string; label: string; Icon: IconType; collapsed: boolean }) {
  return (
    <a
      href={`#${id}`}
      onClick={(e) => smoothScroll(e, id)}
      className={`liquid-pill group dock-item ${collapsed ? "dock-item-collapsed" : ""}`}
    >
      <Icon className="h-5 w-5 transition-transform duration-300 group-hover:scale-110" />
      <span className="mt-0.5 hidden sm:block whitespace-nowrap">{label}</span>
    </a>
  );
}

export function NavDock() {
  const { t } = useI18n();
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return (
    <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
      <div className="liquid-dock">
        <div className="liquid-dock-shine" aria-hidden />
        <div className="relative flex items-center gap-1">
          <Pill id="about" label={t("nav.about")} Icon={Info} collapsed={false} />
          <Pill id="add" label={t("nav.patientrisk")} Icon={Stethoscope} collapsed={!wide} />
          <Pill id="risk" label={t("nav.risk")} Icon={Activity} collapsed={wide} />
          <Pill id="add" label={t("nav.add")} Icon={UserPlus} collapsed={wide} />
          <Pill id="plot" label={t("nav.plot")} Icon={LineChart} collapsed={false} />
          <Pill id="dataset" label={t("nav.dataset")} Icon={Database} collapsed={false} />
          <Pill id="model" label={t("nav.model")} Icon={Brain} collapsed={wide} />
          <Pill id="classes" label={t("nav.classes")} Icon={Layers} collapsed={wide} />
          <Pill id="model" label={t("nav.modelclasses")} Icon={BrainCircuit} collapsed={!wide} />
          <Pill id="faq" label={t("nav.faq")} Icon={HelpCircle} collapsed={false} />
          <Pill id="contact" label={t("nav.contact")} Icon={Mail} collapsed={false} />
        </div>
      </div>
    </div>
  );
}
