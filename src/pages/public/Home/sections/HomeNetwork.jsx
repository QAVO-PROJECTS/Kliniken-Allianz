import { useTranslation } from 'react-i18next';

import { useGetAllMetricsQuery } from '../../../../api/userApi.js';
import { useCountries } from '../../../../features/site/countryOrder.js';
import { getLocalizedText } from '../../../../i18n/getLocalizedText.js';
import DestinationCard from '../../../../components/patterns/DestinationCard.jsx';
import RichText from '../../../../components/ds/RichText.jsx';

// The home page's metrics until the API answers (values pending).
const PENDING = ['countries', 'hospitals', 'sanatoriums'];

/**
 * Figma "Tərəfdaş şəbəkəmiz · rəqəmlər": statement heading, metrics, and the
 * three destination cards. Metrics only show confirmed numbers: the published
 * metrics placed on the home page (GET /Metric/get-all-metrics?placement=Home);
 * the "patient support" metric of the design is not in the API.
 */
function HomeNetwork() {
    const { t, i18n } = useTranslation();
    const countries = useCountries();
    const { data } = useGetAllMetricsQuery({ placement: 'Home' });
    const list = Array.isArray(data?.data) ? data.data : null;

    const metrics = list
        ? [...list].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
            .map((m) => ({ key: m.key, label: getLocalizedText(m, 'label', i18n.language), value: m.value }))
        : PENDING.map((key) => ({ key, label: t(`homeV2.network.${key}`), value: undefined }));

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

                {metrics.length > 0 && <dl className="h-metrics" style={{ '--metric-count': metrics.length }}>
                    {metrics.map((m) => (
                        <div key={m.key} className="h-metric">
                            <dt className="h-metric__label">{m.label}</dt>
                            <dd className="h-metric__value">
                                {m.value ?? <span className="h-metric__pending" aria-label="…">—</span>}
                            </dd>
                        </div>
                    ))}
                </dl>}

                <ul className="h-network__dest">
                    {countries.map((c) => (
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
