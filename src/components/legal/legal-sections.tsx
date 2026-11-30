export type LegalSection = { h: string; p: string[] };

/** Headed paragraphs of a legal text from the messages (AGB, Widerrufsbelehrung). */
export function LegalSections({ sections }: { sections: LegalSection[] }) {
  return (
    <>
      {sections.map((s) => (
        <section key={s.h}>
          <h2>{s.h}</h2>
          {s.p.map((p) => <p key={p}>{p}</p>)}
        </section>
      ))}
    </>
  );
}
