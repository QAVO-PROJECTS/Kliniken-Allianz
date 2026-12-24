import { useGetAllSeoSettingsQuery } from '../../api/userApi.js';
import { useLocation } from '../../i18n/routing.jsx';

// API field suffix per site language (metaTitle, metaTitleRu, metaTitleEng, metaTitleArab).
const SUFFIX = { az: '', ru: 'Ru', en: 'Eng', ar: 'Arab' };

/**
 * A row's text in exactly this language, or ''. No fallback to another language:
 * the page's own text is translated and reads better than English or Azerbaijani
 * on a Russian page (the home description, for one, is only in Azerbaijani).
 */
export const seoText = (row, field, lang) => {
    const value = row?.[field + (SUFFIX[lang] ?? '')];
    return typeof value === 'string' ? value.trim() : '';
};

const normalizePath = (path) => {
    const lower = String(path || '').toLowerCase();
    return lower.length > 1 ? lower.replace(/\/+$/, '') : lower;
};

/**
 * The SEO row of the current page (Kliniken-API.md, GET /Seo/get-all-seo-settings), or null.
 * Only the static pages have one ('/', '/about', '/destinations/germany', …; routes come without
 * the language); clinic, sanatorium, tour and article pages build their own tags. Visitors get
 * published rows only, so a row set back to Draft leaves the page with its own title.
 * All rows come in one request and are cached for every page.
 */
export function useSeoRow() {
    const { pathname } = useLocation();
    const { data } = useGetAllSeoSettingsQuery();
    const rows = Array.isArray(data?.data) ? data.data : [];
    const route = normalizePath(pathname);
    return rows.find((row) => row?.route && row.status !== 'Draft' && normalizePath(row.route) === route) ?? null;
}
