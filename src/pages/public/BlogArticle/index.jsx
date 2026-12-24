import './blogArticle.scss';
import { useLayoutEffect, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import DOMPurify from 'dompurify';
import { Link, Navigate, useLocation, useParams } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { CalendarDays, CloudOff, FileText } from 'lucide-react';

import { userApi, useGetNewspaperByIdQuery } from '../../../api/userApi.js';
import { BLOG_PATH, articlePath, categoryOf, categoryPath } from '../../../config/blog.js';
import { NEWSPAPER_IMAGES } from '../../../config/mediaUrls.js';
import { recordSlug } from '../../../config/recordSlug.js';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { isoDate } from '../../../components/cards/formatDate.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import { blogCategoryLabel, blogCoverUrl, blogImages, blogParagraphs, formatBlogDate } from '../Blogs/blogUtils.js';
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
import { useWhatsAppTemplate } from '../../../features/whatsapp/whatsappLink.js';

const RELATED = 3;

// The tags the API keeps in body* (Kliniken-API.md, "Ümumi qaydalar"). The server sanitises
// the body already; it is cleaned again here before it goes into the page.
const BODY_TAGS = ['p', 'br', 'hr', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'blockquote', 'ul', 'ol', 'li', 'a', 'img', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td'];
const BODY_ATTRS = ['href', 'target', 'rel', 'src', 'alt', 'title', 'colspan', 'rowspan'];

/** Sanitised article body and its plain text; empty for "<p><br></p>" and legacy posts without a body. */
const readBody = (raw) => {
    if (!raw?.trim()) return { html: '', text: '' };
    const html = DOMPurify.sanitize(raw, { ALLOWED_TAGS: BODY_TAGS, ALLOWED_ATTR: BODY_ATTRS });
    // DOMParser documents load no images, so this only reads the text.
    const text = new DOMParser().parseFromString(html, 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
    return text || /<img[\s>]/i.test(html) ? { html, text } : { html: '', text: '' };
};

/**
 * Cover and media of an article: media[] holds the images (file names) and then the videos
 * (links), each with alt* and caption*. coverImage is the post's own cover, or its first
 * photo when it has none: that photo then lends the cover its alt and is not repeated below
 * the text. Records without media[] fall back to newsPaperImages / newspaperVideos.
 */
const articleMedia = (post) => {
    const list = Array.isArray(post.media) ? post.media : null;
    const images = list ? list.filter((m) => m?.type === 'image' && m.url) : blogImages(post).map((url) => ({ url }));
    const links = list ? list.filter((m) => m?.type === 'video') : (post.newspaperVideos || []).map((url) => ({ url }));
    const ownCover = Boolean(post.coverImage) && post.coverImage !== blogImages(post)[0];
    const coverFile = post.coverImage || images[0]?.url || null;
    const coverItem = ownCover ? null : images.find((m) => m.url === coverFile) ?? null;
    const videos = [];
    for (const m of links) {
        const id = youtubeId(m.url);
        if (id && !videos.some((v) => v.youtube === id)) videos.push({ ...m, youtube: id });
    }
    return { cover: coverFile && NEWSPAPER_IMAGES + coverFile, coverItem, photos: images.filter((m) => m !== coverItem), videos };
};

/**
 * V2 blog article (Figma 152:19477 · tablet 152:43955 · mobile 152:44253), from
 * GET /Newspaper/get-newspaper-by-id/{slug or id}.
 * Head (category pill + date, H1, the summary as lead), 16:9 cover, then the readable column
 * (720) with the Share Panel beside it on desktop (after the body below 1200): the body
 * (HTML), photos (3:2) and videos (16:9) with their captions, the Inquiry Card
 * ("Bloq · <title>"), and the related posts the API picks. Posts written before body* existed
 * show their summary as the text, in paragraphs, with no lead.
 * Old links (/blogs/{id}, /blog/news/{id}) move to the canonical URL.
 */
function BlogArticle() {
    const { id } = useParams();
    const { pathname } = useLocation();
    const { t } = useTranslation();
    const dispatch = useDispatch();
    const { currentData, isLoading, isError, error, isFetching, refetch } = useGetNewspaperByIdQuery(id);
    // currentData, not data: while another id loads, data still holds the previous
    // record, which would render (or canonical-redirect to) the wrong page.
    const post = currentData?.data;
    const slug = post ? String(recordSlug(post)) : null;
    const failed = isError && ![400, 404].includes(error?.status);

    // Every visitor request of an article counts a view, so before the canonical redirect
    // below the record is cached under the slug of the new URL: it is not loaded a second time.
    useLayoutEffect(() => {
        if (currentData && slug && slug !== id) {
            dispatch(userApi.util.upsertQueryEntries([{ endpointName: 'getNewspaperById', arg: slug, value: currentData }]));
        }
    }, [currentData, slug, id, dispatch]);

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

    const title = getLocalizedText(post, 'title').trim();
    const summary = getLocalizedText(post, 'subtitle').trim();
    useWhatsAppTemplate('blog', { məqalə: title });
    const rawBody = getLocalizedText(post, 'body');
    const body = useMemo(() => readBody(rawBody), [rawBody]);
    // Legacy posts keep their whole text in subtitle*: it is the body then, not a lead.
    const lead = body.html ? summary : '';
    const paragraphs = body.html ? [] : blogParagraphs(summary);
    const description = (summary || body.text).replace(/\s+/g, ' ').slice(0, 160);

    const media = useMemo(() => articleMedia(post), [post]);
    const coverAlt = (getLocalizedText(media.coverItem, 'alt') || getLocalizedText(post, 'coverImageAlt')).trim() || title;

    const category = categoryOf(post);
    const categoryLabel = blogCategoryLabel(post, t);
    const published = post.createDate || post.publishDate;
    const date = formatBlogDate(published, i18n.language);
    const path = articlePath(post);
    const related = (Array.isArray(post.related) ? post.related : []).filter((p) => p?.id && p.id !== post.id).slice(0, RELATED);

    return (
        <article className="ba-v2 wrap">
            <title>{`${title} | Kliniken Allianz`}</title>
            {description && <meta name="description" content={description} />}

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
                            <time dateTime={isoDate(published)}>{t('blogV2.published', { date })}</time>
                        </span>
                    )}
                </p>
                <h1 className="ba-v2__title">{title}</h1>
                {lead && <p className="ba-v2__lead">{lead}</p>}
            </header>

            {media.cover && <Media className="ba-v2__cover" src={media.cover} alt={coverAlt} ratio="16 / 9" priority />}

            <div className="ba-v2__body">
                <SharePanel path={path} title={title} />

                <div className="ba-v2__column">
                    {body.html ? (
                        <div className="ba-v2__prose ba-v2__html" dangerouslySetInnerHTML={{ __html: body.html }} />
                    ) : paragraphs.length > 0 && (
                        <div className="ba-v2__prose">
                            {paragraphs.map((p, i) => (
                                <p key={i} className={`ba-v2__text${i === 0 ? ' ba-v2__text--first' : ''}`}>{p}</p>
                            ))}
                        </div>
                    )}

                    {media.photos.map((m, i) => {
                        const caption = getLocalizedText(m, 'caption').trim();
                        return (
                            <figure key={m.id || `${i}-${m.url}`} className="ba-v2__figure">
                                <Media src={NEWSPAPER_IMAGES + m.url} alt={getLocalizedText(m, 'alt').trim() || `${title} — ${i + 2}`} ratio="3 / 2" />
                                {caption && <figcaption className="ba-v2__caption">{caption}</figcaption>}
                            </figure>
                        );
                    })}

                    {media.videos.map((m, i) => {
                        const caption = getLocalizedText(m, 'caption').trim();
                        return (
                            <figure key={m.youtube} className="ba-v2__figure">
                                <VideoFrame id={m.youtube} title={caption || (media.videos.length > 1 ? `${title} — ${i + 1}` : title)} />
                                {caption && <figcaption className="ba-v2__caption">{caption}</figcaption>}
                            </figure>
                        );
                    })}

                    <aside className="ba-v2__inquiry" aria-labelledby="ba-inquiry">
                        <p className="ba-v2__eyebrow">{t('blogV2.inquiry.eyebrow')}</p>
                        <h2 id="ba-inquiry" className="ba-v2__inquiry-title">{t('blogV2.inquiry.title')}</h2>
                        <p className="ba-v2__inquiry-text">{t('blogV2.inquiry.text')}</p>
                        <button
                            type="button"
                            className="btn btn--primary btn--sm ba-v2__inquiry-cta"
                            onClick={() => openInquiry({ service: `${t('nav.blog')} · ${title}`, newspaperId: post.id })}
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
                        {related.map((p) => {
                            const when = p.createDate || p.publishDate;
                            return (
                                <li key={p.id}>
                                    <ArticleCard
                                        to={articlePath(p)}
                                        image={blogCoverUrl(p)}
                                        meta={[blogCategoryLabel(p, t), formatBlogDate(when, i18n.language)].filter(Boolean).join(' · ')}
                                        dateTime={isoDate(when)}
                                        title={getLocalizedText(p, 'title').trim()}
                                        excerpt={getLocalizedText(p, 'subtitle').trim()}
                                        ctaLabel={t('blogV2.readMore')}
                                    />
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}
        </article>
    );
}

export default BlogArticle;
