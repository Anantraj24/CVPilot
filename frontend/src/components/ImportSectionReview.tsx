import {
  newItem,
  sectionNames,
  type Resume,
  type SectionName,
} from "../../../shared/resume";

const names: Record<SectionName, string> = {
  experience: "Experience",
  education: "Education",
  projects: "Projects",
  certifications: "Certifications",
  awards: "Awards",
  languages: "Languages",
  customSections: "Other sections",
};

export function ImportSectionReview({
  resume,
  onChange,
}: {
  resume: Resume;
  onChange: (resume: Resume) => void;
}) {
  function move(
    key: SectionName,
    index: number,
    target: SectionName,
    position: number,
  ) {
    const item = resume[key][index];
    if (!item || (key === target && index === position)) return;
    if (key !== target && resume[target].length >= 100) return;
    const next = {
      ...resume,
      [key]: resume[key].filter((_, i) => i !== index),
    };
    const items = [...next[target]];
    items.splice(position, 0, item);
    onChange({ ...next, [target]: items });
  }
  return (
    <div className="form-stack">
      <h3>Review extracted sections</h3>
      <p>
        Correct entries before saving. Move an entry if it was assigned to the
        wrong section.
      </p>
      {sectionNames.map((key) => (
        <details key={key} open={resume[key].length > 0}>
          <summary>
            {names[key]} ({resume[key].length})
          </summary>
          <div className="form-stack">
            {resume[key].map((item, index) => {
              const update = (patch: Partial<typeof item>) =>
                onChange({
                  ...resume,
                  [key]: resume[key].map((entry, i) =>
                    i === index ? { ...entry, ...patch } : entry,
                  ),
                });
              return (
                <fieldset className="item-editor form-stack" key={item.id}>
                  <legend>Entry {index + 1}</legend>
                  {item.source && (
                    <details>
                      <summary>Review source and confidence</summary>
                      <p>
                        Estimated confidence:{" "}
                        {Math.round((item.confidence ?? 0) * 100)}%. Check
                        against the original.
                      </p>
                      <p className="source-text">{item.source}</p>
                    </details>
                  )}
                  <label>
                    Title
                    <input
                      maxLength={200}
                      value={item.title}
                      onChange={(e) => update({ title: e.target.value })}
                    />
                  </label>
                  <label>
                    Organization or detail
                    <input
                      maxLength={200}
                      value={item.subtitle}
                      onChange={(e) => update({ subtitle: e.target.value })}
                    />
                  </label>
                  <label>
                    Dates
                    <input
                      maxLength={100}
                      value={item.dates}
                      onChange={(e) => update({ dates: e.target.value })}
                    />
                  </label>
                  <label>
                    Bullets (one per line)
                    <textarea
                      value={item.bullets.join("\n")}
                      onChange={(e) =>
                        update({
                          bullets: e.target.value
                            .split("\n")
                            .slice(0, 30)
                            .map((v) => v.slice(0, 2000)),
                        })
                      }
                    />
                  </label>
                  <label>
                    Move to section
                    <select
                      value={key}
                      onChange={(e) => {
                        const target = e.target.value as SectionName;
                        move(key, index, target, resume[target].length);
                      }}
                    >
                      {sectionNames.map((section) => (
                        <option
                          key={section}
                          value={section}
                          disabled={
                            section !== key && resume[section].length >= 100
                          }
                        >
                          {names[section]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="actions">
                    <button
                      className="secondary"
                      disabled={index === 0}
                      onClick={() => move(key, index, key, index - 1)}
                    >
                      Move up
                    </button>
                    <button
                      className="secondary"
                      disabled={index === resume[key].length - 1}
                      onClick={() => move(key, index, key, index + 1)}
                    >
                      Move down
                    </button>
                    <button
                      className="secondary danger"
                      onClick={() =>
                        onChange({
                          ...resume,
                          [key]: resume[key].filter((_, i) => i !== index),
                        })
                      }
                    >
                      Remove entry
                    </button>
                  </div>
                </fieldset>
              );
            })}
            <button
              className="secondary"
              disabled={resume[key].length >= 100}
              onClick={() =>
                onChange({
                  ...resume,
                  [key]: [...resume[key], newItem(resume[key].length)],
                })
              }
            >
              Add entry
            </button>
          </div>
        </details>
      ))}
    </div>
  );
}
