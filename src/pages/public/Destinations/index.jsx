import './destinations.scss';
import { useTranslation } from 'react-i18next';

import { useCountries } from '../../../features/site/countryOrder.js';
import PageHead from '../../../components/patterns/PageHead.jsx';
import DestinationEditorialCard from '../../../components/patterns/DestinationEditorialCard.jsx';
import ContactBand from '../../../components/patterns/ContactBand.jsx';
import SeoTags from '../../../features/site/SeoTags.jsx';

/**
 * V2 "İstiqamətlər" landing (Figma 62:4962): page head, three editorial
 * destination cards on a staggered row, then the contact band.
 */
function Destinations() {
    const { t } = useTranslation();
    const countries = useCountries();
    const title = t('destinationsV2.title');

    return (
        <div className="dest-v2">
            <SeoTags title={`${title} | Kliniken Allianz`} />

            <section className="dest-v2__intro wrap" aria-labelledby="destinations-title">
                <PageHead
                    id="destinations-title"
                    crumbs={[{ label: t('nav.home'), to: '/' }, { label: title }]}
                    title={title}
                    kicker={t('destinationsV2.kicker')}
                    intro={t('destinationsV2.intro')}
                />

                <ul className="dest-v2__cards">
                    {countries.map((country, i) => (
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
