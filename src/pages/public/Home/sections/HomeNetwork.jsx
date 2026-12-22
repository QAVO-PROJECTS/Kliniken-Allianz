import { useTranslation } from 'react-i18next';

import { useGetAllClinicQuery, useGetAllSanatoriumQuery } from '../../../../api/userApi.js';
import { COUNTRIES } from '../../../../config/countries.js';
import DestinationCard from '../../../../components/patterns/DestinationCard.jsx';
import RichText from '../../../../components/ds/RichText.jsx';

/**
 * Figma "Tərəfdaş şəbəkəmiz · rəqəmlər": statement heading, metrics, and the
 * three destination cards. Metrics only show confirmed numbers: the country
 * count is fixed, hospital / sanatorium counts come from the API, and the
 * "patient support" metric stays hidden until the client confirms a value.
 */
function HomeNetwork() {
    const { t } = useTranslation();
    const { data: clinics } = useGetAllClinicQuery();
    const { data: sanatoriums } = useGetAllSanatoriumQuery();

    const metrics = [
        { key: 'countries', value: COUNTRIES.length },
        { key: 'hospitals', value: clinics?.data?.length },
        { key: 'sanatoriums', value: sanatoriums?.data?.length },
    ];

    return (
        <section id="destinations" className="v2-section h-network" aria-labelledby="home-network-title">
            <div className="wrap">
                <div className="h-network__top">
                    <p className="h-network__eyebrow">{t('homeV2.network.eyebrow')}</p>
                    <p className="h-network__aside">{t('homeV2.network.aside')}</p>
                </div>

                <h2 id="home-network-title" className="h-network__statement">
                    <span className="h-network__line"><RichText i18nKey="homeV2.network.line1" /></span>
                    <span className="h-network__line h-network__line--indent"><RichText i18nKey="homeV2.network.line2" /></span>
                </h2>

                <dl className="h-metrics" style={{ '--metric-count': metrics.length }}>
                    {metrics.map((m) => (
                        <div key={m.key} className="h-metric">
                            <dt className="h-metric__label">{t(`homeV2.network.${m.key}`)}</dt>
                            <dd className="h-metric__value">
                                {m.value ?? <span className="h-metric__pending" aria-label="…">—</span>}
                            </dd>
                        </div>
                    ))}
                </dl>

                <ul className="h-network__dest">
                    {COUNTRIES.map((c) => (
                        <li key={c.key}>
                            <DestinationCard to={c.to} name={t(`nav.${c.key}`)} image={c.image} />
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

export default HomeNetwork;
