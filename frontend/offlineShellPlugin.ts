import type { Plugin } from "vite";
import { gzipSync } from "node:zlib";

export function offlineShell(): Plugin {
  return {
    name: "cvpilot-offline-shell",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      if (this.environment.name !== "client") return;
      const assets = new Set<string>();
      function include(name: string) {
        if (assets.has(name)) return;
        const entry = bundle[name];
        if (!entry) return;
        assets.add(name);
        if (entry.type === "chunk") entry.imports.forEach(include);
      }
      Object.entries(bundle).forEach(([name, entry]) => {
        if (entry.type === "chunk" && entry.isEntry) include(name);
        if (name.endsWith(".css")) assets.add(name);
      });
      const initial = [...assets];
      // The entry imports route modules directly. Some shared route chunks have
      // no facadeModuleId, so follow entry dynamic imports rather than names.
      // Do not follow their dynamic imports: AI and exports stay on demand.
      Object.values(bundle).forEach((entry) => {
        if (entry.type === "chunk" && entry.isEntry)
          entry.dynamicImports.forEach(include);
      });
      const sizes = initial.map((name) => {
        const entry = bundle[name];
        const content = entry.type === "chunk" ? entry.code : entry.source;
        return { name, gzipBytes: gzipSync(content).length };
      });
      this.emitFile({
        type: "asset",
        fileName: "bundle-budget.json",
        source: JSON.stringify({
          initialJavaScriptGzip: sizes
            .filter((x) => x.name.endsWith(".js"))
            .reduce((n, x) => n + x.gzipBytes, 0),
          initialCssGzip: sizes
            .filter((x) => x.name.endsWith(".css"))
            .reduce((n, x) => n + x.gzipBytes, 0),
        }),
      });
      const files = [
        "/",
        "/mark.svg",
        ...Array.from(assets, (name) => "/" + name),
      ];
      const version = Array.from(assets).sort().join("|");
      const source = `
const CACHE = "cvpilot-shell-" + ${JSON.stringify(version)};
const SHELL = ${JSON.stringify(files)};
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("cvpilot-shell-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if(request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if(request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.open(CACHE).then(cache => cache.match("/")).then(response => response || Response.error())));
    return;
  }
  if(!url.pathname.startsWith("/assets/")) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const saved=await cache.match(request, {ignoreVary:true});
    if(saved)return saved;
    const response=await fetch(request);
    if(response.ok && response.type==="basic") await cache.put(request,response.clone());
    return response;
  }));
});`;
      this.emitFile({ type: "asset", fileName: "sw.js", source });
    },
  };
}
