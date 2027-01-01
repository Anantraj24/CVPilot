import { createApp } from "./app";
export type { Env } from "./types";
import { pruneProductMetrics } from "./services/productMetrics";
import type { Env } from "./types";
import { pruneRateLimits } from "./services/workspaceService";
const app = createApp();
export default {
  fetch: app.fetch,
  scheduled: (
    _controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext,
  ) => {
    ctx.waitUntil(
      Promise.all([pruneProductMetrics(env), pruneRateLimits(env)]),
    );
  },
};
