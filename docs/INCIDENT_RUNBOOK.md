# Incident runbook

If cloud access fails, preserve local editing and inspect request IDs without logging resume data. Check Worker health, D1 availability, origin configuration and rate limits. Disable affected deployment manually if required. Do not replay writes across accounts or disable authorization. Restore from a reviewed backup only after identifying the correct database.
