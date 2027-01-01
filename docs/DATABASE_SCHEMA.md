# Database schema

Better Auth owns identity and session tables. Application tables hold profiles, resumes, versions, jobs, analyses, recommendations, usage, feedback and audit events. Keep original file bytes out of D1. Scope each query by the authenticated user and use numbered migrations.
