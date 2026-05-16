import { useEffect, useState } from "react";

export function ConfirmModal({
  open,
  title,
  description,
  warnings,
  confirmLabel = "Evet",
  cancelLabel = "Hayır",
  tone = "red",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  warnings?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "red" | "blue";
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [show, setShow] = useState(false);
  const [render, setRender] = useState(false);

  useEffect(() => {
    if (open) {
      setRender(true);
      const t = window.setTimeout(() => setShow(true), 10);
      return () => window.clearTimeout(t);
    } else {
      setShow(false);
      const t = window.setTimeout(() => setRender(false), 220);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  if (!render) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 transition-opacity duration-200 ${
        show ? "opacity-100" : "opacity-0"
      }`}
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" />
      <div
        onClick={(e) => e.stopPropagation()}
        className={`confirm-card relative transition-all duration-200 ${
          show ? "scale-100 opacity-100 translate-y-0" : "scale-95 opacity-0 translate-y-2"
        }`}
      >
        <svg
          id="cookieSvg"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
        >
          <g>
            <path
              d="M12 2 L13.5 8.5 L20 10 L13.5 11.5 L12 18 L10.5 11.5 L4 10 L10.5 8.5 Z"
              fill={tone === "blue" ? "#2563eb" : "#dc2626"}
            />
            <circle cx="12" cy="10" r="2" fill={tone === "blue" ? "#2563eb" : "#dc2626"} />
          </g>
        </svg>
        <h3 className="confirm-heading">{title}</h3>
        <p className="confirm-description">{description}</p>
        {warnings && warnings.length > 0 && (
          <ul className="confirm-warnings">
            {warnings.map((w) => (
              <li key={w}>• {w}</li>
            ))}
          </ul>
        )}
        <div className="confirm-buttons">
          <button type="button" className={`confirm-accept ${tone === "blue" ? "is-blue" : ""}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
          <button type="button" className="confirm-decline" onClick={onCancel}>
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
