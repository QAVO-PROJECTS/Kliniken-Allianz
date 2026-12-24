import { useMemo } from 'react';
import DOMPurify from 'dompurify';
import { useTranslation } from 'react-i18next';
import { useGetPageByKeyQuery } from '../../api/userApi.js';
import { PAGE_IMAGES } from '../../config/mediaUrls.js';
import { getLocalizedText } from '../../i18n/getLocalizedText.js';

/**
 * Texts of the CMS pages on the site (Kliniken-API.md §6, GET /Page/get-page-by-key/{key}).
 * Until the page arrives, and when it fails, `page` is null and every text falls back to the
 * page's own translation, so the site looks as before. Visitors only get the visible sections.
 */
export function usePage(key) {
    const { i18n } = useTranslation();
    const { data } = useGetPageByKeyQuery(key);
    const raw = data?.data;
    // Only a page object counts (anything else keeps the page's own texts); `sections` is always a
    // list of the visible ones: a section hidden in the CMS (isVisible: false, as the API sends it
    // with an admin token) is left out like the visitor's copy leaves it out.
    const page = useMemo(() => (raw && typeof raw === 'object' && !Array.isArray(raw)
        ? { ...raw, sections: Array.isArray(raw.sections) ? raw.sections.filter((s) => s && s.isVisible !== false) : [] }
        : null), [raw]);
    // A page that came without a section list hides nothing.
    const listed = Array.isArray(raw?.sections);
    const lng = i18n.language;
    return {
        page,
        lng,
        /** The field in the current language (then EN, then AZ), or `fallback` before the page arrives. */
        text: (field, fallback = '') => (page ? getLocalizedText(page, field, lng) : '') || fallback,
        /** One section by key, or null. */
        section: (sectionKey) => page?.sections.find((s) => s?.key === sectionKey) ?? null,
        /** A section shows unless the loaded page left it out (hidden in the CMS). */
        shows: (sectionKey) => !page || !listed || page.sections.some((s) => s?.key === sectionKey),
    };
}

/** A section's or page's picture from the CMS (page_images), or `fallback` when it has none. */
export const pageImage = (name, fallback) => (name ? PAGE_IMAGES + name : fallback);

// The tags the API keeps in body* (Kliniken-API.md "Ümumi qaydalar"), cleaned again here.
const BODY_TAGS = ['p', 'br', 'hr', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'blockquote', 'ul', 'ol', 'li', 'a', 'table', 'thead', 'tbody', 'tr', 'th', 'td'];
const BODY_ATTRS = ['href', 'target', 'rel', 'title', 'colspan', 'rowspan'];

/** Sanitised body HTML, '' when there is no text in it ("<p><br></p>"). */
export const cleanHtml = (html) => {
    if (!html?.trim()) return '';
    const clean = DOMPurify.sanitize(html, { ALLOWED_TAGS: BODY_TAGS, ALLOWED_ATTR: BODY_ATTRS });
    return parse(clean).textContent.trim() ? clean : '';
};

// DOMParser documents run no scripts and load nothing: they only read the text.
const parse = (html) => new DOMParser().parseFromString(html, 'text/html').body;
const squash = (text) => text.replace(/\s+/g, ' ').trim();

/** The body as plain paragraphs: every paragraph, heading and list item gives one. */
export const htmlParagraphs = (html) => {
    const clean = cleanHtml(html);
    if (!clean) return [];
    const blocks = [...parse(clean).querySelectorAll('p, li, h2, h3, h4, blockquote')]
        .filter((el) => !el.querySelector('p, li'))
        .map((el) => squash(el.textContent))
        .filter(Boolean);
    return blocks.length ? blocks : [squash(parse(clean).textContent)];
};

/**
 * The items of a list body (`<ul><li>…</li></ul>`) as cards: a leading <strong> / <b> is the
 * card's title and the rest its text; otherwise the whole item is the title.
 */
export const htmlListItems = (html) => {
    const clean = cleanHtml(html);
    if (!clean) return [];
    return [...parse(clean).querySelectorAll('li')].map((li) => {
        const first = [...li.childNodes].find((n) => n.nodeType !== Node.TEXT_NODE || n.textContent.trim());
        if (first?.nodeType === Node.ELEMENT_NODE && /^(STRONG|B)$/.test(first.tagName)) {
            const rest = li.cloneNode(true);
            rest.removeChild(rest.childNodes[[...li.childNodes].indexOf(first)]);
            return { title: squash(first.textContent), text: squash(rest.textContent).replace(/^[:–—-]\s*/, '') };
        }
        return { title: squash(li.textContent), text: '' };
    }).filter((item) => item.title);
};
