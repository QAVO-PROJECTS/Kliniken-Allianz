import { useEffect, useState } from 'react';

import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from './index.js';
import { localizePath, useLang, useLocation } from './routing.jsx';

/**
 * Tells search engines about the other language versions of the current page:
 * <link rel="alternate" hreflang="…"> for az / en / ru / ar, x-default (az) and a canonical
 * URL for this language. React 19 hoists these <link>s into <head>.
 * The origin is read on the client, since the production domain is not fixed in code.
 */
function LangAlternates() {
    const lang = useLang();
    const { pathname } = useLocation();
    const [origin, setOrigin] = useState('');

    useEffect(() => { setOrigin(window.location.origin); }, []);
    if (!origin) return null;

    const href = (lng) => origin + localizePath(pathname, lng);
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
