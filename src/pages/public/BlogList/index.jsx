import './blogList.scss';
import { useMemo } from 'react';
import { Link } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { CloudOff, Files } from 'lucide-react';

import { useGetAllNewspaperCategoriesQuery, useGetAllNewspaperQuery } from '../../../api/userApi.js';
import { BLOG_CATEGORIES, BLOG_PATH, articlePath, categoryPath } from '../../../config/blog.js';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { isoDate } from '../../../components/cards/formatDate.js';
import { blogCategoryLabel, blogCoverUrl, blogTabs, formatBlogDate } from '../Blogs/blogUtils.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import ArticleCard, { ArticleCardSkeleton } from '../../../components/patterns/ArticleCard.jsx';
import ContactBand from '../../../components/patterns/ContactBand.jsx';
import EmptyState from '../../../components/patterns/EmptyState.jsx';
import SeoTags from '../../../features/site/SeoTags.jsx';

const COMPACT = 3;

/**
 * V2 blog list (Figma 142:17913 /blog · 145:18673 /blog/news · 146:19180 and
 * 146:19510 /blog/patient-guide; tablet / mobile 142:41383, 145:42211,
 * 145:42498). One template: `category` is undefined on /blog (all posts, the
 * News tab current) or a BLOG_CATEGORIES slug.
 * Grid: featured post + 3 compact "latest" cards, then the rest 4 / 2 / 1.
 * Posts come in the API order (pinned ones first; ?categoryId= on a category
 * page). Cards: cover, category · date, title, the summary as excerpt (not on
 * compact cards). Tab names, order and visibility come from the category API.
 */
function BlogList({ category }) {
    const { t, i18n } = useTranslation();
    const current = BLOG_CATEGORIES.find((c) => c.slug === category);
    const { data, isLoading, isError, isFetching, refetch } = useGetAllNewspaperQuery(current ? { categoryId: current.slug } : undefined);
    const { data: categories } = useGetAllNewspaperCategoriesQuery();

    const posts = useMemo(() => (Array.isArray(data?.data) ? data.data : []), [data]);
    const tabs = useMemo(() => blogTabs(categories?.data, t), [categories, t]);

    const title = current ? tabs.find((c) => c.key === current.key)?.label || t(`blogV2.categories.${current.key}`) : t('nav.blog');
    const kicker = current ? t('nav.blog') : t('blogV2.kicker');
    const intro = t(`blogV2.intro.${current?.key || 'all'}`);

    const card = (post, layout) => {
        const when = post.createDate || post.publishDate;
        return (
            <ArticleCard
                layout={layout}
                to={articlePath(post)}
                image={blogCoverUrl(post)}
                meta={[blogCategoryLabel(post, t), formatBlogDate(when, i18n.language)].filter(Boolean).join(' · ')}
                dateTime={isoDate(when)}
                title={getLocalizedText(post, 'title').trim()}
                excerpt={getLocalizedText(post, 'subtitle').trim()}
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
            <SeoTags title={`${title} | Kliniken Allianz`} description={intro} />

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
                        {tabs.length > 0 && (
                            <nav className="ds-tabs" aria-label={t('blogV2.categoriesLabel')}>
                                {tabs.map((c, i) => (
                                    <Link
                                        key={c.key}
                                        to={categoryPath(c.slug)}
                                        className="ds-tabs__tab"
                                        // On /blog the first tab (News) is the current view.
                                        aria-current={(current ? current.key === c.key : i === 0) ? 'page' : undefined}
                                    >
                                        {c.label}
                                    </Link>
                                ))}
                            </nav>
                        )}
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
