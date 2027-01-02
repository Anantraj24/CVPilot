# Known issues and release blockers

See [KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md) for user-facing limits and
[FINAL_AUDIT](FINAL_AUDIT.md) for release gates.

- Google OAuth and Turnstile need owner-configured staging credentials and
  end-to-end provider verification. No production resources have been created.
- WebGPU inference and cancellation need testing on supported physical hardware.
- Real signed-in cross-browser sync, conflict and offline recovery still need
  staging verification.
- Screen-reader, mobile Safari and external PDF-reader checks remain open.
- Scanned PDFs are not supported; complex layouts require review.
- Independent security review and Cloudflare quota review remain open.
