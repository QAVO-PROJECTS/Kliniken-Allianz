import { getLocalizedText } from '../../i18n/getLocalizedText.js';

/**
 * Services of a clinic / sanatorium as [{ id, name }] in the current language.
 * The API repeats services (the same row twice, and same-named services under
 * different categories), so there is one entry per visible name.
 */
export function uniqueByName(services = []) {
    const byName = new Map();
    for (const s of services || []) {
        const name = getLocalizedText(s, 'name').trim();
        if (name && !byName.has(name.toLocaleLowerCase())) byName.set(name.toLocaleLowerCase(), { id: s.id, name });
    }
    return [...byName.values()];
}

/** YouTube video id from a watch / youtu.be / embed / shorts URL, or null. */
export function youtubeId(url = '') {
    const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
    return m ? m[1] : null;
}
