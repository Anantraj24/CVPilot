import { sectionNames, type Resume } from "../../../shared/resume";
import { labels } from "../services/exportResume";
export function ResumePreview({ resume: r }: { resume: Resume }) {
  return (
    <article
      className={
        "resume-preview " +
        r.settings.template +
        (r.settings.compact ? " compact" : "")
      }
      aria-label="Resume preview"
    >
      <h2>{r.basics.name || "Your name"}</h2>
      <p className="contact-line">
        {[r.basics.email, r.basics.phone, r.basics.location, ...r.basics.links]
          .filter(Boolean)
          .join(" | ")}
      </p>
      {r.summary && (
        <section>
          <h3>Summary</h3>
          <p>{r.summary}</p>
        </section>
      )}
      {!!r.skills.length && (
        <section>
          <h3>Skills</h3>
          <p>{r.skills.join(", ")}</p>
        </section>
      )}
      {sectionNames.map(
        (key) =>
          !!r[key].length && (
            <section key={key}>
              <h3>{labels[key]}</h3>
              {r[key].map((item) => (
                <div key={item.id}>
                  <strong>{item.title}</strong>
                  <span>
                    {" "}
                    {item.subtitle} {item.dates}
                  </span>
                  {!!item.bullets.length && (
                    <ul>
                      {item.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </section>
          ),
      )}
    </article>
  );
}
