import './blogList.scss';
import { useMemo } from 'react';
import { Link } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { CloudOff, Files } from 'lucide-react';

import { useGetAllNewspaperQuery } from '../../../api/userApi.js';
import { BLOG_CATEGORIES, BLOG_PATH, articlePath, categoryOf, categoryPath } from '../../../config/blog.js';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { isoDate } from '../../../components/cards/formatDate.js';
import { blogImageUrl, formatBlogDate, sortBlogs } from '../Blogs/blogUtils.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import ArticleCard, { ArticleCardSkeleton } from '../../../components/patterns/ArticleCard.jsx';
import ContactBand from '../../../components/patterns/ContactBand.jsx';
import EmptyState from '../../../components/patterns/EmptyState.jsx';

const COMPACT = 3;

/**
 * V2 blog list (Figma 142:17913 /blog · 145:18673 /blog/news · 146:19180 and
 * 146:19510 /blog/patient-guide; tablet / mobile 142:41383, 145:42211,
 * 145:42498). One template: `category` is undefined on /blog (all posts, the
 * News tab current) or a BLOG_CATEGORIES slug.
 * Grid: featured post + 3 compact "latest" cards, then the rest 4 / 2 / 1.
 * The API has no excerpt field, so cards show category · date and the title
 * only (design note: empty fields are hidden).
 */
function BlogList({ category }) {
    const { t, i18n } = useTranslation();
    const { data, isLoading, isError, isFetching, refetch } = useGetAllNewspaperQuery();
    const current = BLOG_CATEGORIES.find((c) => c.slug === category);

    const posts = useMemo(
        () => sortBlogs(data?.data || []).filter((p) => !current || categoryOf(p).key === current.key),
        [data, current],
    );

    const title = current ? t(`blogV2.categories.${current.key}`) : t('nav.blog');
    const kicker = current ? t('nav.blog') : t('blogV2.kicker');
    const intro = t(`blogV2.intro.${current?.key || 'all'}`);

    const card = (post, layout) => {
        const cat = t(`blogV2.categories.${categoryOf(post).key}`);
        const date = formatBlogDate(post.createDate, i18n.language);
        return (
            <ArticleCard
                layout={layout}
                to={articlePath(post)}
                image={blogImageUrl(post)}
                meta={[cat, date].filter(Boolean).join(' · ')}
                dateTime={isoDate(post.createDate)}
                title={getLocalizedText(post, 'title').trim()}
                ctaLabel={t('blogV2.readMore')}
                titleAs={layout === 'featured' ? 'h2' : 'h3'}
            />
        );
    };

    const [featured, ...rest] = posts;
    const compact = rest.slice(0, COMPACT);
    const grid = rest.slice(COMPACT);

    return (
        <div className="bl-v2">
            <title>{`${title} | Kliniken Allianz`}</title>
            <meta name="description" content={intro} />

            <div className="bl-v2__page wrap">
                <Breadcrumbs
                    items={current
                        ? [{ label: t('nav.home'), to: '/' }, { label: t('nav.blog'), to: BLOG_PATH }, { label: title }]
                        : [{ label: t('nav.home'), to: '/' }, { label: title }]}
                />

                <header className="bl-v2__head">
                    <h1 className="bl-v2__title">{title}</h1>
                    <div className="bl-v2__intro">
                        <p className="bl-v2__kicker">{kicker}</p>
                        <p className="bl-v2__intro-text">{intro}</p>
                    </div>
                </header>

                <div className="bl-v2__list" aria-busy={isLoading}>
                    <div className="bl-v2__bar">
                        <nav className="ds-tabs" aria-label={t('blogV2.categoriesLabel')}>
                            {BLOG_CATEGORIES.map((c, i) => (
                                <Link
                                    key={c.key}
                                    to={categoryPath(c.slug)}
                                    className="ds-tabs__tab"
                                    // On /blog the News tab is the current view.
                                    aria-current={(current ? current.key === c.key : i === 0) ? 'page' : undefined}
                                >
                                    {t(`blogV2.categories.${c.key}`)}
                                </Link>
                            ))}
                        </nav>
                        {!isLoading && !isError && (
                            <p className="bl-v2__count" aria-live="polite">{t('blogV2.count', { count: posts.length })}</p>
                        )}
                    </div>

                    {isLoading && (
                        <div className="bl-v2__lead">
                            <ArticleCardSkeleton layout="featured" />
                            <div className="bl-v2__compact">
                                {[0, 1, 2].map((i) => <ArticleCardSkeleton key={i} layout="compact" />)}
                            </div>
                        </div>
                    )}

                    {!isLoading && isError && !posts.length && (
                        <EmptyState
                            icon={CloudOff}
                            title={t('partnerHospitalsV2.error.title')}
                            description={t('blogV2.errorText')}
                            action={(
                                <button type="button" className="btn btn--secondary" onClick={() => refetch()} disabled={isFetching}>
                                    {t('partnerHospitalsV2.error.retry')}
                                </button>
                            )}
                        />
                    )}

                    {!isLoading && !isError && !posts.length && (
                        <EmptyState
                            icon={Files}
                            title={t('blogV2.empty.title')}
                            description={t(`blogV2.empty.${current?.key || 'news'}`)}
                            action={current?.key === 'patientGuide' ? (
                                <Link to={categoryPath('news')} className="btn btn--secondary">{t('blogV2.empty.toNews')}</Link>
                            ) : (
                                <Link to={BLOG_PATH} className="btn btn--secondary">{t('blogV2.empty.toBlog')}</Link>
                            )}
                        />
                    )}

                    {featured && (
                        <div className="bl-v2__lead">
                            {card(featured, 'featured')}
                            {compact.length > 0 && (
                                <ul className="bl-v2__compact" aria-label={t('blogV2.latest')}>
                                    {compact.map((p) => <li key={p.id}>{card(p, 'compact')}</li>)}
                                </ul>
                            )}
                        </div>
                    )}

                    {grid.length > 0 && (
                        <ul className="bl-v2__grid">
                            {grid.map((p) => <li key={p.id}>{card(p, 'card')}</li>)}
                        </ul>
                    )}
                </div>
            </div>

            <ContactBand id="bl-band" />
        </div>
    );
}

export default BlogList;
