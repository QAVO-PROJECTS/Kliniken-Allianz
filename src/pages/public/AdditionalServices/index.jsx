import './additionalServices.scss';
import '../../../components/patterns/patterns.scss';
import { useTranslation } from 'react-i18next';
import { CloudOff, FileText, HeartHandshake, Hotel, Languages, PlaneLanding, Stamp } from 'lucide-react';

import { useGetAllOtelsQuery } from '../../../api/userApi.js';
import { OTEL_CARD_IMAGES } from '../../../config/mediaUrls.js';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import SectionHead from '../../../components/ds/SectionHead.jsx';
import TourCard from '../../../components/patterns/TourCard.jsx';
import EmptyState from '../../../components/patterns/EmptyState.jsx';

// Figma: exactly six service groups, in this order (Solar icons → lucide).
const SERVICES = [
    { key: 'visa', icon: Stamp },
    { key: 'transfer', icon: PlaneLanding },
    { key: 'hotel', icon: Hotel },
    { key: 'interpreter', icon: Languages },
    { key: 'escort', icon: HeartHandshake },
    { key: 'translation', icon: FileText },
];

/**
 * V2 "Əlavə xidmətlər" (Figma 136:16075 · tablet 136:35387 · mobile 136:36020):
 * six Additional Service Cards (icon, index, title, short text, "Müraciət et")
 * in a 3 / 2 / 1 grid, then the partner hotels (Tour Card · Wide; 4 columns
 * on desktop, a horizontal scroller below 1200).
 * Every "Müraciət et" opens the inquiry with its own service
 * ("Əlavə xidmətlər · Viza dəstəyi", "… · Otel · <hotel>"). Hotel and
 * transfer pages do not exist: per the design note, cards never link to a
 * hotel or car detail until those are approved.
 */
function AdditionalServices() {
    const { t } = useTranslation();
    const { openInquiry } = useInquiry();
    const title = t('servicesV2.cards.additional.title');
    const inquire = (...parts) => openInquiry({ service: [title, ...parts].join(' · ') });

    return (
        <div className="ad-v2 wrap">
            <title>{`${title} | Kliniken Allianz`}</title>
            <meta name="description" content={t('additionalV2.lead')} />

            <Breadcrumbs
                items={[
                    { label: t('nav.home'), to: '/' },
                    { label: t('nav.services'), to: '/services' },
                    { label: title },
                ]}
            />

            <header className="ad-v2__head">
                <h1 className="ad-v2__title">{title}</h1>
                <p className="ad-v2__lead">{t('additionalV2.lead')}</p>
            </header>

            <ul className="ad-v2__services" aria-label={title}>
                {SERVICES.map(({ key, icon: Icon }, i) => {
                    const name = t(`additionalV2.services.${key}.title`);
                    return (
                        <li key={key} className="ad-v2__card">
                            <div className="ad-v2__card-top">
                                <span className="ad-v2__icon" aria-hidden="true"><Icon size={24} strokeWidth={1.5} /></span>
                                <span className="ad-v2__index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                            </div>
                            <div className="ad-v2__card-text">
                                <h2 className="ad-v2__card-title">{name}</h2>
                                <p className="ad-v2__card-desc">{t(`additionalV2.services.${key}.description`)}</p>
                            </div>
                            <button
                                type="button"
                                className="p-soft-action ad-v2__card-cta"
                                aria-label={`${t('clinicDetailV2.apply')}: ${name}`}
                                onClick={() => inquire(name)}
                            >
                                {t('clinicDetailV2.apply')}
                            </button>
                        </li>
                    );
                })}
            </ul>

            <Hotels onPick={(hotel) => inquire(t('additionalV2.services.hotel.title'), hotel)} />
        </div>
    );
}

/** "Otellər": partner hotels from the API; hidden when there are none. */
function Hotels({ onPick }) {
    const { t } = useTranslation();
    const { data, isLoading, isError, isFetching, refetch } = useGetAllOtelsQuery();
    const hotels = data?.data || [];

    if (!isLoading && !isError && hotels.length === 0) return null;

    return (
        <section id="hotels" className="ad-v2__hotels" aria-labelledby="ad-hotels" aria-busy={isLoading}>
            <SectionHead id="ad-hotels" title={t('additionalV2.hotels.title')} aside={t('additionalV2.hotels.aside')} />

            {isLoading && (
                <div className="ad-v2__skel" aria-hidden="true">
                    {[0, 1, 2, 3].map((i) => <span key={i} />)}
                </div>
            )}

            {isError && !hotels.length && (
                <EmptyState
                    icon={CloudOff}
                    title={t('partnerHospitalsV2.error.title')}
                    description={t('additionalV2.hotels.errorText')}
                    action={(
                        <button type="button" className="btn btn--secondary" onClick={() => refetch()} disabled={isFetching}>
                            {t('partnerHospitalsV2.error.retry')}
                        </button>
                    )}
                />
            )}

            {hotels.length > 0 && (
                <ul className="ad-v2__hotel-list">
                    {hotels.map((hotel) => {
                        const name = getLocalizedText(hotel, 'name').trim();
                        return (
                            <li key={hotel.id}>
                                <TourCard
                                    shape="wide"
                                    image={hotel.cardImage && OTEL_CARD_IMAGES + hotel.cardImage}
                                    eyebrow={t('additionalV2.hotels.eyebrow')}
                                    title={name}
                                    ctaLabel={t('clinicDetailV2.apply')}
                                    onClick={() => onPick(name)}
                                />
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}

export default AdditionalServices;
