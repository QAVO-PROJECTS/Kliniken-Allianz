import { useEffect, useRef, useState } from 'react';
import { Link, useLang } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Building2, FileText, MapPin, Route, Search, Stethoscope, X } from 'lucide-react';

import { useSearchQuery } from '../../../api/userApi.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import { useDebouncedValue } from '../../../utils/useDebouncedValue.js';
import { findNavItem } from '../../../config/navigation.js';
import { orderCountries, useCountryOrder } from '../../../features/site/countryOrder.js';
import { clinicPath } from '../../../config/countries.js';
import { sanatoriumPath } from '../../../config/recordSlug.js';
import { tourPath } from '../../../config/tours.js';
import { articlePath } from '../../../config/blog.js';

// GET /Search/search (Kliniken-API.md): 2–100 characters, sent once the text
// has stayed the same for 300 ms.
const MIN_QUERY = 2;
const MAX_QUERY = 100;
const DEBOUNCE_MS = 300;

/** Group headings; the API returns the groups in this order and leaves out empty ones. */
const GROUP_TITLES = {
    Destination: 'nav.destinations',
    Clinic: 'navbar.clinics',
    Sanatorium: 'navbar.sanatoriums',
    Tour: 'navbar.tours',
    Newspaper: 'navbar.blogSingular',
};

/** The API returns no images: one icon per result type. */
const TYPE_ICONS = {
    Country: MapPin,
    Specialty: Stethoscope,
    Clinic: Building2,
    Sanatorium: Building2,
    Tour: Route,
    Newspaper: FileText,
};

/**
 * Where a result leads, by its type (Kliniken-API.md, "Kliklə hara getmək"):
 * `{ to }` for a page, `{ inquiry }` for a specialty that is booked through the
 * inquiry form. Detail pages redirect an id or an old slug to the English slug.
 */
function resultTarget(item) {
    const record = { slug: item.slug, id: item.id };
    switch (item.type) {
        case 'Country':
            return item.slug || item.key ? { to: `/destinations/${item.slug || item.key}` } : null;
        case 'Specialty':
            return item.linkType === 'Sanatoriums'
                ? { to: '/sanatoriums' }
                : { inquiry: { destination: item.countrySlug, specialty: item.key } };
        case 'Clinic':
            // /partner-hospitals/{countrySlug}/{slug}; without a known country /clinics/{slug}.
            return { to: clinicPath({ ...record, countryKey: item.countrySlug }) };
        case 'Sanatorium':
            return { to: sanatoriumPath(record) };
        case 'Tour':
            return { to: tourPath(record) };
        case 'Newspaper':
            return { to: articlePath({ ...record, categorySlug: item.categorySlug }) };
        default:
            return null;
    }
}

/**
 * Header search: a round 44px trigger that opens a panel under the header.
 * Searches on the server once the panel is open and at least two characters are typed.
 */
