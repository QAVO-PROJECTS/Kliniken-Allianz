import { NEWSPAPER_IMAGES } from "../../../config/mediaUrls.js";
import { BLOG_CATEGORIES, categoryOf } from "../../../config/blog.js";
import { getLocalizedText } from "../../../i18n/getLocalizedText.js";

/** API dates arrive as "dd.mm.yyyy" (or ISO); returns a timestamp for sorting. */
export const blogTime = (value) => {
    if (!value) return 0;
    const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(value);
    if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])).getTime();
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? 0 : time;
};

export const blogImages = (blog) => blog?.newsPaperImages || blog?.newspaperImages || [];

export const blogImageUrl = (blog, index = 0) => {
    const img = blogImages(blog)[index];
    return img ? NEWSPAPER_IMAGES + img : null;
};

/** Card / cover image: coverImage (the post's own cover, else its first photo), or the first photo for records without it. */
export const blogCoverUrl = (blog) => (blog?.coverImage ? NEWSPAPER_IMAGES + blog.coverImage : blogImageUrl(blog));

// Kept for the V1 pages (pages/public/Blogs, BlogDetail); the V2 pages keep the API order (pinned posts first).
export const sortBlogs = (list = []) => [...list].sort((a, b) => blogTime(b.createDate) - blogTime(a.createDate));

/**
 * Category name of a post in the current language: the API name (categoryName*), so a rename
 * in the CMS shows on the site; the built-in label when the post has none or its category has
 * no page here (categoryOf then files it under news).
 */
export const blogCategoryLabel = (post, t) => {
    const category = categoryOf(post);
    const name = post?.categorySlug === category.slug ? getLocalizedText(post, 'categoryName').trim() : '';
    return name || t(`blogV2.categories.${category.key}`);
};

/**
 * Category tabs: the active categories of GET /NewspaperCategory/get-all-newspaper-categories
 * in their order, limited to the slugs the router has pages for, each with its name in the
 * current language. Until the list arrives (or when it fails) the built-in BLOG_CATEGORIES.
 */
export const blogTabs = (list, t) => {
    const builtIn = (c) => ({ ...c, label: t(`blogV2.categories.${c.key}`) });
    if (!Array.isArray(list)) return BLOG_CATEGORIES.map(builtIn);
    return [...list]
        .filter((item) => item?.isActive !== false)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((item) => {
            const c = BLOG_CATEGORIES.find((k) => k.slug === item.slug);
            return c && { ...c, label: getLocalizedText(item, 'name').trim() || builtIn(c).label };
        })
        .filter(Boolean);
};

/**
 * Column span (of 6) for item `index` in a grid of `count` cards, so rows are
 * always full and not all the same: leftovers become rows of two wide cards
 * (span 3) ahead of the rows of three (span 2).
 */
export const gridSpan = (index, count) => {
    const remainder = count % 3;
    const wide = remainder === 1 ? Math.min(4, count) : remainder === 2 ? 2 : 0;
    return index < wide ? 3 : 2;
};

// Chromium and Safari ship no Azerbaijani month names ("2026 M07 17"), so az is spelled out here.
const AZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];

/** "28 aprel 2026" in the given language, or '' without a date. */
export const formatBlogDate = (value, lng) => {
    const time = blogTime(value);
    if (!time) return '';
    const date = new Date(time);
    if (String(lng).startsWith('az')) return `${date.getDate()} ${AZ_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
    try {
        return new Intl.DateTimeFormat(lng, { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
    } catch {
        return date.toLocaleDateString();
    }
};

/**
 * Plain-text article body as paragraphs. The CMS text is hard-wrapped (line
 * breaks mid-sentence), so a single break only starts a new paragraph after
 * sentence-ending punctuation; other breaks become spaces. Blank lines always split.
 */
export const blogParagraphs = (text = '') =>
    text
        .replace(/\r/g, '')
        .split(/\n\s*\n|(?<=[.!?:…])[ \t]*\n/)
        .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
        .filter(Boolean);
