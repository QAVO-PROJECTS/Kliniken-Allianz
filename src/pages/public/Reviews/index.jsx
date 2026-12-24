import './reviews.scss';
import { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, CloudOff, MessageSquareQuote, Search } from 'lucide-react';

import { useGetAllCustomerViewQuery } from '../../../api/userApi.js';
import { useSearchParams } from '../../../i18n/routing.jsx';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import ReviewCard from '../../../components/patterns/ReviewCard.jsx';
import VideoReviewDialog from '../../../components/patterns/VideoReviewDialog.jsx';
import ContactBand from '../../../components/patterns/ContactBand.jsx';
import EmptyState from '../../../components/patterns/EmptyState.jsx';
import { toColumns, useColumnCount } from '../../../components/patterns/useColumnCount.js';
import { COUNTRY_KEYS, reviewCountry, reviewSpecialty, specialtyOptions } from './reviewFilters.js';
import { orderCountries, useCountryOrder } from '../../../features/site/countryOrder.js';
import { isShowable, isVideoReview, reviewPills, reviewPoster, reviewQuote, reviewVideo } from './reviewDisplay.js';
import SeoTags from '../../../features/site/SeoTags.jsx';

/**
 * V2 "Pasiyent rəyləri" (Figma 139:17823 · tablet 139:40152 · mobile 139:40699):
 * head (H1 + kicker + intro), Review Cards in a masonry (3 / 2 / 1 columns,
 * second column 48px lower on desktop), Contact Band. A text review shows its
 * quote, a video review its poster and title; both carry the treatment country
 * and direction pills (older reviews: the name and the patient's country).
 * The video plays in a dialog with its transcript (139:18988).
 *
 * Filters (139:18259, no results 139:18660): "Ölkə" tabs, "İstiqamət" select,
 * result count and "Filtri sıfırla", kept in the URL (?country=germany&specialty=…),
 * on the review's treatment country and specialty (see reviewFilters.js).
 * Ratings are never shown (design note).
 */