function SiteSearch({ open, onOpen, onClose }) {
    const { t } = useTranslation();
    const lang = useLang();
    const { openInquiry } = useInquiry();
    const countryOrder = useCountryOrder();
    const [query, setQuery] = useState('');
    const rootRef = useRef(null);
    const toggleRef = useRef(null);

    const trimmed = query.trim();
    const hasQuery = trimmed.length >= MIN_QUERY;
    const term = useDebouncedValue(trimmed, DEBOUNCE_MS);
    const { currentData, data, isError, isFetching } = useSearchQuery(
        { query: term, lang },
        { skip: !open || !hasQuery || term.length < MIN_QUERY },
    );

    // A failed search (429 after 60 a minute, or no connection) keeps the last
    // results under the error, as the API notes ask.
    const failed = hasQuery && isError && !isFetching;
    const result = currentData?.data ?? (failed ? data?.data : undefined);
    const groups = hasQuery
        ? (Array.isArray(result?.groups) ? result.groups : [])
            .filter((group) => GROUP_TITLES[group?.type] && Array.isArray(group.items) && group.items.length)
        : [];
    // Skeleton until the results for the typed text arrive.
    const pending = hasQuery && !currentData && !failed;
    const empty = hasQuery && Boolean(currentData) && groups.length === 0;
    // Quick links while nothing is typed: the destination and service shortcuts.
    const quickLinks = [
        ...orderCountries(findNavItem('destinations')?.children?.slice(1) || [], countryOrder),
        ...(findNavItem('services')?.children?.slice(1) || []),
    ];

    const close = () => {
        setQuery('');
        onClose();
    };

    // Outside click closes the panel.
    useEffect(() => {
        if (!open) return undefined;
        const handler = (e) => {
            if (rootRef.current && !rootRef.current.contains(e.target)) {
                setQuery('');
                onClose();
            }
        };
        document.addEventListener('pointerdown', handler);
        return () => document.removeEventListener('pointerdown', handler);
    }, [open, onClose]);

    const renderItem = (item) => {
        const target = resultTarget(item);
        if (!target) return null;
        const Icon = TYPE_ICONS[item.type] ?? Search;
        const body = (
            <>
                <span className="site-search__thumb" aria-hidden="true">
                    <Icon size={16} strokeWidth={1.75} />
                </span>
                <span className="site-search__name">
                    {item.title}
                    {/* City · country, or the country of a specialty: tells same-name rows apart. */}
                    {item.subtitle && <span className="site-search__meta"> · {item.subtitle}</span>}
                </span>
                <ArrowRight className="site-search__arrow flip-rtl" size={16} strokeWidth={1.75} aria-hidden="true" />
            </>
        );
        return (
            <li key={`${item.type}-${item.id}`}>
                {target.to ? (
                    <Link to={target.to} className="site-search__result" onClick={close}>{body}</Link>
                ) : (
                    <button
                        type="button"
                        className="site-search__result"
                        onClick={() => {
                            close();
                            openInquiry(target.inquiry);
                        }}
                    >
                        {body}
                    </button>
                )}
            </li>
        );
    };

    return (
        <div
            ref={rootRef}
            className={`site-search${open ? ' is-open' : ''}`}
            // Escape closes the panel and returns focus to the toggle.
            onKeyDown={(e) => {
                if (e.key === 'Escape' && open) {
                    e.stopPropagation();
                    close();
                    toggleRef.current?.focus();
                }
            }}
        >
            <button
                ref={toggleRef}
                type="button"
                className="nb-round-btn"
                aria-label={t('nav.search')}
                aria-expanded={open}
                onClick={() => (open ? close() : onOpen())}
            >
                {open
                    ? <X size={18} strokeWidth={1.75} aria-hidden="true" />
                    : <Search size={18} strokeWidth={1.75} aria-hidden="true" />}
            </button>

            {open && (
                <div className="site-search__panel" role="dialog" aria-label={t('nav.search')}>
                    <div className="site-search__field">
                        <Search size={18} strokeWidth={1.75} aria-hidden="true" />
                        <input
                            type="search"
                            name="q"
                            inputMode="search"
                            autoComplete="off"
                            spellCheck={false}
                            maxLength={MAX_QUERY}
                            // Opened on demand: typing is the expected next step.
                            autoFocus
                            placeholder={t('navbar.searchPlaceholder')}
                            aria-label={t('nav.search')}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                        />
                    </div>

                    <div className="site-search__results" aria-live="polite">
                        {pending && (
                            <div className="site-search__skeleton" aria-hidden="true"><span /><span /><span /></div>
                        )}

                        {failed && <p className="site-search__empty">{t('navbar.searchFailed')}</p>}

                        {empty && <p className="site-search__empty">{t('navbar.noResults')}</p>}

                        {groups.map((group) => (
                            <div key={group.type} className="site-search__group">
                                <p className="site-search__title">{t(GROUP_TITLES[group.type])}</p>
                                <ul>{group.items.map(renderItem)}</ul>
                            </div>
                        ))}

                        {!hasQuery && (
                            <div className="site-search__group">
                                <p className="site-search__title">{t('nav.destinations')} · {t('nav.services')}</p>
                                <div className="site-search__chips">
                                    {quickLinks.map((link) => (
                                        <Link key={link.key} to={link.to} className="site-search__chip" onClick={close}>
                                            {t(`nav.${link.key}`)}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default SiteSearch;
