import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { useGetAllNewspaperQuery } from '../../../../api/userApi.js';
import { getLocalizedText } from '../../../../i18n/getLocalizedText.js';
import { isoDate } from '../../../../components/cards/formatDate.js';
import { blogImageUrl, formatBlogDate, sortBlogs } from '../../Blogs/blogUtils.js';
import { articlePath } from '../../../../config/blog.js';
import BlogCard from '../../../../components/patterns/BlogCard.jsx';
import RichText from '../../../../components/ds/RichText.jsx';
import SectionHead from '../../../../components/ds/SectionHead.jsx';

const COUNT = 3;
const WORDS_PER_MINUTE = 200;

/** Reading time from the article text (tags stripped), at least one minute. */
const readMinutes = (html = '') => {
    const words = html.replace(/<[^>]*>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
};

/** Figma "Son yazılar": the three latest posts. No category pill: the API has no categories yet. */
function HomeBlog() {
    const { t, i18n } = useTranslation();
    const { data } = useGetAllNewspaperQuery();
    const posts = useMemo(() => sortBlogs(data?.data || []).slice(0, COUNT), [data]);

    if (!posts.length) return null;

    return (
        <section id="blog" className="v2-section h-blog" aria-labelledby="home-blog-title">
            <div className="wrap">
                <SectionHead
                    id="home-blog-title"
                    title={<RichText i18nKey="homeV2.blog.title" />}
                    aside={t('homeV2.blog.aside')}
                />
                <ul className="h-blog__grid">
                    {posts.map((post) => {
                        const date = formatBlogDate(post.createDate, i18n.language);
                        const minutes = readMinutes(getLocalizedText(post, 'subtitle'));
                        return (
                            <li key={post.id}>
                                <BlogCard
                                    to={articlePath(post)}
                                    title={getLocalizedText(post, 'title')}
                                    image={blogImageUrl(post)}
                                    meta={[date, t('homeV2.common.readMinutes', { count: minutes })].filter(Boolean).join('  ·  ')}
                                    dateTime={isoDate(post.createDate)}
                                />
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
}

export default HomeBlog;
