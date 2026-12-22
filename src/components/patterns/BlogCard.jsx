import './patterns.scss';
import { Link } from '../../i18n/routing.jsx';
import { Newspaper } from 'lucide-react';
import Media from '../ds/Media.jsx';
import Pill from '../ds/Pill.jsx';

/** Figma "Blog Card": 3:2 cover, optional category pill, title, meta line. */
function BlogCard({ to, title, image, category, meta, dateTime }) {
    return (
        <article className="p-blog-card">
            <Link to={to} className="p-blog-card__media" tabIndex={-1} aria-hidden="true">
                <Media src={image} ratio="3 / 2" icon={Newspaper} />
            </Link>
            {category && <Pill>{category}</Pill>}
            <h3 className="p-blog-card__title">
                <Link to={to}>{title}</Link>
            </h3>
            {meta && <time className="p-blog-card__meta" dateTime={dateTime}>{meta}</time>}
        </article>
    );
}

export default BlogCard;
