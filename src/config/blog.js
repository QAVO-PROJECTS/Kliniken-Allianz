// V2 blog routes (Figma 142:17913 list, 145:18673 news, 146:19180 patient
// guide, 152:19477 article). The router has pages for these two category
// slugs only (blog/news, blog/patient-guide); names, order and visibility of
// the tabs come from /NewspaperCategory, and every article carries its
// categorySlug (Kliniken-API.md §5).

import { recordSlug } from './recordSlug.js';

export const BLOG_PATH = '/blog';

export const BLOG_CATEGORIES = [
    { key: 'news', slug: 'news' },
    { key: 'patientGuide', slug: 'patient-guide' },
];

export const categoryPath = (slug) => `${BLOG_PATH}/${slug}`;

/** Category of a post by its categorySlug; a post without a known category counts as news. */
export const categoryOf = (post) => BLOG_CATEGORIES.find((c) => c.slug === post?.categorySlug) ?? BLOG_CATEGORIES[0];

/** Article URL: /blog/{category}/{slug}; the English slug in every language (see recordSlug). */
export const articlePath = (post) => `${categoryPath(categoryOf(post).slug)}/${recordSlug(post)}`;
