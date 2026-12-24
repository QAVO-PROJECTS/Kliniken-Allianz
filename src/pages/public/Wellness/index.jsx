import './wellness.scss';
import { Link } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { CloudOff } from 'lucide-react';

import naftalanSanatoriumsImg from '../../../assets/v2/wellness/naftalan-sanatoriums.jpg';
import otherSanatoriumsImg from '../../../assets/v2/wellness/other-sanatoriums.jpg';
import naftalanTourImg from '../../../assets/v2/wellness/naftalan-tour.jpg';
import { useGetAllToursQuery } from '../../../api/userApi.js';
import { TOUR_CARD_IMG } from '../../../config/mediaUrls.js';
import { TOUR_DESTINATION, TOUR_TYPE, WELLNESS_SECTIONS, tourPath, tourTypeKey } from '../../../config/tours.js';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import SectionHead from '../../../components/ds/SectionHead.jsx';
import ArrowDot from '../../../components/ds/ArrowDot.jsx';
import ServiceCard from '../../../components/patterns/ServiceCard.jsx';
import TourCard from '../../../components/patterns/TourCard.jsx';
import ContactBand from '../../../components/patterns/ContactBand.jsx';
import EmptyState from '../../../components/patterns/EmptyState.jsx';
import TourMasonry from './TourMasonry.jsx';
import { useWhatsAppTemplate } from '../../../features/whatsapp/whatsappLink.js';
import SeoTags from '../../../features/site/SeoTags.jsx';

const SANATORIUMS = '/sanatoriums';

/** First paragraph of an API description, for the two-line card text. */
const firstParagraph = (text) => text.split(/\r?\n\s*\r?\n/)[0].trim();
/** "Rayonlara turlar": region and city tours, and older tours with no type yet (doc Bölmə 4). */
const REGIONAL = [TOUR_TYPE.regionTour, TOUR_TYPE.cityTour, null];

/**
 * V2 "Sağlamlıq turizmi və istirahət" (Figma 132:15207 · tablet 132:31688 ·
 * mobile 132:31930). Three sections:
 *  - Sanatoriums: two Service Cards. Each slot shows a "Sanatoriya səfəri"
 *    tour (type SanatoriumTrip, in the admin's order) and opens its page; a
 *    slot with no such tour keeps its card into the /sanatoriums list;
 *  - Naftalan tour: the NaftalanTour tour's card into its page ("Ətraflı bax");
 *    with no such tour, a brand card that opens the inquiry (1–3 days,
 *    treatment course not included — from the brief);
 *  - Regional tours: region and city tours (and older tours with no type) from
 *    the API as Tour Cards in a masonry, each opening the tour template.
 * Prices are never shown. While the tours load (or if they fail) the cards
 * above keep their current text.
 * Ends with the Contact Band.
 */
