import './patterns.scss';
import { Link } from '../../i18n/routing.jsx';
import Media from '../ds/Media.jsx';
import ArrowDot from '../ds/ArrowDot.jsx';

/**
 * Figma "Destination Editorial Card": tall 4:5 photo with an index pill,
 * country name, a one-line description and a text CTA with an arrow.
 * The whole card is one link; the CTA text is its visible action.
 */
function DestinationEditorialCard({ to, index, name, description, cta, image, priority = false }) {
    return (
        <Link to={to} className="p-dest-ed">
            <Media src={image} ratio="4 / 5" className="p-dest-ed__media" priority={priority}>
                <span className="p-dest-ed__index" aria-hidden="true">{index}</span>
            </Media>
            <span className="p-dest-ed__body">
                <span className="p-dest-ed__name">{name}</span>
                <span className="p-dest-ed__desc">{description}</span>
                <span className="p-dest-ed__cta">
                    {cta}
                    <ArrowDot />
                </span>
            </span>
        </Link>
    );
}

export default DestinationEditorialCard;
