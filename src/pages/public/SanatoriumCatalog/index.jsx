import './sanatoriumCatalog.scss';
import { useTranslation } from 'react-i18next';
import { CloudOff, Search } from 'lucide-react';

import { useGetAllSanatoriumQuery } from '../../../api/userApi.js';
import { SANATORIUM_CARD_IMAGES } from '../../../config/mediaUrls.js';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { useQueryParam } from '../Tours/useQueryParam.js';
import PageHead from '../../../components/patterns/PageHead.jsx';
import HospitalCard from '../../../components/patterns/HospitalCard.jsx';
import EmptyState from '../../../components/patterns/EmptyState.jsx';
import ContactBand from '../../../components/patterns/ContactBand.jsx';
import SearchField from '../../../components/ds/SearchField.jsx';

const NAME_FIELDS = ['name', 'nameEng', 'nameRu', 'nameArab', 'nameAlm'];
const normalize = (value) => String(value || '').toLocaleLowerCase().trim();
const matches = (item, q) => !q || NAME_FIELDS.some((f) => normalize(item?.[f]).includes(q));

/**
 * V2 "Sanatoriyalar" list (Figma 112:20461 · tablet 112:21674 · mobile 112:22300,
 * no results 112:22862). All partner sanatoriums are in Azerbaijan. The search
 * lives in ?q= so a filtered list can be shared; the count line is aria-live.
 * The API has no city field, so cards show the country only.
 */
function SanatoriumCatalog() {
    const { t } = useTranslation();
    const { data, isLoading, isError, isFetching, refetch } = useGetAllSanatoriumQuery();
    const [query, setQuery] = useQueryParam('q');
    const q = normalize(query);

    const all = data?.data || [];
    const found = all.filter((s) => matches(s, q));
    const country = t('nav.azerbaijan');
    const title = t('sanatoriumsV2.title');

    const count = isLoading || isError
        ? ''
        : q ? t('sanatoriumsV2.results', { count: found.length }) : t('sanatoriumsV2.count', { count: all.length });

    return (
        <div className="sc-v2">
            <title>{`${title} | Kliniken Allianz`}</title>

            <section className="sc-v2__intro wrap" aria-labelledby="sc-title">
                <PageHead
                    id="sc-title"
                    crumbs={[
                        { label: t('nav.home'), to: '/' },
                        { label: t('nav.partnerHospitals'), to: '/partner-hospitals' },
                        { label: title },
                    ]}
                    title={title}
                    kicker={country}
                    intro={t('sanatoriumsV2.intro')}
                />

                <div className="sc-v2__catalog">
                    <div className="sc-v2__controls">
                        <SearchField
                            className="sc-v2__search"
                            value={query}
                            onChange={setQuery}
                            label={t('sanatoriumsV2.search')}
                            placeholder={t('sanatoriumsV2.search')}
                            clearLabel={t('partnerHospitalsV2.clearSearch')}
                            disabled={isError && !all.length}
                        />
                        <p className="sc-v2__count" aria-live="polite">{count}</p>
                    </div>

                    {isError && !all.length ? (
                        <EmptyState
                            live
                            icon={CloudOff}
                            title={t('partnerHospitalsV2.error.title')}
                            description={t('partnerHospitalsV2.error.description')}
                            action={(
                                <button type="button" className="btn btn--secondary" onClick={() => refetch()} disabled={isFetching}>
                                    {t('partnerHospitalsV2.error.retry')}
                                </button>
                            )}
                        />
                    ) : q && !isLoading && !found.length ? (
                        <EmptyState
                            live
                            icon={Search}
                            title={t('partnerHospitalsV2.noResults.title')}
                            description={t('sanatoriumsV2.noResults', { query: query.trim() })}
                            action={(
                                <button type="button" className="btn btn--secondary" onClick={() => setQuery('')}>
                                    {t('partnerHospitalsV2.noResults.reset')}
                                </button>
                            )}
                        />
                    ) : (
                        <ul className="sc-v2__grid" aria-busy={isLoading}>
                            {isLoading
                                ? Array.from({ length: 8 }, (_, i) => <li key={i} className="sc-v2__skeleton" aria-hidden="true" />)
                                : found.map((s) => (
                                    <li key={s.id}>
                                        <HospitalCard
                                            variant="list"
                                            ratio="4 / 3"
                                            to={`/sanatoriums/${s.id}`}
                                            name={getLocalizedText(s, 'name').trim()}
                                            country={getLocalizedText(s, 'location').trim() || country}
                                            image={s.sanatoriumCardImage && SANATORIUM_CARD_IMAGES + s.sanatoriumCardImage}
                                        />
                                    </li>
                                ))}
                        </ul>
                    )}
                </div>
            </section>

            <ContactBand id="sc-band" />
        </div>
    );
}

export default SanatoriumCatalog;
