import { Home, Instagram } from "lucide-react";

export function EthosoftBadge() {
  return (
    <div className="flex items-center gap-2">
      <Tip label="Instagram" sub="@ethosoft" href="https://www.instagram.com/ethosoft/" gradient>
        <Instagram className="h-5 w-5 text-white" />
      </Tip>
      <Tip label="Ethosoft" sub="ethosoft.org" href="https://ethosoft.org">
        <Home className="h-5 w-5 text-white" />
      </Tip>
    </div>
  );
}

function Tip({
  children,
  label,
  sub,
  href,
  gradient,
}: {
  children: React.ReactNode;
  label: string;
  sub: string;
  href: string;
  gradient?: boolean;
}) {
  return (
    <div className="group relative">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-md transition hover:-translate-y-0.5 ${
          gradient
            ? "bg-[linear-gradient(45deg,#f09433_0%,#e6683c_25%,#dc2743_50%,#cc2366_75%,#bc1888_100%)]"
            : "bg-gradient-to-br from-sky-500 to-blue-600"
        }`}
      >
        {children}
      </a>
      <div className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 whitespace-nowrap rounded-xl border border-border bg-card px-3 py-2 text-xs opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
        <div className="font-bold text-foreground">{label === "Instagram" ? "Ethosoft" : label}</div>
        <div className="text-muted-foreground">{sub}</div>
      </div>
    </div>
  );
}
