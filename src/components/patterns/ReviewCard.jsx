import './patterns.scss';
import { Play } from 'lucide-react';

const initials = (name = '') =>
    name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

const Pills = ({ items }) => items.map((p) => <span key={p} className="p-review-card__pill">{p}</span>);

/**
 * Figma "Review Card".
 * variant "compact" (home carousel): light quote clamped to 6 lines, initials
 * avatar, name and meta.
 * variant "text" (reviews page, Type=Text): large brand quote mark, the full
 * quote at 20 / 31, then a divider row with the patient's name and the treatment
 * country and direction pills (`pills`). A review without them (older ones) shows
 * `meta` (the patient's own country) in their place.
 * variant "video" (reviews page, Type=Video): a 4:5 poster with a play disc and
 * the "Video rəy" tag (`tag`), then the title and the pills. `poster` is an image;
 * without one `video` (a file URL) shows its first frame. `onPlay` opens the player.
 */
function ReviewCard({ quote, name, meta, pills = [], variant = 'compact', title, poster, video, tag, playLabel, onPlay }) {
    if (variant === 'video') {
        return (
            <figure className="p-review-card p-review-card--video">
                <button type="button" className="p-review-card__media" onClick={onPlay} aria-label={playLabel}>
                    {poster
                        ? <img src={poster} alt="" loading="lazy" decoding="async" />
                        : video && <video src={`${video}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true" />}
                    <span className="p-review-card__play" aria-hidden="true">
                        <Play size={16} strokeWidth={1.75} fill="currentColor" />
                    </span>
                    <span className="p-review-card__tag" aria-hidden="true">{tag}</span>
                </button>
                {(title || pills.length > 0) && (
                    <figcaption className="p-review-card__content">
                        {title && <span className="p-review-card__caption">{title}</span>}
                        {pills.length > 0 && <span className="p-review-card__pills"><Pills items={pills} /></span>}
                    </figcaption>
                )}
            </figure>
        );
    }

    if (variant === 'text') {
        return (
            <figure className="p-review-card p-review-card--text">
                <span className="p-review-card__mark" aria-hidden="true">“</span>
                <blockquote className="p-review-card__quote">
                    <p>{quote}</p>
                </blockquote>
                {(name || pills.length > 0 || meta) && (
                    <figcaption className={`p-review-card__foot${name ? '' : ' p-review-card__foot--pills'}`}>
                        {/* The name stays next to the pills (the Figma card has no slot for it). */}
                        {name && <span className="p-review-card__name">{name}</span>}
                        {pills.length > 0
                            ? <span className="p-review-card__pills"><Pills items={pills} /></span>
                            : meta && <span className="p-review-card__pill">{meta}</span>}
                    </figcaption>
                )}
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
