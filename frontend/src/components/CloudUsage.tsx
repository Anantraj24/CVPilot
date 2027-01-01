import { useEffect, useState } from "react";
import { z } from "zod";
import { api } from "../services/cloudApi";

const usageSchema = z.object({
  resumes: z.number().int().nonnegative(),
  jobs: z.number().int().nonnegative(),
  analyses: z.number().int().nonnegative(),
  today: z
    .object({
      analyses: z.number().int().nonnegative(),
      cloudSaves: z.number().int().nonnegative(),
    })
    .optional(),
  limits: z.object({
    resumes: z.number().int().positive(),
    jobs: z.number().int().positive(),
    analyses: z.number().int().positive(),
  }),
});

export function CloudUsage({ owner }: { owner: string }) {
  const [usage, setUsage] = useState<z.infer<typeof usageSchema>>();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void api("/usage", "GET", undefined, owner)
      .then((data) => {
        if (active) setUsage(usageSchema.parse(data));
      })
      .catch(() => {
        if (active) setError("Cloud usage could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [owner]);
  return (
    <section className="panel form-stack">
      <h2>Cloud usage</h2>
      {error ? (
        <p role="status">{error}</p>
      ) : !usage ? (
        <p>Loading usage…</p>
      ) : (
        <>
          {usage.today && (
            <p>
              Today (UTC): {usage.today.cloudSaves} cloud saves ·{" "}
              {usage.today.analyses} new reviews
            </p>
          )}
          {(["resumes", "jobs", "analyses"] as const).map((key) => (
            <div className="finding" key={key}>
              <div className="panel-heading">
                <strong>
                  {key === "analyses"
                    ? "Match reviews"
                    : key === "jobs"
                      ? "Job descriptions"
                      : "Resumes"}
                </strong>
                <span>
                  {usage[key]} / {usage.limits[key]}
                </span>
              </div>
              <progress
                aria-label={key + " cloud usage"}
                max={usage.limits[key]}
                value={usage[key]}
              />
            </div>
          ))}
        </>
      )}
    </section>
  );
}
