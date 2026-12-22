/**
 * About page content that the client still has to confirm (Figma 155:49079:
 * "Uydurulmayıb" — nothing is invented). A block renders only when its data is
 * filled in here; until then it stays hidden.
 */
import { CONTACT } from '../components/layout/contactInfo.js';

export const ABOUT_PATH = '/about';

export const ABOUT = {
    /** Registered legal name, e.g. 'Kliniken Allianz MMC'. Shown under the lead. */
    legalName: null,
    /** Team photo (import from src/assets/v2/about/…). Without it the hero is text-only. */
    teamPhoto: null,
    /**
     * Work principles. The titles are the four "Why Kliniken Allianz?" points
     * already published on the live site (aboutUs.section2.cards.*); the
     * description slot appears once aboutV2.principles.<key> text is added.
     */
    principles: ['consultation', 'partnership', 'travel', 'pricing'],
    /** Team members: { key, name, role: { az, en, ru, ar }, photo }. */
    team: [],
    /** Offices: shown once the address is confirmed. address: { az, en, ru, ar } or a single string. */
    offices: [
        { key: 'baku', country: 'azerbaijan', address: CONTACT.address },
        { key: 'germany', country: 'germany', address: null },
    ],
};

/** Picks the current language from a { az, en, ru, ar } value (or returns a plain string). */
export const localized = (value, lng = 'az') => {
    if (!value || typeof value === 'string') return value || '';
    const lang = String(lng).slice(0, 2);
    return value[lang] || value.en || value.az || '';
};
