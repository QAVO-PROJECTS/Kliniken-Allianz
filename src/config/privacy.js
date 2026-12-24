/**
 * Privacy policy content (Figma 170:52602). The legal text and the effective
 * date come from the client — nothing is invented. Until a section has its
 * paragraphs, the page shows its heading and scope with a "text in
 * preparation" notice at the top.
 *
 * paragraphs: { az: ['…', '…'], en: [...], ru: [...], ar: [...] }
 */
export const PRIVACY_PATH = '/privacy-policy';

export const PRIVACY = {
    /** ISO date the policy takes effect, e.g. '2026-03-01'. */
    effectiveDate: null,
    sections: [
        { key: 'personal', paragraphs: null },
        { key: 'medical', paragraphs: null },
        { key: 'protection', paragraphs: null },
    ],
};

/** Paragraphs for the current language (falls back to en, then az). */
export const sectionParagraphs = (section, lng = 'az') => {
    const p = section.paragraphs;
    if (!p) return [];
    const lang = String(lng).slice(0, 2);
    return p[lang] || p.en || p.az || [];
};
