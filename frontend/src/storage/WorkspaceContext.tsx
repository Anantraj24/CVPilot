import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  db,
  defaultSettings,
  storageError,
  type LocalResume,
  type LocalJob,
  type SavedAnalysis,
  type Settings,
} from "./workspace";

type WorkspaceData = {
  resumes: LocalResume[];
  jobs: LocalJob[];
  analyses: SavedAnalysis[];
  settings: Settings;
};
type WorkspaceContextValue = WorkspaceData & {
  refresh: () => Promise<void>;
  error: string;
  ready: boolean;
};
const Context = createContext<WorkspaceContextValue | null>(null);
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WorkspaceData>({
    resumes: [],
    jobs: [],
    analyses: [],
    settings: defaultSettings,
  });
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const [resumes, jobs, analyses, settings] = await Promise.all([
        db.resumes.orderBy("updatedAt").reverse().toArray(),
        db.jobs.orderBy("updatedAt").reverse().toArray(),
        db.analyses.orderBy("createdAt").reverse().toArray(),
        db.settings.get("profile"),
      ]);
      setData({
        resumes,
        jobs,
        analyses,
        settings: settings ?? defaultSettings,
      });
      setError("");
    } catch (e) {
      setError(storageError(e));
    } finally {
      setReady(true);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme =
        data.settings.theme === "system"
          ? media.matches
            ? "dark"
            : "light"
          : data.settings.theme;
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [data.settings.theme]);
  return (
    <Context.Provider value={{ ...data, refresh, error, ready }}>
      {children}
    </Context.Provider>
  );
}
export function useWorkspace() {
  const context = useContext(Context);
  if (!context) throw new Error("Workspace provider missing");
  return context;
}
