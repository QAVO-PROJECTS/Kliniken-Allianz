import './wellness.scss';
import { Link } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { CloudOff } from 'lucide-react';

import naftalanSanatoriumsImg from '../../../assets/v2/wellness/naftalan-sanatoriums.jpg';
import otherSanatoriumsImg from '../../../assets/v2/wellness/other-sanatoriums.jpg';
import naftalanTourImg from '../../../assets/v2/wellness/naftalan-tour.jpg';
import { useGetAllToursQuery } from '../../../api/userApi.js';
import { TOUR_CARD_IMG } from '../../../config/mediaUrls.js';
import { TOUR_DESTINATION, WELLNESS_SECTIONS, tourPath } from '../../../config/tours.js';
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

const SANATORIUMS = '/sanatoriums';

/** First paragraph of an API description, for the two-line card text. */
const firstParagraph = (text) => text.split(/\r?\n\s*\r?\n/)[0].trim();

/**
 * V2 "Sağlamlıq turizmi və istirahət" (Figma 132:15207 · tablet 132:31688 ·
 * mobile 132:31930). Three sections:
 *  - Sanatoriums: two Service Cards into the existing /sanatoriums list
 *    (the sanatorium pages are not repeated here);
 *  - Naftalan tour: a brand card that opens the inquiry (1–3 days, treatment
 *    course not included — from the brief; its services are not approved);
 *  - Regional tours: Tour Cards from the API in a masonry, each opening the
 *    tour template. Prices are never shown.
 * Ends with the Contact Band.
 */
function Wellness() {
    const { t } = useTranslation();
    const { openInquiry } = useInquiry();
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

    return (
        <div className="wl-v2">
            <title>{`${title} | Kliniken Allianz`}</title>
            <meta name="description" content={t('wellnessV2.lead')} />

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
                            <ServiceCard
                                variant="stacked"
                                image={naftalanSanatoriumsImg}
                                to={`${SANATORIUMS}?q=Naftalan`}
                                {...sanatoriumCard('naftalan', 1)}
                            />
                        </div>
                        <div className="wl-v2__pair-offset">
                            <ServiceCard variant="portrait" image={otherSanatoriumsImg} to={SANATORIUMS} {...sanatoriumCard('other', 2)} />
                        </div>
                    </div>
                </section>

                <section id={WELLNESS_SECTIONS.naftalanTour} className="wl-v2__section" aria-labelledby="wl-naftalan">
                    <SectionHead id="wl-naftalan" title={t('wellnessV2.naftalanTour.title')} aside={t('wellnessV2.naftalanTour.aside')} />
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
                </section>

                <RegionalTours details={details} />
            </div>

            <ContactBand id="wl-band" />
        </div>
    );
}

/** "Rayonlara turlar": API tours; skeleton while loading, retry on error, hidden when empty. */
function RegionalTours({ details }) {
    const { t, i18n } = useTranslation();
    const { data, isLoading, isError, isFetching, refetch } = useGetAllToursQuery();
    const tours = data?.data || [];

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
                            eyebrow={t('wellnessV2.tours.eyebrow')}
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