function Reviews() {
    const { t } = useTranslation();
    const title = t('reviewsV2.title');
    const { data, isLoading, isError, isFetching, refetch } = useGetAllCustomerViewQuery();
    const reviews = useMemo(
        () => (data?.data || []).filter(isShowable),
        [data],
    );
    const [playing, setPlaying] = useState(null);
    const columns = useColumnCount();
    const uid = useId();
    const [params, setParams] = useSearchParams();
    const countryOrder = useCountryOrder();

    const country = COUNTRY_KEYS.includes(params.get('country')) ? params.get('country') : null;
    const options = specialtyOptions(country);
    const specialty = options.includes(params.get('specialty')) ? params.get('specialty') : null;
    const filtered = useMemo(
        () => reviews.filter((r) => (!country || reviewCountry(r) === country) && (!specialty || reviewSpecialty(r) === specialty)),
        [reviews, country, specialty],
    );
    const hasFilter = Boolean(country || specialty);

    const setFilter = (next) => {
        const merged = { country, specialty, ...next };
        // A specialty the new country does not offer is dropped.
        if (merged.specialty && !specialtyOptions(merged.country).includes(merged.specialty)) merged.specialty = null;
        const search = new URLSearchParams();
        if (merged.country) search.set('country', merged.country);
        if (merged.specialty) search.set('specialty', merged.specialty);
        setParams(search, { replace: true, preventScrollReset: true });
    };
    const reset = () => setFilter({ country: null, specialty: null });
    const resetButton = (className) => (
        <button type="button" className={className} onClick={reset}>{t('reviewsV2.filters.reset')}</button>
    );

    return (
        <div className="rv-v2">
            <SeoTags title={`${title} | Kliniken Allianz`} description={t('reviewsV2.intro')} />

            <div className="rv-v2__page wrap">
                <Breadcrumbs items={[{ label: t('nav.home'), to: '/' }, { label: t('nav.reviews') }]} />

                <header className="rv-v2__head">
                    <h1 className="rv-v2__title">{title}</h1>
                    <div className="rv-v2__intro">
                        <p className="rv-v2__kicker">{t('nav.reviews')}</p>
                        <p className="rv-v2__intro-text">{t('reviewsV2.intro')}</p>
                    </div>
                </header>

                <div className="rv-v2__list">
                    {reviews.length > 0 && (
                        <div className="rv-v2__filters" role="group" aria-label={t('reviewsV2.filters.label')}>
                            <div className="rv-v2__filter">
                                <span id={`${uid}-country`} className="rv-v2__filter-label">{t('reviewsV2.filters.country')}</span>
                                <div className="ds-tabs" role="tablist" aria-labelledby={`${uid}-country`}>
                                    {[null, ...orderCountries(COUNTRY_KEYS, countryOrder, { keyOf: (key) => key })].map((key) => (
                                        <button
                                            key={key ?? 'all'}
                                            type="button"
                                            role="tab"
                                            className="ds-tabs__tab"
                                            aria-selected={country === key}
                                            aria-controls={`${uid}-results`}
                                            onClick={() => setFilter({ country: key })}
                                        >
                                            {key ? t(`nav.${key}`) : t('reviewsV2.filters.all')}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <label className="rv-v2__filter rv-v2__select">
                                <span className="rv-v2__filter-label rv-v2__filter-label--strong">{t('reviewsV2.filters.specialty')}</span>
                                <span className="rv-v2__control">
                                    <select value={specialty ?? ''} onChange={(e) => setFilter({ specialty: e.target.value || null })}>
                                        <option value="">{t('reviewsV2.filters.allSpecialties')}</option>
                                        {options.map((key) => <option key={key} value={key}>{t(`specialties.${key}`)}</option>)}
                                    </select>
                                    <ChevronDown size={16} strokeWidth={2} aria-hidden="true" />
                                </span>
                            </label>

                            <div className="rv-v2__result">
                                <p className="rv-v2__count" aria-live="polite">{t('reviewsV2.count', { count: filtered.length })}</p>
                                {hasFilter && resetButton('rv-v2__reset')}
                            </div>
                        </div>
                    )}

                    {isLoading && (
                        <div className="rv-v2__skel" aria-hidden="true">
                            {[0, 1, 2].map((i) => <span key={i} />)}
                        </div>
                    )}

                    {!isLoading && !reviews.length && (
                        isError ? (
                            <EmptyState
                                icon={CloudOff}
                                title={t('partnerHospitalsV2.error.title')}
                                description={t('reviewsV2.errorText')}
                                action={(
                                    <button type="button" className="btn btn--secondary" onClick={() => refetch()} disabled={isFetching}>
                                        {t('partnerHospitalsV2.error.retry')}
                                    </button>
                                )}
                            />
                        ) : (
                            <EmptyState icon={MessageSquareQuote} title={t('reviewsV2.empty.title')} description={t('reviewsV2.empty.text')} />
                        )
                    )}

                    {reviews.length > 0 && !filtered.length && (
                        <div id={`${uid}-results`} className="rv-v2__empty">
                            <EmptyState
                                icon={Search}
                                title={t('reviewsV2.noResults.title')}
                                description={t('reviewsV2.noResults.text')}
                                action={resetButton('btn btn--secondary')}
                            />
                        </div>
                    )}

                    {filtered.length > 0 && (
                        <div id={`${uid}-results`} className={`rv-v2__masonry rv-v2__masonry--${columns}`}>
                            {toColumns(filtered, columns).map((col, c) => (
                                <ul key={c} className="rv-v2__col">
                                    {col.map((r) => {
                                        const caption = getLocalizedText(r, 'title').trim();
                                        return (
                                            <li key={r.id}>
                                                {isVideoReview(r) ? (
                                                    <ReviewCard
                                                        variant="video"
                                                        title={caption}
                                                        pills={reviewPills(r)}
                                                        poster={reviewPoster(r)}
                                                        video={reviewVideo(r)?.src}
                                                        tag={t('reviewsV2.video.tag')}
                                                        playLabel={t('reviewsV2.video.play', { title: caption || r.customerName })}
                                                        onPlay={() => setPlaying(r)}
                                                    />
                                                ) : (
                                                    <ReviewCard
                                                        variant="text"
                                                        quote={reviewQuote(r)}
                                                        pills={reviewPills(r)}
                                                        name={getLocalizedText(r, 'customerName').trim()}
                                                        meta={getLocalizedText(r, 'country').trim()}
                                                    />
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <ContactBand id="rv-band" />

            {playing && (
                <VideoReviewDialog
                    {...reviewVideo(playing)}
                    poster={reviewPoster(playing)}
                    title={getLocalizedText(playing, 'title').trim()}
                    transcript={getLocalizedText(playing, 'transcript').trim()}
                    onClose={() => setPlaying(null)}
                />
            )}
        </div>
    );
}

export default Reviews;
