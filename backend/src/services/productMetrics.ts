import type { Env } from "../types";
import type { ProductEvent } from "../../../shared/productEvents";

export async function pruneProductMetrics(env: Env, now = Date.now()) {
  const cutoff = new Date(now - 30 * 86400000).toISOString().slice(0, 10);
  await env.DB.prepare("DELETE FROM product_metrics WHERE day < ?")
    .bind(cutoff)
    .run();
}

export async function recordProductEvent(
  env: Env,
  event: ProductEvent,
  now = Date.now(),
) {
  const day = new Date(now).toISOString().slice(0, 10);
  await env.DB.prepare(
    "INSERT INTO product_metrics (day,event,count) VALUES (?,?,1) ON CONFLICT(day,event) DO UPDATE SET count=count+1",
  )
    .bind(day, event)
    .run();
  await pruneProductMetrics(env, now);
}
