import './patterns.scss';

const initials = (name = '') =>
    name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

/**
 * Figma "Review Card".
 * variant "compact" (home carousel): light quote clamped to 6 lines, initials
 * avatar, name and meta.
 * variant "text" (reviews page, Type=Text): large brand quote mark, the full
 * quote at 20 / 31, then a divider row with the name and a meta pill.
 */
function ReviewCard({ quote, name, meta, variant = 'compact' }) {
    if (variant === 'text') {
        return (
            <figure className="p-review-card p-review-card--text">
                <span className="p-review-card__mark" aria-hidden="true">“</span>
                <blockquote className="p-review-card__quote">
                    <p>{quote}</p>
                </blockquote>
                <figcaption className="p-review-card__foot">
                    <span className="p-review-card__name">{name}</span>
                    {meta && <span className="p-review-card__pill">{meta}</span>}
                </figcaption>
            </figure>
        );
    }

    return (
        <figure className="p-review-card">
            <blockquote className="p-review-card__quote">
                <p>{`“${quote}”`}</p>
            </blockquote>
            <figcaption className="p-review-card__author">
                <span className="p-review-card__avatar" aria-hidden="true">{initials(name)}</span>
                <span className="p-review-card__who">
                    <span className="p-review-card__name">{name}</span>
                    {meta && <span className="p-review-card__meta">{meta}</span>}
                </span>
            </figcaption>
        </figure>
    );
}

export default ReviewCard;
