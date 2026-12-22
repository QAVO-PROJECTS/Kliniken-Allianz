import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Link2, Mail } from 'lucide-react';
import { FaFacebookF, FaWhatsapp } from 'react-icons/fa';

import { localizePath, useLang } from '../../../i18n/routing.jsx';

const COPIED_MS = 2000;

/**
 * Figma "Share Panel" (152:19477): WhatsApp, Facebook and e-mail share links,
 * a link preview (path only — the final domain is not decided) and
 * "Linki kopyala" → "Link kopyalandı" for 2 s. The absolute URL is read on
 * the client only (SSR-safe).
 */
function SharePanel({ path: appPath, title }) {
    // Shared links carry the reader's language: /en/blog/news/{id}.
    const path = localizePath(appPath, useLang());
    const { t } = useTranslation();
    const [url, setUrl] = useState('');
    const [copied, setCopied] = useState(false);
    const timer = useRef(0);

    useEffect(() => { setUrl(window.location.origin + path); }, [path]);
    useEffect(() => () => clearTimeout(timer.current), []);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url);
        } catch {
            // Older browsers / insecure origins: select a temporary field instead.
            const field = document.createElement('textarea');
            field.value = url;
            document.body.appendChild(field);
            field.select();
            document.execCommand('copy');
            field.remove();
        }
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), COPIED_MS);
    };

    const text = encodeURIComponent(`${title} ${url}`);
    const channels = [
        { key: 'whatsapp', href: `https://wa.me/?text=${text}`, icon: <FaWhatsapp size={20} /> },
        { key: 'facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, icon: <FaFacebookF size={16} /> },
        { key: 'email', href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`, icon: <Mail size={16} strokeWidth={1.75} /> },
    ];

    return (
        <aside className="ba-v2__share" aria-labelledby="ba-share">
            <h2 id="ba-share" className="ba-v2__share-title">{t('blogV2.share.title')}</h2>
            <ul className="ba-v2__channels">
                {channels.map((c) => (
                    <li key={c.key}>
                        <a
                            href={c.href}
                            target={c.key === 'email' ? undefined : '_blank'}
                            rel="noopener noreferrer"
                            className="ba-v2__channel"
                            aria-label={t(`blogV2.share.${c.key}`)}
                        >
                            {c.icon}
                        </a>
                    </li>
                ))}
            </ul>
            <p className="ba-v2__preview">
                <Link2 size={20} strokeWidth={1.5} aria-hidden="true" />
                <span>{path}</span>
            </p>
            <button type="button" className="ba-v2__copy" onClick={copy} disabled={!url}>
                {copied ? <Check size={20} strokeWidth={1.75} aria-hidden="true" /> : <Link2 size={20} strokeWidth={1.5} aria-hidden="true" />}
                <span aria-live="polite">{copied ? t('blogV2.share.copied') : t('blogV2.share.copy')}</span>
            </button>
        </aside>
    );
}

export default SharePanel;
