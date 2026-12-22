import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { blogParagraphs } from "../../public/Blogs/blogUtils.js";

/**
 * Blog posts on the existing API (/Newspaper/*), shown the V2 way (Figma "10 ·
 * Bloq"). The API has a title and one text ("Subtitle") per language, images
 * (the first is the cover) and videos; no category, slug, excerpt or status —
 * the site treats every post as "Xəbərlər" (config/blog.js). V1 sends every
 * text field on update; the same shape is kept.
 */
export const SUFFIX = { az: "", ru: "Ru", en: "Eng", ar: "Arab" };
export const texts = (item, field) =>
    Object.fromEntries(CMS_LOCALES.map((lng) => [lng, item?.[`${field}${SUFFIX[lng]}`] ?? ""]));
export const emptyTexts = () => Object.fromEntries(CMS_LOCALES.map((l) => [l, ""]));

/** The card text on the site: the first paragraph of the body. */
export const excerpt = (body) => blogParagraphs(body)[0] ?? "";

export const readVideos = (post) => post?.newspaperVideos ?? post?.newsPaperVideos ?? post?.videos ?? [];

export const validatePost = (values) => {
    const errors = {};
    if (!values.titles.az.trim()) errors.title = "Başlığı daxil edin";
    if (!values.bodies.az.trim()) errors.body = "Mətni daxil edin";
    if (!values.existingImages.length && !values.newImages.length) errors.image = "Ən azı bir şəkil əlavə edin (birincisi örtükdür)";
    return errors;
};

export const postForm = (values, post) => {
    const fd = new FormData();
    if (post) fd.append("Id", post.id);
    CMS_LOCALES.forEach((lng) => {
        fd.append(`Title${SUFFIX[lng]}`, values.titles[lng].trim());
        fd.append(`Subtitle${SUFFIX[lng]}`, values.bodies[lng].trim());
    });
    fd.append("TitleAlm", post?.titleAlm ?? "");
    fd.append("SubtitleAlm", post?.subtitleAlm ?? "");
    values.newImages.forEach((f) => fd.append("NewsPaperImages", f));
    values.removedImages.forEach((f) => fd.append("DeleteNewsPaperImages", f));
    const oldVideos = post ? readVideos(post) : [];
    values.videos.filter((v) => !oldVideos.includes(v)).forEach((v) => fd.append("NewspaperVideos", v));
    oldVideos.filter((v) => !values.videos.includes(v)).forEach((v) => fd.append("DeleteNewspaperVideos", v));
    return fd;
};
