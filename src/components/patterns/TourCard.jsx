import './tourCard.scss';
import { Link } from '../../i18n/routing.jsx';
import ArrowDot from '../ds/ArrowDot.jsx';
import Media from '../ds/Media.jsx';

/**
 * Figma "Tour Card" (wellness 132:15207): #f6f8fb card, 32px radius, 12px
 * inset photo, eyebrow, title, a two-line description and "Ətraflı bax".
 * shape: tall (4:5, 32px photo radius) · square (1:1) · wide (3:2).
 * The whole card is one link (the title carries its accessible name); with
 * `onClick` instead of `to` it is a button and the title a span (hotel
 * cards open the inquiry until hotel pages are approved).
 */
function TourCard({ shape = 'square', eyebrow, title, description, image, to, onClick, ctaLabel, titleAs = 'h3' }) {
    const Title = to ? titleAs : 'span';
    const body = (
        <>
            <div className="p-tour-card__media">
                <Media src={image} alt="" />
            </div>
            <div className="p-tour-card__content">
                <div className="p-tour-card__text">
                    {eyebrow && <p className="p-tour-card__eyebrow">{eyebrow}</p>}
                    <Title className="p-tour-card__title">{title}</Title>
                    {description && <p className="p-tour-card__desc">{description}</p>}
                </div>
                <span className="p-tour-card__cta" aria-hidden="true">
                    {ctaLabel}
                    <ArrowDot />
                </span>
            </div>
        </>
    );

    const className = `p-tour-card p-tour-card--${shape}`;
    return to ? (
        <Link to={to} className={className}>{body}</Link>
    ) : (
        <button type="button" className={className} onClick={onClick}>{body}</button>
    );
}

export default TourCard;
