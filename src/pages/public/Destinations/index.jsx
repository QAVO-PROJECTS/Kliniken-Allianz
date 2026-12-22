import './destinations.scss';
import { useTranslation } from 'react-i18next';

import { COUNTRIES } from '../../../config/countries.js';
import PageHead from '../../../components/patterns/PageHead.jsx';
import DestinationEditorialCard from '../../../components/patterns/DestinationEditorialCard.jsx';
import ContactBand from '../../../components/patterns/ContactBand.jsx';

/**
 * V2 "İstiqamətlər" landing (Figma 62:4962): page head, three editorial
 * destination cards on a staggered row, then the contact band.
 */
function Destinations() {
    const { t } = useTranslation();
    const title = t('destinationsV2.title');

    return (
        <div className="dest-v2">
            <title>{`${title} | Kliniken Allianz`}</title>

            <section className="dest-v2__intro wrap" aria-labelledby="destinations-title">
                <PageHead
                    id="destinations-title"
                    crumbs={[{ label: t('nav.home'), to: '/' }, { label: title }]}
                    title={title}
                    kicker={t('destinationsV2.kicker')}
                    intro={t('destinationsV2.intro')}
                />

                <ul className="dest-v2__cards">
                    {COUNTRIES.map((country, i) => (
                        <li key={country.key} className="dest-v2__slot">
                            <DestinationEditorialCard
                                to={country.to}
                                index={String(i + 1).padStart(2, '0')}
                                name={t(`nav.${country.key}`)}
                                description={t(`destinationsV2.cards.${country.key}`)}
                                cta={t('destinationsV2.viewSpecialties')}
                                image={country.image}
                                priority={i === 0}
                            />
                        </li>
                    ))}
                </ul>
            </section>

            <ContactBand id="destinations-band" copy="destinationsV2.band" />
        </div>
    );
}

export default Destinations;
