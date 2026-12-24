import { useLang } from '../../i18n/routing.jsx';
import { SEO_IMAGES } from '../../config/mediaUrls.js';
import { seoText, useSeoRow } from './seo.js';

/**
 * Title, description, robots and share image of a static page (React 19 hoists them into <head>).
 * `title` and `description` are the page's own texts; the CMS SEO row replaces them when it has
 * text in the page language. metaTitle already ends in " | Kliniken Allianz".
 * Canonical and hreflang links are set once for every page by LangAlternates.
 */
function SeoTags({ title, description }) {
    const lang = useLang();
    const row = useSeoRow();
    const metaTitle = seoText(row, 'metaTitle', lang) || title;
    const metaDescription = seoText(row, 'metaDescription', lang) || description;
    return (
        <>
            {metaTitle && <title>{metaTitle}</title>}
            {metaDescription && <meta name="description" content={metaDescription} />}
            {row?.isIndexed === false && <meta name="robots" content="noindex, nofollow" />}
            {row?.ogImage && <meta property="og:image" content={SEO_IMAGES + row.ogImage} />}
        </>
    );
}

export default SeoTags;
