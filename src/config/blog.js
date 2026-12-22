// V2 blog routes (Figma 142:17913 list, 145:18673 news, 146:19180 patient
// guide, 152:19477 article). Two categories only; the API (/Newspaper) has no
// category field yet, so every post is "news" and the patient guide is empty
// until the backend adds categories.

export const BLOG_PATH = '/blog';

export const BLOG_CATEGORIES = [
    { key: 'news', slug: 'news' },
    { key: 'patientGuide', slug: 'patient-guide' },
];

export const categoryPath = (slug) => `${BLOG_PATH}/${slug}`;

/** Category of a post (all posts are news until the API has categories). */
export const categoryOf = () => BLOG_CATEGORIES[0];

/** Article URL: /blog/{category}/{id} (the id is the key until the API has slugs). */
export const articlePath = (post) => `${categoryPath(categoryOf(post).slug)}/${post.id}`;
