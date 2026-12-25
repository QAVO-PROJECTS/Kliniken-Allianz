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

/**
 * Vimeo player URL from vimeo.com/123456789 (also /channels/…/, /groups/…/videos/ and
 * player.vimeo.com/video/…), keeping the hash of an unlisted video (/123456789/abcdef or ?h=).
 * null when it is not a Vimeo video link.
 */
export function vimeoPlayer(url = '') {
    const s = String(url).trim();
    const m = s.match(/^https:\/\/(?:www\.|player\.)?vimeo\.com\/(?:video\/|channels\/[\w-]+\/|groups\/[\w-]+\/videos\/)?(\d{6,12})(?:\/([\da-f]{6,20}))?\/?(?:[?#].*)?$/i);
    if (!m) return null;
    const hash = m[2] || (s.match(/[?&]h=([\da-f]{6,20})/i) || [])[1];
    return `https://player.vimeo.com/video/${m[1]}${hash ? `?h=${hash}` : ''}`;
}
