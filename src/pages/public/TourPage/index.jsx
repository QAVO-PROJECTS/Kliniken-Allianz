import './tourPage.scss';
import { useMemo } from 'react';
import { Link, Navigate, useLocation, useParams } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { BadgeCheck, CloudOff, MapPinned } from 'lucide-react';

import { useGetToursByIdQuery } from '../../../api/userApi.js';
import { TOUR_CARD_IMG, TOUR_IMAGES } from '../../../config/mediaUrls.js';
import { recordSlug } from '../../../config/recordSlug.js';
import { TOUR_DESTINATION, WELLNESS_PATH, WELLNESS_SECTIONS, tourPath, tourTypeKey } from '../../../config/tours.js';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import EmptyState from '../../../components/patterns/EmptyState.jsx';
import DetailSkeleton from '../../../components/patterns/DetailSkeleton.jsx';
import { DetailActions, DetailFacts, DetailGallery, DetailHead } from '../../../components/patterns/DetailHero.jsx';
import { uniqueByName } from '../../../components/patterns/detailData.js';

const TOURS = `${WELLNESS_PATH}#${WELLNESS_SECTIONS.tours}`;
const bySortOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);

/**
 * V2 tour detail (Figma 133:14810 · tablet 134:33123 · mobile 134:33379),
 * one template for every tour from the API. Head (hero tag = the tour's type,
 * "City · Country"), landscape gallery (the main photo, then the gallery in the
 * admin's order, each with its alt text), then "Tur haqqında" + "Tur paketinə
 * daxildir" beside a sticky summary card (stacked below 1200: about → summary →
 * included) with "Müddət" (when set) and "İstiqamət". Price and cars are never
 * shown. "Müraciət et" opens the inquiry with destination = Azerbaijan,
 * service = "Sağlamlıq turizmi · <tour>" and the tour's id.
 * The URL uses the English slug (tourPath): an id, another language's slug and
 * legacy /tours/:id links move to it.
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

    if (!pathname.startsWith(`${WELLNESS_PATH}/`) || id !== recordSlug(tour)) return <Navigate to={tourPath(tour)} replace />;

    return <TourView key={tour.id} tour={tour} />;
}

function TourView({ tour }) {
    const { t, i18n } = useTranslation();
    const { openInquiry } = useInquiry();

    const name = getLocalizedText(tour, 'name').trim();
    const description = getLocalizedText(tour, 'description').trim();
    const paragraphs = description.split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean);
    const country = t('nav.azerbaijan');
    // Figma: "Şəki · Azərbaycan" under the title, "Şəki, Azərbaycan" in the facts.
    const place = [...new Set([getLocalizedText(tour, 'location').trim(), country].filter(Boolean))];
    const duration = getLocalizedText(tour, 'duration').trim();
    const typeKey = tourTypeKey(tour.type);
    const service = `${t('wellnessV2.serviceShort')} · ${name}`;

    /* eslint-disable react-hooks/exhaustive-deps -- texts follow the language */
    // The main photo, then galleryItems[] in their order, each with its alt text
    // (older answers have only tourImages[]: names, no alt).
    const photos = useMemo(() => {
        const gallery = Array.isArray(tour.galleryItems) && tour.galleryItems.length
            ? [...tour.galleryItems].sort(bySortOrder).map((g) => ({ src: TOUR_IMAGES + g.name, alt: getLocalizedText(g, 'alt') }))
            : (tour.tourImages || []).map((img) => ({ src: TOUR_IMAGES + img, alt: '' }));
        return [
            ...(tour.cardImage ? [{ src: TOUR_CARD_IMG + tour.cardImage, alt: getLocalizedText(tour, 'cardImageAlt') }] : []),
            ...gallery,
        ].filter((photo, i, all) => all.findIndex((x) => x.src === photo.src) === i);
    }, [tour, i18n.resolvedLanguage]);
    // One entry per visible name, in the admin's order.
    const included = useMemo(() => uniqueByName([...(tour.services || [])].sort(bySortOrder)), [tour, i18n.resolvedLanguage]);
    /* eslint-enable react-hooks/exhaustive-deps */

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

            <DetailHead tag={typeKey ? t(typeKey) : t('tourDetailV2.tag')} title={name} location={place.join(' · ')} />

            <DetailGallery images={photos.map((photo) => photo.src)} alts={photos.map((photo) => photo.alt)} name={name} variant="landscape" />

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
                    <DetailFacts
                        facts={[
                            ...(duration ? [{ label: t('tourDetailV2.duration'), value: duration }] : []),
                            { label: t('tourDetailV2.destination'), value: place.join(', ') },
                        ]}
                    />
                    <DetailActions
                        onApply={() => openInquiry({ destination: TOUR_DESTINATION, service, tourId: tour.id })}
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
