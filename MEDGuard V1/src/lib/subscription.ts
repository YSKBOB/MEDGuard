const KEY = "medguard_subscription_v1";

export type Subscription = {
  tier: "solo" | "hospital";
  startedAt: string;
};

export function getSubscription(): Subscription | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Subscription) : null;
  } catch { return null; }
}

export function setSubscription(tier: Subscription["tier"]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify({ tier, startedAt: new Date().toISOString() }));
}

export function clearSubscription() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
}
