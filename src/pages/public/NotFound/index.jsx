import './index.scss';
import { Link } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { FaWhatsapp } from 'react-icons/fa';

import { useCountries } from '../../../features/site/countryOrder.js';
import { useWhatsAppHref } from '../../../features/whatsapp/whatsappLink.js';
import '../../../components/ds/ds.scss';

/**
 * V2 404 (Figma 174:22919 · tablet 174:52078 · mobile 174:52243): large brand
 * "404" (decorative), H1, one sentence, then Home / Destinations / WhatsApp
 * and the three country pills. Rendered for unmatched routes and by pages
 * whose slug is unknown. Not indexed (noindex); the HTTP 404 status needs the
 * server (no SSR yet).
 */
function NotFound() {
    const { t } = useTranslation();
    const countries = useCountries();
    const whatsapp = useWhatsAppHref();

    return (
        <section className="nf-v2 wrap" aria-labelledby="nf-title">
            <title>{`${t('notFoundV2.title')} | Kliniken Allianz`}</title>
            <meta name="robots" content="noindex" />

            <p className="nf-v2__code" aria-hidden="true">404</p>
            <h1 id="nf-title" className="nf-v2__title">{t('notFoundV2.title')}</h1>
            <p className="nf-v2__text">{t('notFoundV2.text')}</p>

            <div className="nf-v2__actions">
                <Link to="/" className="btn btn--primary">{t('notFoundV2.home')}</Link>
                <Link to="/destinations" className="btn btn--secondary">{t('notFoundV2.destinations')}</Link>
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn--whatsapp">
                    <FaWhatsapp size={20} aria-hidden="true" />
                    {t('notFoundV2.whatsapp')}
                </a>
            </div>

            <nav className="nf-v2__countries" aria-labelledby="nf-countries">
                <p id="nf-countries" className="nf-v2__label">{t('notFoundV2.countries')}</p>
                <ul className="nf-v2__pills">
                    {countries.map((c) => (
                        <li key={c.key}>
                            <Link to={c.to} className="ds-pill ds-pill--soft nf-v2__pill">{t(`nav.${c.key}`)}</Link>
                        </li>
                    ))}
                </ul>
            </nav>
        </section>
    );
}

export default NotFound;
