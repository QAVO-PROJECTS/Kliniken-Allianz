import './partnerHospitals.scss';
import { useState } from 'react';
import { Link, useParams } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CloudOff, Hourglass, Search } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

import { useGetAllClinicQuery, useGetAllSanatoriumQuery } from '../../../api/userApi.js';
import { CLINIC_CARD_IMAGES, SANATORIUM_CARD_IMAGES } from '../../../config/mediaUrls.js';
import { COUNTRIES, clinicPath, findCountry } from '../../../config/countries.js';
import { sanatoriumPath } from '../../../config/recordSlug.js';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { useClinicCountries } from '../../../features/clinics/useClinicCountries.js';
import { orderCountries, useCountryOrder } from '../../../features/site/countryOrder.js';
import { useDebouncedValue } from '../../../utils/useDebouncedValue.js';
import { useWhatsAppHref } from '../../../features/whatsapp/whatsappLink.js';
import PageHead from '../../../components/patterns/PageHead.jsx';
import HospitalCard from '../../../components/patterns/HospitalCard.jsx';
import EmptyState from '../../../components/patterns/EmptyState.jsx';
import ContactBand from '../../../components/patterns/ContactBand.jsx';
import SearchField from '../../../components/ds/SearchField.jsx';
import NotFound from '../NotFound/index.jsx';
import SeoTags from '../../../features/site/SeoTags.jsx';

const BASE = '/partner-hospitals';
const SANATORIUM_PREVIEW = 6;
const NAME_FIELDS = ['name', 'nameEng', 'nameRu', 'nameArab', 'nameAlm'];

const normalize = (value) => String(value || '').toLocaleLowerCase().trim();
const matches = (item, query) => !query || NAME_FIELDS.some((f) => normalize(item?.[f]).includes(query));

/**
 * V2 "Tərəfdaş xəstəxanalar" catalog (Figma 107:16031 landing, 103:6669 Germany,
 * 105:7427 Azerbaijan, 105:7756 Turkey empty state, 103:7210 / 103:7394 search).
 * Country tabs are links to /partner-hospitals/:country; the landing previews
 * the first country. A country without clinics gets no tab (design note:
 * empty content is not published); its URL shows an empty state.
 * Tabs come from one small request per country (shared with the home page);
 * the catalog loads its own country (countryId) and searches on the server.
 */
function PartnerHospitals() {
    const { country: slug } = useParams();
    const { t } = useTranslation();
    const { withClinics, isLoading, isError } = useClinicCountries();
    const countryOrder = useCountryOrder();

    const routeCountry = slug ? findCountry(slug) : null;
    if (slug && !routeCountry) return <NotFound />;

    const baseTabs = isLoading || isError ? COUNTRIES.filter((c) => c.key !== 'turkey') : withClinics;
    // A country reached by URL keeps its tab, even while it has no clinics.
    const tabs = orderCountries(COUNTRIES.filter((c) => baseTabs.includes(c) || c === routeCountry), countryOrder, { hideMissing: false });
    const active = routeCountry ?? tabs[0] ?? COUNTRIES[0];
    const title = t('nav.partnerHospitals');

    const crumbs = slug
        ? [{ label: t('nav.home'), to: '/' }, { label: title, to: BASE }, { label: t(`nav.${active.key}`) }]
        : [{ label: t('nav.home'), to: '/' }, { label: title }];

    return (
        <div className="ph-v2">
            <SeoTags title={`${slug ? `${title} — ${t(`nav.${active.key}`)}` : title} | Kliniken Allianz`} />

            <section className="ph-v2__intro wrap" aria-labelledby="ph-title">
                <PageHead
                    id="ph-title"
                    crumbs={crumbs}
                    title={title}
                    kicker={slug ? t(`nav.${active.key}`) : tabs.map((c) => t(`nav.${c.key}`)).join(' · ')}
                    intro={t(slug ? `partnerHospitalsV2.intro.${active.key}` : 'partnerHospitalsV2.intro.all')}
                />

                <Catalog key={active.key} country={active} tabs={tabs} isLanding={!slug} />
            </section>

            <ContactBand id="ph-band" />
        </div>
    );
}

