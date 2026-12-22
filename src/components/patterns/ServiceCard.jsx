import './serviceCard.scss';
import { Link } from '../../i18n/routing.jsx';
import ArrowDot from '../ds/ArrowDot.jsx';
import Media from '../ds/Media.jsx';

/**
 * Figma "Service Card" (Xidmətlərimiz 120:12102): #f6f8fb card, 32px radius,
 * 16px inset photo, index pill + eyebrow, title, description, "Ətraflı bax".
 * variant:
 *   hero     — photo 16:9 beside the text (stacked 3:2 below 1200)
 *   stacked  — photo 3:2 above the text
 *   portrait — photo 4:5 above the text
 *   brand    — navy card, text beside a square photo (stacked 16:9 below 1200)
 *   row      — white outlined card, 4:3 photo beside the text (stacked below 768)
 * The whole card is one link (the title carries the accessible name); with
 * `onClick` instead of `to` it is a button (title rendered as a span).
 */
function ServiceCard({ variant = 'stacked', index, eyebrow, title, description, image, to, onClick, ctaLabel, titleAs = 'h2' }) {
    // A <button> may only hold phrasing content, so its title is a span.
    const Title = to ? titleAs : 'span';
    const body = (
        <>
            <div className="p-service-card__media">
                <Media src={image} alt="" />
            </div>
            <div className="p-service-card__content">
                <div className="p-service-card__text">
                    <p className="p-service-card__meta">
                        {index && <span className="p-service-card__index">{index}</span>}
                        {eyebrow && <span className="p-service-card__eyebrow">{eyebrow}</span>}
                    </p>
                    <Title className="p-service-card__title">{title}</Title>
                    {description && <p className="p-service-card__desc">{description}</p>}
                </div>
                <span className="p-service-card__cta" aria-hidden="true">
                    {ctaLabel}
                    <ArrowDot tone={variant === 'brand' ? 'glass' : 'soft'} />
                </span>
            </div>
        </>
    );

    const className = `p-service-card p-service-card--${variant}`;
    return to ? (
        <Link to={to} className={className}>{body}</Link>
    ) : (
        <button type="button" className={className} onClick={onClick}>{body}</button>
    );
}

export default ServiceCard;
