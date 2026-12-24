import './patterns.scss';
import { Link } from '../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import Media from '../ds/Media.jsx';
import ArrowDot from '../ds/ArrowDot.jsx';

/** Figma "Destination Card": 3:2 photo, country name, "İstiqamətə keçin" + arrow. */
function DestinationCard({ to, name, image }) {
    const { t } = useTranslation();
    return (
        <Link to={to} className="p-dest-card">
            <Media src={image} ratio="3 / 2" />
            <span className="p-dest-card__row">
                <span className="p-dest-card__text">
                    <span className="p-dest-card__name">{name}</span>
                    <span className="p-dest-card__sub">{t('homeV2.network.goTo')}</span>
                </span>
                <ArrowDot />
            </span>
        </Link>
    );
}

export default DestinationCard;
