import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Building2, Search, X } from 'lucide-react';

import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import {
    useGetAllClinicQuery,
    useGetAllSanatoriumQuery,
    // V2: tours, doctors and the category / service detail pages are not in the
    // Figma design, so their search groups are hidden.
    // useGetAllToursQuery,
    // useGetAllDoctorsQuery,
    // useGetAllCategoryQuery,
    // useGetAllServiceQuery,
} from '../../../api/userApi.js';
import { CLINIC_CARD_IMAGES, SANATORIUM_CARD_IMAGES } from '../../../config/mediaUrls.js';
import { findNavItem } from '../../../config/navigation.js';
import { clinicPath } from '../../../config/countries.js';

const MIN_QUERY = 2;
const matches = (text, query) => (text || '').toLowerCase().includes(query);

/** Result thumbnail; falls back to an icon when the image is missing. */
function ResultThumb({ src }) {
    const [failed, setFailed] = useState(false);
    return (
        <span className="site-search__thumb" aria-hidden="true">
            {src && !failed ? (
                <img src={src} alt="" width="40" height="40" loading="lazy" decoding="async" onError={() => setFailed(true)} />
            ) : (
                <Building2 size={16} strokeWidth={1.75} />
            )}
        </span>
    );
}

/**
 * Header search: a round 44px trigger that opens a panel under the header.
 * The catalog queries only run once the panel has been opened.
 */
function SiteSearch({ open, onOpen, onClose }) {
    const { t } = useTranslation();
    const [query, setQuery] = useState('');
    const [requested, setRequested] = useState(false);
    const rootRef = useRef(null);
    const toggleRef = useRef(null);

    const skip = { skip: !requested };
    const { data: clinicsData, isLoading: clinicsLoading, isError: clinicsError } = useGetAllClinicQuery(undefined, skip);
    const { data: sanatoriumsData, isLoading: sanatoriumsLoading, isError: sanatoriumsError } = useGetAllSanatoriumQuery(undefined, skip);

    const q = query.trim().toLowerCase();
    const hasQuery = q.length >= MIN_QUERY;

    const results = useMemo(() => {
        if (!hasQuery) return null;
        const byName = (list) => (list || []).filter((item) => matches(getLocalizedText(item, 'name'), q));
        return [
            {
                key: 'clinics',
                title: t('nav.partnerHospitals'),
                items: byName(clinicsData?.data).map((item) => ({
                    id: item.id,
                    to: clinicPath(item),
                    name: getLocalizedText(item, 'name'),
                    img: item.clinicCardImage && CLINIC_CARD_IMAGES + item.clinicCardImage,
                })),
            },
            {
                key: 'sanatoriums',
                title: t('nav.wellness'),
                items: byName(sanatoriumsData?.data).map((item) => ({
                    id: item.id,
                    to: `/sanatoriums/${item.id}`,
                    name: getLocalizedText(item, 'name'),
                    img: item.sanatoriumCardImage && SANATORIUM_CARD_IMAGES + item.sanatoriumCardImage,
                })),
            },
        ].filter((group) => group.items.length > 0);
    }, [hasQuery, q, clinicsData, sanatoriumsData, t]);

    // Loading only while a request is in flight and nothing has arrived yet; when
    // both catalogs failed the panel says so instead of spinning forever.
    const isLoading = (clinicsLoading || sanatoriumsLoading) && !clinicsData && !sanatoriumsData;
    const failed = clinicsError && sanatoriumsError;
    // Quick links while nothing is typed: the destination and service shortcuts.
    const quickLinks = [
        ...(findNavItem('destinations')?.children?.slice(1) || []),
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
                onClick={() => {
                    if (open) {
                        close();
                    } else {
                        setRequested(true);
                        onOpen();
                    }
                }}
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
                            // Opened on demand: typing is the expected next step.
                            autoFocus
                            placeholder={t('navbar.searchPlaceholder')}
                            aria-label={t('nav.search')}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                        />
                    </div>

                    <div className="site-search__results" aria-live="polite">
                        {hasQuery && isLoading && (
                            <div className="site-search__skeleton" aria-hidden="true"><span /><span /><span /></div>
                        )}

                        {hasQuery && !isLoading && failed && (
                            <p className="site-search__empty">{t('partnerHospitalsV2.error.title')}</p>
                        )}

                        {hasQuery && !isLoading && !failed && results?.length === 0 && (
                            <p className="site-search__empty">{t('navbar.noResults')}</p>
                        )}

                        {results?.map((group) => (
                            <div key={group.key} className="site-search__group">
                                <p className="site-search__title">{group.title}</p>
                                <ul>
                                    {group.items.map((item) => (
                                        <li key={item.id}>
                                            <Link to={item.to} className="site-search__result" onClick={close}>
                                                <ResultThumb src={item.img} />
                                                <span className="site-search__name">{item.name}</span>
                                                <ArrowRight className="site-search__arrow flip-rtl" size={16} strokeWidth={1.75} aria-hidden="true" />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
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
