# Performance

Production build reports gzip sizes in the Vite output. Parsing, DOCX export and local AI are loaded on demand. The AI worker is a large separate asset and is not in the initial shell cache. The offline shell caches static application assets only, never API responses. Browser and field performance budgets remain subject to measured device and network testing.
