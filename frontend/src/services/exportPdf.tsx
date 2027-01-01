import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  pdf,
} from "@react-pdf/renderer";
import { sectionNames, type Resume } from "../../../shared/resume";
import { downloadFile } from "../storage/workspace";
import { exportName, labels } from "./exportResume";

function compatible(text: string) {
  // Built-in PDF fonts cover Latin-1. Use browser printing for other scripts.
  return [...text].every(
    (char) => char.charCodeAt(0) <= 255 || "–—‘’“”•".includes(char),
  );
}

export async function exportPdf(resume: Resume) {
  const allText = [
    ...Object.values(resume.basics).flat(),
    resume.summary,
    ...resume.skills,
    ...sectionNames.flatMap((key) =>
      resume[key].flatMap((item) => [
        item.title,
        item.subtitle,
        item.dates,
        ...item.bullets,
      ]),
    ),
  ].join(" ");
  if (!compatible(allText))
    throw new Error(
      "This PDF font does not support every character. Use Print / PDF for your language.",
    );
  const styles = StyleSheet.create({
    page: {
      padding: 40,
      fontFamily: "Helvetica",
      fontSize: resume.settings.compact ? 9 : 10,
      color: "#20232c",
      lineHeight: 1.4,
    },
    name: { fontFamily: "Helvetica-Bold", fontSize: 21, marginBottom: 4 },
    contact: { fontSize: 9, color: "#495161", marginBottom: 10 },
    heading: {
      fontFamily: "Helvetica-Bold",
      fontSize: 12,
      borderBottomWidth: 1,
      borderBottomColor: "#bbc2ce",
      marginTop: 10,
      marginBottom: 5,
    },
    title: { fontFamily: "Helvetica-Bold", marginTop: 3 },
    bullet: { paddingLeft: 9, marginBottom: 2 },
  });
  const doc = (
    <Document title={resume.basics.name || "Resume"}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.name}>{resume.basics.name}</Text>
        <Text style={styles.contact}>
          {[
            resume.basics.email,
            resume.basics.phone,
            resume.basics.location,
            ...resume.basics.links,
          ]
            .filter(Boolean)
            .join(" | ")}
        </Text>
        {resume.summary && (
          <>
            <Text style={styles.heading} minPresenceAhead={20}>
              Summary
            </Text>
            <Text>{resume.summary}</Text>
          </>
        )}
        {!!resume.skills.length && (
          <>
            <Text style={styles.heading} minPresenceAhead={20}>
              Skills
            </Text>
            <Text>{resume.skills.join(", ")}</Text>
          </>
        )}
        {sectionNames.map(
          (key) =>
            !!resume[key].length && (
              <View key={key}>
                <Text style={styles.heading} minPresenceAhead={24}>
                  {labels[key]}
                </Text>
                {resume[key].map((item) => (
                  <View key={item.id}>
                    <Text style={styles.title} minPresenceAhead={12}>
                      {[item.title, item.subtitle, item.dates]
                        .filter(Boolean)
                        .join(" | ")}
                    </Text>
                    {item.bullets.map((bullet, i) => (
                      <Text style={styles.bullet} key={i}>
                        • {bullet}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            ),
        )}
      </Page>
    </Document>
  );
  const blob = await pdf(doc).toBlob();
  downloadFile(blob, exportName(resume) + ".pdf");
}
