import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Globe } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import { localizePath, stripLang } from '../../../i18n/routing.jsx';
import { SUPPORTED_LANGUAGES } from '../../../i18n/index.js';
import { useGetAllLanguagesQuery } from '../../../api/userApi.js';

// V2 "Language Switch": globe + code + chevron, opening a list of languages.
// Figma lists AZ / RU / EN; AR is added by product decision.
// The list, its order and names come from the CMS (GET /Language/get-all-languages);
// this one is used while it loads, when it fails or returns nothing.
const LANGUAGES = [
    { code: 'az', name: 'Azərbaycan' },
    { code: 'ru', name: 'Русский' },
    { code: 'en', name: 'English' },
    { code: 'ar', name: 'العربية' },
];

const currentLanguage = (lng) => LANGUAGES.find((l) => lng?.startsWith(l.code)) || LANGUAGES[0];

/**
 * Languages for the switcher: visitors get the active ones shown in the switcher,
 * in the CMS order. Codes the site has no translations for are left out.
 */
function useSwitcherLanguages() {
    const { data } = useGetAllLanguagesQuery();
    return useMemo(() => {
        const list = (Array.isArray(data?.data) ? data.data : [])
            .filter((l) => SUPPORTED_LANGUAGES.includes(l?.code) && l.isActive !== false && l.showInSwitcher !== false)
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
            .map((l) => ({ code: l.code, name: l.name?.trim() || currentLanguage(l.code).name }));
        return list.length ? list : LANGUAGES;
    }, [data]);
}

/**
 * @param {'down'|'up'} [placement] Where the list opens (up inside the mobile menu footer).
 */
function LangSwitch({ placement = 'down', className = '' }) {
    const { t, i18n } = useTranslation();
    const location = useLocation();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const rootRef = useRef(null);
    const buttonRef = useRef(null);
    const listId = useId();
    const languages = useSwitcherLanguages();
    // The button shows the page language even when the CMS hides it from the list.
    const current = languages.find((l) => i18n.language?.startsWith(l.code)) || currentLanguage(i18n.language);

    useEffect(() => {
        if (!open) return undefined;
        const onPointer = (e) => {
            if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
        };
        const onKey = (e) => {
            if (e.key !== 'Escape') return;
            // Keep Escape from also closing the surrounding menu.
            e.stopPropagation();
            setOpen(false);
            buttonRef.current?.focus();
        };
        document.addEventListener('pointerdown', onPointer);
        rootRef.current?.addEventListener('keydown', onKey);
        const root = rootRef.current;
        return () => {
            document.removeEventListener('pointerdown', onPointer);
            root?.removeEventListener('keydown', onKey);
        };
    }, [open]);

    const choose = (code) => {
        try {
            localStorage.setItem('i18nextLng', code);
        } catch {
            /* storage unavailable */
        }
        setOpen(false);
        // The language lives in the URL: /az/blog → /en/blog (query and hash kept).
        // The /:lang route loader switches i18n before the page re-renders.
        if (code !== current.code) {
            navigate(localizePath(stripLang(location.pathname), code) + location.search + location.hash);
        }
        buttonRef.current?.focus();
    };

    return (
        <div ref={rootRef} className={`lang-switch lang-switch--${placement}${open ? ' is-open' : ''} ${className}`}>
            <button
                ref={buttonRef}
                type="button"
                className="lang-switch__btn"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={listId}
                aria-label={`${t('nav.chooseLanguage')}: ${current.name}`}
                onClick={() => setOpen((v) => !v)}
            >
                <Globe size={16} strokeWidth={1.75} aria-hidden="true" />
                <span className="lang-switch__code">{current.code.toUpperCase()}</span>
                <ChevronDown className="lang-switch__caret" size={12} strokeWidth={2} aria-hidden="true" />
            </button>
            <ul id={listId} className="lang-switch__menu" role="listbox" aria-label={t('nav.chooseLanguage')} hidden={!open}>
                {languages.map((lang) => {
                    const selected = lang.code === current.code;
                    return (
                        <li key={lang.code} role="none">
                            <button
                                type="button"
                                role="option"
                                aria-selected={selected}
                                lang={lang.code}
                                className={`lang-switch__option${selected ? ' is-selected' : ''}`}
                                onClick={() => choose(lang.code)}
                            >
                                <span>{lang.name}</span>
                                <span className="lang-switch__option-code">{lang.code.toUpperCase()}</span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

export default LangSwitch;
