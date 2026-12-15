/**
 * The paragraph added to a first request when the company may have to keep records by law (ADR 0007, ROADMAP 2.2):
 * lenders, brokers and others that may have to keep some records for a set time. It asks which records are kept, why and for
 * how long, and asks for the rest to be erased. It promises nothing and states no duty.
 *
 * `signedOff` gates it, as the statute paragraph is gated: until the owner signs the wording off, drafts for these
 * companies carry an [OPEN] paragraph (with the proposed wording, for review) that approval and sending refuse.
 */
export interface RecordsWording {
  signedOff: boolean;
  paragraph: (company: string) => string;
}

export const RECORDS_WORDING: RecordsWording = {
  signedOff: false,
  paragraph: (company) =>
    `I understand that ${company} may have to keep some records by law, for example the records that lenders and brokers keep for a set time. If that applies to my data, I would be grateful if you could tell me which records you keep, why you keep them and for how long, and erase the rest.`,
};

/** The paragraph as it goes into a draft: the wording, or the [OPEN] paragraph that stands in for it until signed off. */
export function recordsParagraph(company: string, wording: RecordsWording = RECORDS_WORDING): string {
  const text = wording.paragraph(company);
  if (!wording.signedOff) return `[OPEN: wording for a company that may have to keep records, pending the owner's review. Proposed: ${text}]`;
  return text;
}
