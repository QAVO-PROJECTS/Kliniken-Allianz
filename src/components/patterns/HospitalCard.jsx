import './patterns.scss';
import { Link } from '../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, Building2, MapPin } from 'lucide-react';
import Media from '../ds/Media.jsx';

/**
 * Figma "Hospital Card": photo, name, location, "Ətraflı bax ↗".
 * variant="catalog": the partner-hospitals grid, which turns into the compact
 * "Ratio=Row" card (thumbnail beside the text) below 1200px.
 * `imageAlt`: the API's alt text of the card photo (cardImageAlt*), when there is one.
 */
function HospitalCard({ to, name, city, country, image, imageAlt = '', ratio = '3 / 2', variant }) {
    const { t } = useTranslation();
    const location = [city, country].filter(Boolean).join(' · ');
    return (
        <article className={`p-hospital-card${variant ? ` p-hospital-card--${variant}` : ''}`}>
            <Link to={to} className="p-hospital-card__media" tabIndex={-1} aria-hidden="true">
                <Media src={image} alt={imageAlt} ratio={ratio} icon={Building2} />
            </Link>
            <div className="p-hospital-card__meta">
                <div className="p-hospital-card__text">
                    <h3 className="p-hospital-card__name">
                        <Link to={to}>{name}</Link>
                    </h3>
                    {location && (
                        <span className="p-hospital-card__loc">
                            <MapPin size={16} strokeWidth={1.75} aria-hidden="true" />
                            {location}
                        </span>
                    )}
                </div>
                <Link to={to} className="ds-link p-hospital-card__more" aria-label={`${t('homeV2.common.details')}: ${name}`}>
                    {t('homeV2.common.details')}
                    <ArrowUpRight className="flip-rtl" size={16} strokeWidth={1.75} aria-hidden="true" />
                </Link>
            </div>
        </article>
    );
}

export default HospitalCard;
