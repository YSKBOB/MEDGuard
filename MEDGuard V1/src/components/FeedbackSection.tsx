import { useState } from "react";
import { Mail, Send, Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const STORE_KEY = "medguard_feedback_v1";

export function FeedbackSection() {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    // Save locally
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      list.push({ name, email, message, at: new Date().toISOString() });
      window.localStorage.setItem(STORE_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
    // Open mail client
    const subject = encodeURIComponent("[MEDGUARD] Feedback");
    const body = encodeURIComponent(
      `${name ? `Name: ${name}\n` : ""}${email ? `Email: ${email}\n` : ""}\n${message}`
    );
    window.location.href = `mailto:help@ethosoft.org?subject=${subject}&body=${body}`;
    setSent(true);
    setTimeout(() => setSent(false), 4000);
  };

  return (
    <section id="contact" className="mb-16">
      <div className="glass rounded-2xl p-6 sm:p-8">
        <div className="mb-4 flex items-center gap-2">
          <Mail className="h-5 w-5 text-primary" />
          <h2 className="text-2xl font-bold tracking-tight text-foreground">{t("fb.title")}</h2>
        </div>
        <p className="mb-5 text-sm text-muted-foreground">{t("fb.sub")}</p>

        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
          <div className="float-group">
            <input
              className="float-input"
              placeholder=" "
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <label className="float-label">{t("fb.name")}</label>
          </div>
          <div className="float-group">
            <input
              type="email"
              className="float-input"
              placeholder=" "
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <label className="float-label">{t("fb.email")}</label>
          </div>
          <div className="float-group sm:col-span-2">
            <textarea
              className="float-input min-h-[120px] resize-y"
              placeholder=" "
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <label className="float-label">{t("fb.message")}</label>
          </div>
          <div className="sm:col-span-2 flex items-center justify-between gap-3">
            <a
              href="mailto:help@ethosoft.org"
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              help@ethosoft.org
            </a>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-md transition hover:-translate-y-0.5 hover:bg-primary/90"
            >
              {sent ? <Check className="h-4 w-4" /> : <Send className="h-4 w-4" />}
              {sent ? t("fb.sent") : t("fb.send")}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
