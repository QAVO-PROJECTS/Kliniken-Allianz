import './servicesOverview.scss';
import { useTranslation } from 'react-i18next';

import azerbaijanImg from '../../../assets/v2/services/treatment-azerbaijan.jpg';
import germanyImg from '../../../assets/v2/services/treatment-germany.jpg';
import turkeyImg from '../../../assets/v2/home/wellness.jpg';
import wellnessImg from '../../../assets/v2/services/wellness-wide.jpg';
import additionalImg from '../../../assets/v2/services/additional.jpg';
import { findNavItem } from '../../../config/navigation.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import ServiceCard from '../../../components/patterns/ServiceCard.jsx';
import ContactBand from '../../../components/patterns/ContactBand.jsx';
import SeoTags from '../../../features/site/SeoTags.jsx';

const linkOf = (key) => findNavItem('services')?.children?.find((c) => c.key === key)?.to;

/**
 * V2 "Xidmətlərimiz" (Figma 120:12102 · tablet 120:25057 · mobile 120:25278):
 * H1 + lead, five editorial Service Cards in an asymmetric rhythm (hero; wide
 * + offset portrait; brand with a start gap; row with an end gap), then the
 * Contact Band. Card targets come from config/navigation.js, so each one moves
 * to its V2 page in one edit as those pages land.
 */
function ServicesOverview() {
    const { t } = useTranslation();
    const title = t('nav.services');

    const card = (key, n) => ({
        index: String(n).padStart(2, '0'),
        eyebrow: t(`servicesV2.cards.${key}.eyebrow`),
        title: t(`servicesV2.cards.${key}.title`),
        description: t(`servicesV2.cards.${key}.description`),
        ctaLabel: t('homeV2.common.details'),
    });

    return (
        <div className="sv-v2">
            <SeoTags title={`${title} | Kliniken Allianz`} />

            <section className="sv-v2__page wrap" aria-labelledby="sv-title">
                <Breadcrumbs items={[{ label: t('nav.home'), to: '/' }, { label: title }]} />

                <div className="sv-v2__head">
                    <h1 id="sv-title" className="sv-v2__title">{title}</h1>
                    <p className="sv-v2__lead">{t('servicesV2.lead')}</p>
                </div>

                <ul className="sv-v2__cards">
                    <li className="sv-v2__hero">
                        <ServiceCard variant="hero" image={azerbaijanImg} to={linkOf('treatmentAzerbaijan')} {...card('azerbaijan', 1)} />
                    </li>
                    <li className="sv-v2__pair">
                        <ServiceCard variant="stacked" image={germanyImg} to={linkOf('treatmentGermany')} {...card('germany', 2)} />
                        <div className="sv-v2__offset">
                            <ServiceCard variant="portrait" image={turkeyImg} to={linkOf('treatmentTurkey')} {...card('turkey', 3)} />
                        </div>
                    </li>
                    <li className="sv-v2__inset-start">
                        <ServiceCard variant="brand" image={wellnessImg} to={linkOf('wellness')} {...card('wellness', 4)} />
                    </li>
                    <li className="sv-v2__inset-end">
                        <ServiceCard variant="row" image={additionalImg} to={linkOf('additionalServices')} {...card('additional', 5)} />
                    </li>
                </ul>
            </section>

            <ContactBand id="sv-band" />
        </div>
    );
}

export default ServicesOverview;
