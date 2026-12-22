import './articleCard.scss';
import { Link } from '../../i18n/routing.jsx';
import { FileText } from 'lucide-react';
import ArrowDot from '../ds/ArrowDot.jsx';
import Media from '../ds/Media.jsx';

/**
 * Figma "Article Card" (blog 142:17913): #f6f8fb card, 32px radius, 12px
 * inset cover, meta (category · date), title, optional excerpt, "Ətraflı oxu".
 * layout: featured (16:9 cover, 36px title) · card (3:2) · compact (112px
 * square cover beside the text, no excerpt).
 * Empty fields (date, excerpt) are not rendered. The whole card is one link.
 */
function ArticleCard({ layout = 'card', to, image, meta, dateTime, title, excerpt, ctaLabel, titleAs: Title = 'h3' }) {
    return (
        <Link to={to} className={`p-article-card p-article-card--${layout}`}>
            <div className="p-article-card__cover">
                <Media src={image} alt="" icon={FileText} priority={layout === 'featured'} />
            </div>
            <div className="p-article-card__content">
                <div className="p-article-card__text">
                    {meta && (
                        <p className="p-article-card__meta">
                            {dateTime ? <time dateTime={dateTime}>{meta}</time> : meta}
                        </p>
                    )}
                    <Title className="p-article-card__title">{title}</Title>
                    {excerpt && layout !== 'compact' && <p className="p-article-card__excerpt">{excerpt}</p>}
                </div>
                <span className="p-article-card__cta" aria-hidden="true">
                    {ctaLabel}
                    <ArrowDot />
                </span>
            </div>
        </Link>
    );
}

/** Loading placeholder with the same frame as a card. */
export function ArticleCardSkeleton({ layout = 'card' }) {
    return (
        <div className={`p-article-card p-article-card--${layout} p-article-card--skeleton`} aria-hidden="true">
            <div className="p-article-card__cover"><span className="ds-media" /></div>
            <div className="p-article-card__content">
                <span className="p-article-card__bar" />
                <span className="p-article-card__bar p-article-card__bar--wide" />
            </div>
        </div>
    );
}

export default ArticleCard;
