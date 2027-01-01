# Optional product metrics

Metrics are off by default. The local Settings toggle opts this browser into
local daily counts and, while signed in, sends fixed event names to the
authenticated API. No resume content, job text, device fingerprint or identifier
is included in the event payload. Server aggregates contain only UTC day,
event name and count. Authentication and short-lived rate-limit records are
separate from the aggregate table.

| Event                  | Meaning                            |
| ---------------------- | ---------------------------------- |
| workspace_activated    | Metrics enabled in settings        |
| resume_imported        | Confirmed local import saved       |
| match_saved            | Local match review saved           |
| suggestion_helpful     | User marked a proposal helpful     |
| suggestion_not_helpful | User marked a proposal not helpful |

Local counts are cleared when sharing is disabled or local data is cleared.
Counts older than 30 days are pruned on recording. Server aggregates are pruned
on writes and by the daily 03:00 UTC Worker cron. The owner must verify the
cron is enabled after an approved deployment. No third-party analytics are used.

The local development diagnostics route is `/app/dev/diagnostics`; it is not
registered in production and only displays local browser counts on loopback.
