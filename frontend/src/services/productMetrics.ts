import { db } from "../storage/workspace";
import { api, currentUser } from "./cloudApi";
import type { ProductEvent } from "../../../shared/productEvents";

const storageKey = "cvpilot-local-metrics";
type Counts = Record<string, Partial<Record<ProductEvent, number>>>;

export function localMetrics(): Counts {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return value && typeof value === "object" && !Array.isArray(value)
      ? (value as Counts)
      : {};
  } catch {
    return {};
  }
}

export function clearLocalMetrics() {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    /* Storage may be unavailable. */
  }
}

export async function recordFeature(event: ProductEvent) {
  try {
    const settings = await db.settings.get("profile");
    if (!settings?.shareUsageMetrics) return;
    const day = new Date().toISOString().slice(0, 10);
    const cutoff = new Date(Date.now() - 30 * 86400000)
      .toISOString()
      .slice(0, 10);
    const counts = localMetrics();
    for (const key of Object.keys(counts)) if (key < cutoff) delete counts[key];
    counts[day] = { ...counts[day], [event]: (counts[day]?.[event] || 0) + 1 };
    localStorage.setItem(storageKey, JSON.stringify(counts));
    if (!navigator.onLine) return;
    const user = await currentUser();
    if (user) await api("/metrics", "POST", { event }, user.id);
  } catch {
    /* Metrics must never interrupt the user's work. */
  }
}
