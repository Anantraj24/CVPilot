import { readFileSync } from "node:fs";

const report = JSON.parse(
  readFileSync("dist/client/client/bundle-budget.json", "utf8"),
);
const budgets = {
  initialJavaScriptGzip: 250 * 1024,
  initialCssGzip: 50 * 1024,
};
for (const [name, limit] of Object.entries(budgets)) {
  const bytes = report[name];
  if (!Number.isFinite(bytes) || bytes > limit) {
    console.error(`${name}: ${bytes} bytes exceeds ${limit} byte budget`);
    process.exitCode = 1;
  } else {
    console.log(`${name}: ${bytes} / ${limit} bytes gzip`);
  }
}