function Catalog({ country, tabs, isLanding }) {
    const { t } = useTranslation();
    const whatsapp = useWhatsAppHref();
    const [query, setQuery] = useState('');
    const q = normalize(query);
    const isAzerbaijan = country.key === 'azerbaijan';
    const name = t(`nav.${country.key}`);

    // The whole country (no page / pageSize: the page has no pager), then the server search
    // (names and cities, every language, diacritics ignored). Until its answer for the
    // settled text arrives, the loaded list is filtered by name here.
    const searchText = useDebouncedValue(query.trim(), 300);
    const settled = searchText === query.trim();
    const { data, isLoading, isError, refetch: onRetry } = useGetAllClinicQuery({ countryId: country.key });
    const clinicSearch = useGetAllClinicQuery({ countryId: country.key, search: searchText }, { skip: !searchText });
    const { data: sanData, isLoading: sanLoading, isError: sanError, refetch: sanRefetch } = useGetAllSanatoriumQuery(undefined, { skip: !isAzerbaijan });
    const sanSearch = useGetAllSanatoriumQuery({ search: searchText }, { skip: !isAzerbaijan || !searchText });
    const clinics = data?.data || [];
    const sanatoriums = isAzerbaijan ? sanData?.data || [] : [];
    const searched = (result, list) => (!q ? list
        : settled && Array.isArray(result.currentData?.data) ? result.currentData.data
            : list.filter((item) => matches(item, q)));

    // While the server search runs, "no results" and the count wait for its answer.
    const searching = Boolean(q) && (!settled || clinicSearch.isFetching || (isAzerbaijan && sanSearch.isFetching));
    const foundClinics = searched(clinicSearch, clinics);
    const foundSanatoriums = isAzerbaijan ? searched(sanSearch, sanatoriums) : [];
    const shownSanatoriums = q ? foundSanatoriums : foundSanatoriums.slice(0, SANATORIUM_PREVIEW);
    const total = foundClinics.length + foundSanatoriums.length;
    const loading = isLoading || (isAzerbaijan && sanLoading);
    const sanFailed = isAzerbaijan && sanError;
    // Azerbaijan loads two lists: the whole catalog fails only when both do;
    // one failed list shows its own inline error inside its group.
    const failed = !loading && (isAzerbaijan ? isError && sanFailed : isError);
    const empty = !loading && !failed && !isError && !sanFailed && !clinics.length && !sanatoriums.length;
    const groupError = (retry) => (
        <div className="ph-v2__group-error" role="alert">
            <p>{t('partnerHospitalsV2.error.title')}</p>
            <button type="button" className="btn btn--secondary btn--sm" onClick={retry}>{t('partnerHospitalsV2.error.retry')}</button>
        </div>
    );

    const clinicCard = (clinic) => (
        <li key={clinic.id}>
            <HospitalCard
                variant="catalog"
                ratio="4 / 3"
                to={clinicPath(clinic)}
                name={getLocalizedText(clinic, 'name').trim()}
                city={getLocalizedText(clinic, 'city').trim()}
                country={name}
                image={clinic.clinicCardImage && CLINIC_CARD_IMAGES + clinic.clinicCardImage}
                imageAlt={getLocalizedText(clinic, 'cardImageAlt').trim()}
            />
        </li>
    );
    const skeletons = (n) => Array.from({ length: n }, (_, i) => <li key={i} className="ph-v2__skeleton" aria-hidden="true" />);

    return (
        <div className="ph-v2__catalog">
            <div className="ph-v2__controls">
                <nav className="ds-tabs" aria-label={t('partnerHospitalsV2.tabs')}>
                    {tabs.map((c) => (
                        <Link
                            key={c.key}
                            to={`${BASE}/${c.key}`}
                            className="ds-tabs__tab"
                            aria-current={c.key === country.key ? (isLanding ? 'true' : 'page') : undefined}
                        >
                            {t(`nav.${c.key}`)}
                        </Link>
                    ))}
                </nav>
                <SearchField
                    className="ph-v2__search"
                    value={query}
                    onChange={setQuery}
                    label={t('partnerHospitalsV2.search')}
                    placeholder={t('partnerHospitalsV2.search')}
                    clearLabel={t('partnerHospitalsV2.clearSearch')}
                    disabled={empty || failed}
                />
            </div>

            <p className="ph-v2__count" aria-live="polite">
                {q && !loading && !searching && total > 0 ? t('partnerHospitalsV2.results', { query: query.trim(), count: total }) : ''}
            </p>

            {failed ? (
                <EmptyState
                    live
                    icon={CloudOff}
                    title={t('partnerHospitalsV2.error.title')}
                    description={t('partnerHospitalsV2.error.description')}
                    action={(
                        <button type="button" className="btn btn--secondary" onClick={() => { onRetry(); if (isAzerbaijan) sanRefetch(); }}>
                            {t('partnerHospitalsV2.error.retry')}
                        </button>
                    )}
                />
            ) : empty ? (
                <EmptyState
                    icon={Hourglass}
                    title={t('partnerHospitalsV2.pending.title')}
                    description={t('partnerHospitalsV2.pending.description', { country: name })}
                    action={(
                        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn--whatsapp">
                            <FaWhatsapp size={20} aria-hidden="true" />
                            {t('nav.whatsappCta')}
                        </a>
                    )}
                />
            ) : q && !loading && !searching && total === 0 ? (
                <EmptyState
                    live
                    icon={Search}
                    title={t('partnerHospitalsV2.noResults.title')}
                    description={t('partnerHospitalsV2.noResults.description', { query: query.trim() })}
                    action={(
                        <button type="button" className="btn btn--secondary" onClick={() => setQuery('')}>
                            {t('partnerHospitalsV2.noResults.reset')}
                        </button>
                    )}
                />
            ) : isAzerbaijan ? (
                <>
                    {(loading || foundClinics.length > 0 || (isError && !q)) && (
                        <section className="ph-v2__group" aria-labelledby="ph-clinics-title">
                            <div className="ph-v2__group-head">
                                <div>
                                    <h2 id="ph-clinics-title" className="ph-v2__group-title">
                                        {t('partnerHospitalsV2.clinics.title')}
                                        {!loading && <span className="ph-v2__count-pill">{clinics.length}</span>}
                                    </h2>
                                    <p className="ph-v2__group-desc">{t('partnerHospitalsV2.clinics.description', { country: name })}</p>
                                </div>
                            </div>
                            {!loading && isError ? groupError(onRetry) : (
                                <ul className="ph-v2__grid ph-v2__grid--4" aria-busy={loading}>
                                    {loading ? skeletons(4) : foundClinics.map(clinicCard)}
                                </ul>
                            )}
                        </section>
                    )}

                    {(loading || foundSanatoriums.length > 0 || (sanFailed && !q)) && (
                        <section className="ph-v2__group ph-v2__group--boxed" aria-labelledby="ph-san-title">
                            <div className="ph-v2__group-head">
                                <div>
                                    <h2 id="ph-san-title" className="ph-v2__group-title">
                                        {t('partnerHospitalsV2.sanatoriums.title')}
                                        {!loading && <span className="ph-v2__count-pill">{sanatoriums.length}</span>}
                                    </h2>
                                    <p className="ph-v2__group-desc">{t('partnerHospitalsV2.sanatoriums.description')}</p>
                                </div>
                                <Link to="/sanatoriums" className="ds-link">
                                    {t('partnerHospitalsV2.sanatoriums.all')}
                                    <ArrowRight className="flip-rtl" size={16} strokeWidth={1.75} aria-hidden="true" />
                                </Link>
                            </div>
                            {!loading && sanFailed ? groupError(() => sanRefetch()) : (
                                <ul className="ph-v2__grid ph-v2__grid--3 ph-v2__grid--wide-gap" aria-busy={loading}>
                                    {loading ? skeletons(3) : shownSanatoriums.map((s) => (
                                        <li key={s.id}>
                                            <HospitalCard
                                                variant="catalog"
                                                ratio="4 / 3"
                                                to={sanatoriumPath(s)}
                                                name={getLocalizedText(s, 'name').trim()}
                                                city={getLocalizedText(s, 'city').trim()}
                                                country={getLocalizedText(s, 'location').trim() || name}
                                                image={s.sanatoriumCardImage && SANATORIUM_CARD_IMAGES + s.sanatoriumCardImage}
                                                imageAlt={getLocalizedText(s, 'cardImageAlt').trim()}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    )}
                </>
            ) : (
                <section aria-labelledby="ph-list-title">
                    <h2 id="ph-list-title" className="visually-hidden">{t('partnerHospitalsV2.listTitle', { country: name })}</h2>
                    <ul className="ph-v2__grid ph-v2__grid--3" aria-busy={loading}>
                        {loading ? skeletons(3) : foundClinics.map(clinicCard)}
                    </ul>
                </section>
            )}
        </div>
    );
}

export default PartnerHospitals;