function Wellness() {
    const { t } = useTranslation();
    const { openInquiry } = useInquiry();
    useWhatsAppTemplate('wellness');
    // The same request as RegionalTours (one cache entry).
    const { data } = useGetAllToursQuery();
    const tours = Array.isArray(data?.data) ? data.data : [];
    const trips = tours.filter((tour) => tour.type === TOUR_TYPE.sanatoriumTrip);
    const naftalanTour = tours.find((tour) => tour.type === TOUR_TYPE.naftalanTour);
    const title = t('servicesV2.cards.wellness.title');
    const details = t('homeV2.common.details');

    const sanatoriumCard = (key, n) => ({
        index: String(n).padStart(2, '0'),
        eyebrow: t(`wellnessV2.sanatoriums.${key}.eyebrow`),
        title: t(`wellnessV2.sanatoriums.${key}.title`),
        description: t(`wellnessV2.sanatoriums.${key}.description`),
        ctaLabel: details,
        titleAs: 'h3',
    });
    // A sanatorium trip in a card slot: its place (else its type), name, first paragraph, photo and page.
    const tripCard = (tour, n, image) => ({
        index: String(n).padStart(2, '0'),
        eyebrow: getLocalizedText(tour, 'location').trim() || t(tourTypeKey(tour.type)),
        title: getLocalizedText(tour, 'name').trim(),
        description: firstParagraph(getLocalizedText(tour, 'description')),
        image: tour.cardImage ? TOUR_CARD_IMG + tour.cardImage : image,
        to: tourPath(tour),
        ctaLabel: details,
        titleAs: 'h3',
    });
    // The design has two slots: the first two trips, else the current card.
    const slot = (n, key, image, to) => (trips[n - 1] ? tripCard(trips[n - 1], n, image) : { ...sanatoriumCard(key, n), image, to });

    return (
        <div className="wl-v2">
            <SeoTags title={`${title} | Kliniken Allianz`} description={t('wellnessV2.lead')} />

            <div className="wl-v2__page wrap">
                <Breadcrumbs
                    items={[
                        { label: t('nav.home'), to: '/' },
                        { label: t('nav.services'), to: '/services' },
                        { label: title },
                    ]}
                />

                <header className="wl-v2__head">
                    <h1 className="wl-v2__title">{title}</h1>
                    <p className="wl-v2__lead">{t('wellnessV2.lead')}</p>
                </header>

                <section id={WELLNESS_SECTIONS.sanatoriums} className="wl-v2__section" aria-labelledby="wl-sanatoriums">
                    <SectionHead
                        id="wl-sanatoriums"
                        title={t('wellnessV2.sanatoriums.title')}
                        aside={t('wellnessV2.sanatoriums.aside')}
                        action={(
                            <Link to={SANATORIUMS} className="btn btn--secondary wl-v2__action">
                                {t('sanatoriumsV2.all')}
                                <ArrowDot />
                            </Link>
                        )}
                    />
                    <div className="wl-v2__pair">
                        <div className="wl-v2__pair-main">
                            <ServiceCard variant="stacked" {...slot(1, 'naftalan', naftalanSanatoriumsImg, `${SANATORIUMS}?q=Naftalan`)} />
                        </div>
                        <div className="wl-v2__pair-offset">
                            <ServiceCard variant="portrait" {...slot(2, 'other', otherSanatoriumsImg, SANATORIUMS)} />
                        </div>
                    </div>
                </section>

                <section id={WELLNESS_SECTIONS.naftalanTour} className="wl-v2__section" aria-labelledby="wl-naftalan">
                    <SectionHead id="wl-naftalan" title={t('wellnessV2.naftalanTour.title')} aside={t('wellnessV2.naftalanTour.aside')} />
                    {naftalanTour ? (
                        // Figma 132:15331: "Ətraflı bax" into the tour page (its inquiry sends the tour's id).
                        <ServiceCard
                            variant="brand"
                            index="03"
                            image={naftalanTour.cardImage ? TOUR_CARD_IMG + naftalanTour.cardImage : naftalanTourImg}
                            eyebrow={getLocalizedText(naftalanTour, 'duration').trim() || t('wellnessV2.naftalanTour.eyebrow')}
                            title={getLocalizedText(naftalanTour, 'name').trim()}
                            description={firstParagraph(getLocalizedText(naftalanTour, 'description'))}
                            ctaLabel={details}
                            titleAs="h3"
                            to={tourPath(naftalanTour)}
                        />
                    ) : (
                        <ServiceCard
                            variant="brand"
                            index="03"
                            image={naftalanTourImg}
                            eyebrow={t('wellnessV2.naftalanTour.eyebrow')}
                            title={t('wellnessV2.naftalanTour.title')}
                            description={t('wellnessV2.naftalanTour.description')}
                            ctaLabel={t('clinicDetailV2.apply')}
                            titleAs="h3"
                            onClick={() => openInquiry({
                                destination: TOUR_DESTINATION,
                                service: `${t('wellnessV2.serviceShort')} · ${t('wellnessV2.naftalanTour.title')}`,
                            })}
                        />
                    )}
                </section>

                <RegionalTours details={details} />
            </div>

            <ContactBand id="wl-band" />
        </div>
    );
}

/** "Rayonlara turlar": API tours (REGIONAL types); skeleton while loading, retry on error, hidden when empty. */
function RegionalTours({ details }) {
    const { t, i18n } = useTranslation();
    const { data, isLoading, isError, isFetching, refetch } = useGetAllToursQuery();
    const tours = (Array.isArray(data?.data) ? data.data : []).filter((tour) => REGIONAL.includes(tour.type ?? null));
    // Figma: "RAYON TURU" on a region tour, the city ("BAKI") on a city tour; untyped tours keep "Azərbaycan".
    const eyebrow = (tour) => {
        const typeKey = tourTypeKey(tour.type);
        if (tour.type === TOUR_TYPE.cityTour) return getLocalizedText(tour, 'location').trim() || t(typeKey);
        return typeKey ? t(typeKey) : t('wellnessV2.tours.eyebrow');
    };

    if (!isLoading && !isError && tours.length === 0) return null;

    return (
        <section id={WELLNESS_SECTIONS.tours} className="wl-v2__section" aria-labelledby="wl-tours" aria-busy={isLoading}>
            <SectionHead id="wl-tours" title={t('wellnessV2.tours.title')} aside={t('wellnessV2.tours.aside')} />

            {isLoading && (
                <div className="wl-v2__skel" aria-hidden="true">
                    {[0, 1, 2].map((i) => <span key={i} />)}
                </div>
            )}

            {isError && !tours.length && (
                <EmptyState
                    icon={CloudOff}
                    title={t('partnerHospitalsV2.error.title')}
                    description={t('wellnessV2.tours.errorText')}
                    action={(
                        <button type="button" className="btn btn--secondary" onClick={() => refetch()} disabled={isFetching}>
                            {t('partnerHospitalsV2.error.retry')}
                        </button>
                    )}
                />
            )}

            {tours.length > 0 && (
                <TourMasonry
                    key={i18n.resolvedLanguage}
                    items={tours}
                    getKey={(tour) => tour.id}
                    renderItem={(tour, shape) => (
                        <TourCard
                            shape={shape}
                            to={tourPath(tour)}
                            image={tour.cardImage && TOUR_CARD_IMG + tour.cardImage}
                            eyebrow={eyebrow(tour)}
                            title={getLocalizedText(tour, 'name').trim()}
                            description={firstParagraph(getLocalizedText(tour, 'description'))}
                            ctaLabel={details}
                        />
                    )}
                />
            )}
        </section>
    );
}

export default Wellness;
