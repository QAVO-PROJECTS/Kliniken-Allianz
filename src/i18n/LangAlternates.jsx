import { useEffect, useState } from 'react';

import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from './index.js';
import { localizePath, useLang, useLocation } from './routing.jsx';
import { useSeoRow } from '../features/site/seo.js';

/**
 * Tells search engines about the other language versions of the current page:
 * <link rel="alternate" hreflang="…"> for az / en / ru / ar, x-default (az) and a canonical
 * URL for this language. React 19 hoists these <link>s into <head>.
 * A static page takes each language's address from its CMS SEO row (`canonicalUrls`);
 * a path there ("/az/about") gets the site's origin, a full https:// address is used as it is.
 * Other pages, and languages the row leaves empty, use this page's own path.
 * The origin is read on the client, since the production domain is not fixed in code.
 */
function LangAlternates() {
    const lang = useLang();
    const { pathname } = useLocation();
    const row = useSeoRow();
    const [origin, setOrigin] = useState('');

    useEffect(() => { setOrigin(window.location.origin); }, []);
    if (!origin) return null;

    const fromCms = (lng) => {
        const url = row?.canonicalUrls?.[lng];
        if (typeof url !== 'string' || !url.trim()) return null;
        return url.startsWith('/') ? origin + url : url;
    };
    const href = (lng) => fromCms(lng) || origin + localizePath(pathname, lng);
    return (
        <>
            <link rel="canonical" href={href(lang)} />
            {SUPPORTED_LANGUAGES.map((lng) => (
                <link key={lng} rel="alternate" hrefLang={lng} href={href(lng)} />
            ))}
            <link rel="alternate" hrefLang="x-default" href={href(DEFAULT_LANGUAGE)} />
        </>
    );
}

export default LangAlternates;
