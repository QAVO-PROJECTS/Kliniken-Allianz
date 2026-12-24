import './patterns.scss';
import { Link } from '../../i18n/routing.jsx';
import Pill from '../ds/Pill.jsx';

/**
 * Figma "Treatment Card" (light, numbered) and "Wellness Card" (photo with a
 * navy gradient). The whole card is one link.
 */
function TreatmentCard({ to, index, title, description, pills = [], image }) {
    const wellness = Boolean(image);
    return (
        <Link
            to={to}
            className={`p-treat-card${wellness ? ' p-treat-card--wellness' : ''}`}
            style={wellness ? { '--card-image': `url(${image})` } : undefined}
        >
            <span className="p-treat-card__top">
                {index && <span className="p-treat-card__index">{index}</span>}
                <span className="p-treat-card__title">{title}</span>
            </span>
            <span className="p-treat-card__body">
                <span className="p-treat-card__desc">{description}</span>
                <span className="p-treat-card__pills">
                    {pills.map((pill) => (
                        <Pill key={pill} tone={wellness ? 'white' : 'soft'}>{pill}</Pill>
                    ))}
                </span>
            </span>
        </Link>
    );
}

export default TreatmentCard;
