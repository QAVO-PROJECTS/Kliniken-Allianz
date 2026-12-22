/* eslint-disable react-refresh/only-export-components -- router helpers, not a component module */
import { forwardRef, useCallback, useMemo } from 'react';
import {
    Link as RouterLink,
    NavLink as RouterNavLink,
    Navigate as RouterNavigate,
    useLocation as useRouterLocation,
    useNavigate as useRouterNavigate,
} from 'react-router-dom';

import i18n, { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES, toBaseLanguage } from './index.js';

/**
 * Language-prefixed public URLs: /az/destinations/germany, /en/..., /ru/..., /ar/...
 *
 * Public code keeps writing app paths without the prefix ('/destinations/germany').
 * Import Link / NavLink / Navigate / useNavigate / useLocation from this module instead of
 * react-router-dom and the prefix is added (links) or removed (useLocation().pathname) for you.
 * /admin (and the V1 /login redirect) are not localized.
 */

/** The supported language a pathname starts with, or null. */
export const langFromPath = (pathname = '') => {
    const first = pathname.split('/')[1];
    return SUPPORTED_LANGUAGES.includes(first) ? first : null;
};

/** '/en/blog' → '/blog', '/en' → '/'. Paths without a language prefix come back unchanged. */
export const stripLang = (pathname = '/') => {
    const lang = langFromPath(pathname);
    if (!lang) return pathname;
    return pathname.slice(lang.length + 1) || '/';
};

/** '/blog' + 'en' → '/en/blog'. Relative paths, external URLs and hashes are left alone. */
export const localizePath = (path, lang) => {
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return path;
    const bare = stripLang(path);
    return bare === '/' ? `/${lang}` : `/${lang}${bare}`;
};

const supportedOrNull = (lng) => {
    if (!lng) return null;
    const base = toBaseLanguage(lng);
    // toBaseLanguage falls back to the default; only accept a real match here.
    return base === DEFAULT_LANGUAGE && !String(lng).toLowerCase().startsWith(DEFAULT_LANGUAGE) ? null : base;
};

/**
 * The language to send a visitor without a prefix to: the stored choice, then the browser's
 * languages, then az. Read directly (not from i18n.language): the first route loader runs
 * before i18next has finished initialising.
 */
export const detectedLanguage = () => {
    let stored = null;
    try {
        stored = localStorage.getItem('i18nextLng');
    } catch {
        /* storage unavailable */
    }
    const candidates = [stored, ...(typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : [])];
    for (const lng of candidates) {
        const match = supportedOrNull(lng);
        if (match) return match;
    }
    return DEFAULT_LANGUAGE;
};

/** Resolves once i18next is initialised, so a route loader's changeLanguage is not overridden by init. */
export const i18nReady = () =>
    i18n.isInitialized ? Promise.resolve() : new Promise((resolve) => i18n.on('initialized', resolve));

/** The current URL language (falls back to the i18n language outside a localized route). */
export function useLang() {
    const { pathname } = useRouterLocation();
    return langFromPath(pathname) || detectedLanguage();
}

const localizeTo = (to, lang) => {
    if (typeof to === 'string') return localizePath(to, lang);
    if (to && typeof to === 'object' && typeof to.pathname === 'string') {
        return { ...to, pathname: localizePath(to.pathname, lang) };
    }
    return to;
};

export const Link = forwardRef(function Link({ to, ...props }, ref) {
    const lang = useLang();
    return <RouterLink ref={ref} to={localizeTo(to, lang)} {...props} />;
});

export const NavLink = forwardRef(function NavLink({ to, ...props }, ref) {
    const lang = useLang();
    return <RouterNavLink ref={ref} to={localizeTo(to, lang)} {...props} />;
});

export function Navigate({ to, ...props }) {
    const lang = useLang();
    return <RouterNavigate to={localizeTo(to, lang)} {...props} />;
}

export function useNavigate() {
    const navigate = useRouterNavigate();
    const lang = useLang();
    // Stable like react-router's own navigate, so it is safe in effect dependency lists.
    return useCallback(
        (to, options) => (typeof to === 'number' ? navigate(to) : navigate(localizeTo(to, lang), options)),
        [navigate, lang],
    );
}

/** Like react-router's useLocation, but `pathname` is the app path without the language prefix. */
export function useLocation() {
    const location = useRouterLocation();
    return useMemo(() => {
        const pathname = stripLang(location.pathname);
        return pathname === location.pathname ? location : { ...location, pathname };
    }, [location]);
}

export {
    Outlet,
    isRouteErrorResponse,
    useNavigation,
    useParams,
    useRouteError,
    useSearchParams,
} from 'react-router-dom';
