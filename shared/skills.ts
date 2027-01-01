export const dictionaryVersion = "skills-v1";
export const skills: Record<string, string[]> = {
  JavaScript: ["javascript", "ecmascript"],
  TypeScript: ["typescript"],
  React: ["react", "react.js", "reactjs"],
  "Next.js": ["next.js", "nextjs"],
  "Node.js": ["node.js", "nodejs"],
  Python: ["python"],
  Java: ["java"],
  Kotlin: ["kotlin"],
  Android: ["android"],
  "Jetpack Compose": ["jetpack compose"],
  SQL: ["sql"],
  PostgreSQL: ["postgresql", "postgres"],
  MongoDB: ["mongodb", "mongo"],
  Redis: ["redis"],
  Docker: ["docker"],
  Kubernetes: ["kubernetes", "k8s"],
  AWS: ["aws", "amazon web services"],
  "Google Cloud": ["google cloud", "gcp"],
  Git: ["git"],
  HTML: ["html", "html5"],
  CSS: ["css", "css3"],
  "Tailwind CSS": ["tailwind", "tailwind css"],
  Express: ["express.js", "expressjs"],
  FastAPI: ["fastapi"],
  Django: ["django"],
  REST: ["rest api", "restful", "rest apis"],
  "Machine learning": ["machine learning", "ml"],
  PyTorch: ["pytorch"],
  TensorFlow: ["tensorflow"],
  "Generative AI": ["generative ai", "genai"],
  RAG: ["rag", "retrieval augmented generation"],
  Figma: ["figma"],
  "UX design": ["ux design", "user experience design"],
  Excel: ["excel"],
  "Financial modelling": ["financial modelling", "financial modeling"],
  SEO: ["seo"],
  Marketing: ["marketing"],
  "Project management": ["project management"],
  Leadership: ["leadership"],
  Communication: ["communication"],
  "C++": ["c++"],
  "C#": ["c#"],
  R: ["r programming", "r language"],
  C: ["c programming", "c language"],
};
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function findSkills(
  text: string,
): { name: string; start: number; end: number; evidence: string }[] {
  return Object.entries(skills).flatMap(([name, aliases]) => {
    const re = new RegExp(
      "(^|[^a-z0-9+#])(" +
        [...aliases]
          .sort((a, b) => b.length - a.length)
          .map(escape)
          .join("|") +
        ")(?![a-z0-9+#])",
      "i",
    );
    const match = re.exec(text);
    if (!match) return [];
    const start = match.index + match[1].length;
    return [{ name, start, end: start + match[2].length, evidence: match[2] }];
  });
}
export function normalizeSkill(value: string): string | undefined {
  const input = value.trim().toLowerCase();
  return Object.entries(skills).find(
    ([name, aliases]) =>
      name.toLowerCase() === input || aliases.includes(input),
  )?.[0];
}
