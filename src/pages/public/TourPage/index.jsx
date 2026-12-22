import './tourPage.scss';
import { useMemo } from 'react';
import { Link, Navigate, useLocation, useParams } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { BadgeCheck, CloudOff, MapPinned } from 'lucide-react';

import { useGetToursByIdQuery } from '../../../api/userApi.js';
import { TOUR_CARD_IMG, TOUR_IMAGES } from '../../../config/mediaUrls.js';
import { TOUR_DESTINATION, WELLNESS_PATH, WELLNESS_SECTIONS, tourPath } from '../../../config/tours.js';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import EmptyState from '../../../components/patterns/EmptyState.jsx';
import DetailSkeleton from '../../../components/patterns/DetailSkeleton.jsx';
import { DetailActions, DetailFacts, DetailGallery, DetailHead } from '../../../components/patterns/DetailHero.jsx';
import { uniqueByName } from '../../../components/patterns/detailData.js';

const TOURS = `${WELLNESS_PATH}#${WELLNESS_SECTIONS.tours}`;

/**
 * V2 tour detail (Figma 133:14810 · tablet 134:33123 · mobile 134:33379),
 * one template for every tour from the API. Head, landscape gallery, then
 * "Tur haqqında" + "Tur paketinə daxildir" beside a sticky summary card
 * (stacked below 1200: about → summary → included).
 * Hidden until the API has them: duration ("Müddət"), city, route; price is
 * never shown. "Müraciət et" opens the inquiry with
 * destination = Azerbaijan and service = "Sağlamlıq turizmi · <tour>".
 * Legacy /tours/:id links land here and move to the canonical URL.
 */
function TourPage() {
    const { id } = useParams();
    const { pathname } = useLocation();
    const { t } = useTranslation();
    const { currentData, isLoading, isError, error, isFetching, refetch } = useGetToursByIdQuery(id);
    // currentData, not data: while another id loads, data still holds the previous
    // record, which would render (or canonical-redirect to) the wrong page.
    const tour = currentData?.data;
    // The API answers an unknown id with 400 "Tur tapılmadı": that is not-found, not a failure.
    const failed = isError && ![400, 404].includes(error?.status);

    if (isLoading || (isFetching && !currentData)) return <DetailSkeleton />;

    if (!tour) {
        return (
            <div className="p-detail p-detail--page wrap">
                <Breadcrumbs
                    items={[
                        { label: t('nav.home'), to: '/' },
                        { label: t('nav.services'), to: '/services' },
                        { label: t('servicesV2.cards.wellness.title'), to: WELLNESS_PATH },
                        { label: '…' },
                    ]}
                />
                {failed ? (
                    <EmptyState
                        icon={CloudOff}
                        title={t('partnerHospitalsV2.error.title')}
                        description={t('tourDetailV2.errorText')}
                        action={(
                            <button type="button" className="btn btn--secondary" onClick={() => refetch()} disabled={isFetching}>
                                {t('partnerHospitalsV2.error.retry')}
                            </button>
                        )}
                    />
                ) : (
                    <EmptyState
                        icon={MapPinned}
                        title={t('tourDetailV2.notFound.title')}
                        description={t('tourDetailV2.notFound.text')}
                        action={<Link to={TOURS} className="btn btn--secondary">{t('tourDetailV2.all')}</Link>}
                    />
                )}
            </div>
        );
    }

    if (pathname !== tourPath(tour)) return <Navigate to={tourPath(tour)} replace />;

    return <TourView key={tour.id} tour={tour} />;
}

function TourView({ tour }) {
    const { t, i18n } = useTranslation();
    const { openInquiry } = useInquiry();

    const name = getLocalizedText(tour, 'name').trim();
    const description = getLocalizedText(tour, 'description').trim();
    const paragraphs = description.split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean);
    const country = t('nav.azerbaijan');
    const service = `${t('wellnessV2.serviceShort')} · ${name}`;

    const images = useMemo(() => [...new Set([
        tour.cardImage && TOUR_CARD_IMG + tour.cardImage,
        ...(tour.tourImages || []).map((img) => TOUR_IMAGES + img),
    ].filter(Boolean))], [tour]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- names follow the language
    const included = useMemo(() => uniqueByName(tour.services), [tour, i18n.resolvedLanguage]);

    return (
        <div className="p-detail p-detail--page tr-v2 wrap">
            <title>{`${name} | Kliniken Allianz`}</title>
            {description && <meta name="description" content={description.slice(0, 160)} />}

            <Breadcrumbs
                items={[
                    { label: t('nav.home'), to: '/' },
                    { label: t('nav.services'), to: '/services' },
                    { label: t('servicesV2.cards.wellness.title'), to: WELLNESS_PATH },
                    { label: name },
                ]}
            />

            <DetailHead tag={t('tourDetailV2.tag')} title={name} location={country} />

            <DetailGallery images={images} name={name} variant="landscape" />

            <div className="tr-v2__body">
                {paragraphs.length > 0 && (
                    <section className="tr-v2__about" aria-labelledby="tr-about">
                        <h2 id="tr-about" className="p-detail__eyebrow">{t('tourDetailV2.about')}</h2>
                        {paragraphs.map((p) => <p key={p.slice(0, 32)} className="tr-v2__text">{p}</p>)}
                    </section>
                )}

                {included.length > 0 && (
                    <section className="tr-v2__included" aria-labelledby="tr-included">
                        <h2 id="tr-included" className="tr-v2__included-title">{t('tourDetailV2.included')}</h2>
                        <ul className="tr-v2__list">
                            {included.map((s) => (
                                <li key={s.id}>
                                    <BadgeCheck size={24} strokeWidth={1.5} aria-hidden="true" />
                                    {s.name}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <aside className="p-detail__about tr-v2__summary" aria-labelledby="tr-summary">
                    <div className="p-detail__about-text">
                        <h2 id="tr-summary" className="p-detail__eyebrow">{t('tourDetailV2.summary')}</h2>
                        <p className="tr-v2__summary-name">{name}</p>
                    </div>
                    {/* "Müddət" row: hidden until the API has an approved duration. */}
                    <DetailFacts facts={[{ label: t('tourDetailV2.destination'), value: country }]} />
                    <DetailActions
                        onApply={() => openInquiry({ destination: TOUR_DESTINATION, service })}
                        applyLabel={t('clinicDetailV2.apply')}
                        whatsappLabel={t('clinicDetailV2.whatsapp')}
                        note={t('tourDetailV2.note', { service })}
                    />
                </aside>
            </div>
        </div>
    );
}

export default TourPage;
