import { afterEach, describe, expect, it, vi } from "vitest";
import { LocalAi } from "../frontend/src/services/localAi";

const mocks = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("@mlc-ai/web-llm", () => ({ CreateWebWorkerMLCEngine: mocks.create }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("local model cancellation", () => {
  it("does not start a worker after disposal during GPU detection", async () => {
    let finish!: (value: { features: Set<string> }) => void;
    const adapter = new Promise<{ features: Set<string> }>((resolve) => {
      finish = resolve;
    });
    const worker = vi.fn();
    vi.stubGlobal("navigator", { gpu: { requestAdapter: () => adapter } });
    vi.stubGlobal("Worker", worker);
    const ai = new LocalAi();
    const pending = ai.initialize(() => {});
    await ai.dispose();
    finish({ features: new Set(["shader-f16"]) });
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(worker).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("does not retain an engine that resolves after disposal", async () => {
    let finish!: (value: object) => void;
    const engine = new Promise<object>((resolve) => {
      finish = resolve;
    });
    const terminate = vi.fn();
    const worker = vi.fn(function () {
      return { terminate };
    });
    vi.stubGlobal("navigator", {
      gpu: {
        requestAdapter: async () => ({ features: new Set(["shader-f16"]) }),
      },
    });
    vi.stubGlobal("Worker", worker);
    mocks.create.mockReturnValue(engine);
    const ai = new LocalAi();
    const pending = ai.initialize(() => {});
    await vi.waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
    await ai.dispose();
    finish({});
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(terminate).toHaveBeenCalled();
    await expect(
      ai.proposeSummaryRewrite({
        sectionId: "summary",
        fieldPath: "summary",
        text: "Example",
      }),
    ).rejects.toThrow("Load the local model first");
  });
});
