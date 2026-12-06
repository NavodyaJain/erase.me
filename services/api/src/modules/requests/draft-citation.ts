/**
 * The statute wording used in drafts: one paragraph, shared by the first request and the follow-up.
 *
 * `verified` gates all of it: the section numbers and the commencement date. When it is false, drafts carry a visible
 * [OPEN] paragraph instead, so no section number or date can be sent, and approval and sending refuse any text that
 * still contains the marker. The owner signed the paragraph off on 2026-12-06 (roadmap 1.10, P0.3); it states what the
 * sender understands and asks, and does not state a legal duty on the company. It was not checked against the official
 * Act text by the assistant (the official sites refused automated access); see docs/adr/0020-real-send-owner-only.md.
 *
 * Until the rights provisions commence, a draft is a polite request, not a statutory demand.
 */
export interface StatuteCitation {
  verified: boolean;
  /** The statute paragraph as it appears in a draft, once verified. */
  paragraph: string;
  /** What the owner has to verify, shown inside the [OPEN] paragraph while unverified. */
  candidate: string;
}

export const STATUTE_CITATION: StatuteCitation = {
  verified: true,
  paragraph:
    'I understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.',
  candidate:
    'Section 12(3) (erasure) and Section 11(1) (summary of data held) of the Digital Personal Data Protection Act, 2023; rights provisions to commence about 13 May 2027 (18 months from 13 November 2025)',
};

export const OPEN_MARKER = '[OPEN';
