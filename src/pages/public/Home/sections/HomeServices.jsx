import { useTranslation } from 'react-i18next';

import wellnessImg from '../../../../assets/v2/home/wellness.jpg';
import { findNavItem } from '../../../../config/navigation.js';
import { useInquiry } from '../../../../features/inquiry/inquiryContext.js';
import ArrowDot from '../../../../components/ds/ArrowDot.jsx';
import SectionHead from '../../../../components/ds/SectionHead.jsx';
import TreatmentCard from '../../../../components/patterns/TreatmentCard.jsx';

const serviceLink = (key) => findNavItem('services')?.children?.find((c) => c.key === key)?.to || '/services';

const CARDS = [
    { key: 'c1', link: 'treatmentAzerbaijan', country: 'azerbaijan' },
    { key: 'c2', link: 'treatmentGermany', country: 'germany' },
    { key: 'c3', link: 'treatmentTurkey', country: 'turkey' },
];

/** Figma "Xidmətlərimiz": three numbered treatment cards + the wellness photo card. */
function HomeServices() {
    const { t } = useTranslation();
    const { openInquiry } = useInquiry();
    return (
        <section id="services" className="v2-section h-services" aria-labelledby="home-services-title">
            <div className="wrap">
                <SectionHead
                    id="home-services-title"
                    title={t('homeV2.services.title')}
                    aside={t('homeV2.services.aside')}
                    action={(
                        <button type="button" className="btn btn--secondary h-action" onClick={() => openInquiry()}>
                            {t('nav.consultation')}
                            <ArrowDot direction="up-right" />
                        </button>
                    )}
                />

                <ul className="h-services__grid">
                    {CARDS.map((card, i) => (
                        <li key={card.key}>
                            <TreatmentCard
                                to={serviceLink(card.link)}
                                index={String(i + 1).padStart(2, '0')}
                                title={t(`homeV2.services.${card.key}`)}
                                description={t(`homeV2.services.${card.key}d`)}
                                pills={[t(`nav.${card.country}`), t('homeV2.services.pillProcess')]}
                            />
                        </li>
                    ))}
                    <li>
                        <TreatmentCard
                            to={serviceLink('wellness')}
                            image={wellnessImg}
                            title={t('homeV2.services.c4')}
                            description={t('homeV2.services.c4d')}
                            pills={[
                                t('homeV2.services.pillSanatorium'),
                                t('homeV2.services.pillNaftalan'),
                                t('homeV2.services.pillTours'),
                            ]}
                        />
                    </li>
                </ul>
            </div>
        </section>
    );
}

export default HomeServices;
