import './blogArticle.scss';
import { useMemo } from 'react';
import { Link, Navigate, useLocation, useParams } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { CalendarDays, CloudOff, FileText } from 'lucide-react';

import { useGetAllNewspaperQuery, useGetNewspaperByIdQuery } from '../../../api/userApi.js';
import { BLOG_PATH, articlePath, categoryOf, categoryPath } from '../../../config/blog.js';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { isoDate } from '../../../components/cards/formatDate.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import { blogImageUrl, blogImages, blogParagraphs, formatBlogDate, sortBlogs } from '../Blogs/blogUtils.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import SectionHead from '../../../components/ds/SectionHead.jsx';
import ArrowDot from '../../../components/ds/ArrowDot.jsx';
import Media from '../../../components/ds/Media.jsx';
import ArticleCard from '../../../components/patterns/ArticleCard.jsx';
import EmptyState from '../../../components/patterns/EmptyState.jsx';
import DetailSkeleton from '../../../components/patterns/DetailSkeleton.jsx';
import VideoFrame from '../../../components/patterns/VideoFrame.jsx';
import { youtubeId } from '../../../components/patterns/detailData.js';
import SharePanel from './SharePanel.jsx';

const RELATED = 3;

/**
 * V2 blog article (Figma 152:19477 · tablet 152:43955 · mobile 152:44253).
 * Head (category pill + date, H1), 16:9 cover, then the readable column
 * (720) with the Share Panel beside it on desktop (after the body below
 * 1200), extra photos (3:2) and videos (16:9) when the post has them, the
 * Inquiry Card ("Bloq · <title>"), and related posts.
 * The API has no lead / summary, subheadings or captions: those slots are
 * not rendered. Legacy /blogs/:id links land here and move to the canonical URL.
 */
function BlogArticle() {
    const { id } = useParams();
    const { pathname } = useLocation();
    const { t } = useTranslation();
    const { currentData, isLoading, isError, error, isFetching, refetch } = useGetNewspaperByIdQuery(id);
    // currentData, not data: while another id loads, data still holds the previous
    // record, which would render (or canonical-redirect to) the wrong page.
    const post = currentData?.data;
    const failed = isError && ![400, 404].includes(error?.status);

    if (isLoading || (isFetching && !currentData)) return <DetailSkeleton />;

    if (!post) {
        return (
            <div className="ba-v2 wrap">
                <Breadcrumbs items={[{ label: t('nav.home'), to: '/' }, { label: t('nav.blog'), to: BLOG_PATH }, { label: '…' }]} />
                {failed ? (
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
                ) : (
                    <EmptyState
                        icon={FileText}
                        title={t('blogV2.notFound.title')}
                        description={t('blogV2.notFound.text')}
                        action={<Link to={BLOG_PATH} className="btn btn--secondary">{t('blogV2.empty.toBlog')}</Link>}
                    />
                )}
            </div>
        );
    }

    if (pathname !== articlePath(post)) return <Navigate to={articlePath(post)} replace />;

    return <ArticleView key={post.id} post={post} />;
}

function ArticleView({ post }) {
    const { t, i18n } = useTranslation();
    const { openInquiry } = useInquiry();
    const { data: all } = useGetAllNewspaperQuery();

    const title = getLocalizedText(post, 'title').trim();
    const body = getLocalizedText(post, 'subtitle');
    const paragraphs = blogParagraphs(body);
    const category = categoryOf(post);
    const categoryLabel = t(`blogV2.categories.${category.key}`);
    const date = formatBlogDate(post.createDate, i18n.language);
    const cover = blogImageUrl(post);
    const photos = blogImages(post).slice(1).map((_, i) => blogImageUrl(post, i + 1));
    const videos = [...new Set((post.newspaperVideos || []).map(youtubeId).filter(Boolean))];
    const path = articlePath(post);

    const related = useMemo(
        () => sortBlogs(all?.data || []).filter((p) => p.id !== post.id && categoryOf(p).key === category.key).slice(0, RELATED),
        [all, post.id, category.key],
    );

    return (
        <article className="ba-v2 wrap">
            <title>{`${title} | Kliniken Allianz`}</title>
            {body && <meta name="description" content={body.replace(/\s+/g, ' ').trim().slice(0, 160)} />}

            <Breadcrumbs
                items={[
                    { label: t('nav.home'), to: '/' },
                    { label: t('nav.blog'), to: BLOG_PATH },
                    { label: categoryLabel, to: categoryPath(category.slug) },
                    { label: title },
                ]}
            />

            <header className="ba-v2__head">
                <p className="ba-v2__meta">
                    <Link to={categoryPath(category.slug)} className="ba-v2__pill">{categoryLabel}</Link>
                    {date && (
                        <span className="ba-v2__date">
                            <CalendarDays size={20} strokeWidth={1.5} aria-hidden="true" />
                            <time dateTime={isoDate(post.createDate)}>{t('blogV2.published', { date })}</time>
                        </span>
                    )}
                </p>
                <h1 className="ba-v2__title">{title}</h1>
            </header>

            {cover && <Media className="ba-v2__cover" src={cover} alt={title} ratio="16 / 9" priority />}

            <div className="ba-v2__body">
                <SharePanel path={path} title={title} />

                <div className="ba-v2__column">
                    {paragraphs.length > 0 && (
                        <div className="ba-v2__prose">
                            {paragraphs.map((p, i) => (
                                <p key={i} className={`ba-v2__text${i === 0 ? ' ba-v2__text--first' : ''}`}>{p}</p>
                            ))}
                        </div>
                    )}

                    {photos.map((src, i) => (
                        <figure key={`${i}-${src}`} className="ba-v2__figure">
                            <Media src={src} alt={`${title} — ${i + 2}`} ratio="3 / 2" />
                        </figure>
                    ))}

                    {videos.map((v, i) => (
                        <VideoFrame key={v} id={v} title={videos.length > 1 ? `${title} — ${i + 1}` : title} />
                    ))}

                    <aside className="ba-v2__inquiry" aria-labelledby="ba-inquiry">
                        <p className="ba-v2__eyebrow">{t('blogV2.inquiry.eyebrow')}</p>
                        <h2 id="ba-inquiry" className="ba-v2__inquiry-title">{t('blogV2.inquiry.title')}</h2>
                        <p className="ba-v2__inquiry-text">{t('blogV2.inquiry.text')}</p>
                        <button
                            type="button"
                            className="btn btn--primary btn--sm ba-v2__inquiry-cta"
                            onClick={() => openInquiry({ service: `${t('nav.blog')} · ${title}` })}
                        >
                            {t('clinicDetailV2.apply')}
                            <ArrowDot tone="glass" />
                        </button>
                    </aside>
                </div>
            </div>

            {related.length > 0 && (
                <section className="ba-v2__related" aria-labelledby="ba-related">
                    <SectionHead id="ba-related" title={t('blogV2.related.title')} aside={t('blogV2.related.aside')} />
                    <ul className="ba-v2__related-grid">
                        {related.map((p) => (
                            <li key={p.id}>
                                <ArticleCard
                                    to={articlePath(p)}
                                    image={blogImageUrl(p)}
                                    meta={[t(`blogV2.categories.${categoryOf(p).key}`), formatBlogDate(p.createDate, i18n.language)].filter(Boolean).join(' · ')}
                                    dateTime={isoDate(p.createDate)}
                                    title={getLocalizedText(p, 'title').trim()}
                                    ctaLabel={t('blogV2.readMore')}
                                />
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </article>
    );
}

export default BlogArticle;
