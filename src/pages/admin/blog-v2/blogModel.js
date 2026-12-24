import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { STATUS } from "../../../components/admin/cms/Publish.jsx";
import {
    SUFFIX, appendChanged, appendText, emptyTexts, galleryEdits, imageAltsJson, missingAlts, slugError, texts,
} from "../../../components/admin/cms/apiForm.js";
import { articlePath } from "../../../config/blog.js";
import { blogCoverUrl, blogImages, blogParagraphs } from "../../public/Blogs/blogUtils.js";

/**
 * Blog posts on /Newspaper/* (doc Bölmə 5), shown the V2 way (Figma "10 · Bloq").
 * A post has a title, a summary (subtitle*, the card text and the article lead) and an
 * HTML body (body*) per language, a category, a publish status and date, its own cover
 * (coverImage; without one the first photo stands in), a gallery with alt texts, YouTube
 * videos and up to three related posts. Updates send only what changed ("" clears a
 * text) plus the status, so the server checks the publish rules every time. Not sent:
 * German (Alm), sortOrder (pinning; not in the CMS design) and captions (not in the CMS
 * design either; the API keeps the saved ones).
 */
export { SUFFIX, texts, emptyTexts };

/** API: at most 20 gallery images and 3 related posts. */
export const GALLERY_MAX = 20;
export const RELATED_MAX = 3;

const bySortOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Plain text of a body; "" for an empty editor ("<p><br></p>"). */
export const htmlText = (html) => String(html ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
export const hasBody = (html) => Boolean(htmlText(html)) || /<img[\s>]/i.test(String(html ?? ""));

/** A post written before body* existed: its whole text is in subtitle* (doc: "Köhnə məqalələr"). */
export const isLegacy = (post) => Boolean(post) && CMS_LOCALES.every((lng) => !hasBody(post[`body${SUFFIX[lng]}`]));
const paragraphsHtml = (text) => blogParagraphs(text ?? "").map((p) => `<p>${escapeHtml(p)}</p>`).join("");

/** The post has its own cover; otherwise coverImage is the first gallery photo. */
export const ownCover = (post) => Boolean(post?.coverImage) && post.coverImage !== blogImages(post)[0];

/** Saved gallery in its order: media[] images (id, file name, alt*), or the bare file names of an older answer. */
export const postGallery = (post) => {
    const media = Array.isArray(post?.media) ? post.media.filter((m) => m?.type === "image").sort(bySortOrder) : null;
    const items = media ?? blogImages(post).map((url) => ({ id: null, url }));
    return items.map((m) => ({ id: m.id ?? null, name: m.url, alt: texts(m, "alt") }));
};

/** Saved videos: media[] videos (id, link), or the bare links of an older answer. */
export const postVideos = (post) => {
    const media = Array.isArray(post?.media) ? post.media.filter((m) => m?.type === "video") : null;
    return (media ?? (post?.newspaperVideos ?? []).map((url) => ({ id: null, url }))).map((m) => ({ id: m.id ?? null, url: m.url }));
};

/** dd.mm.yyyy of the saved publish date (createDate is its Baku date); "" for a draft never published. */
export const publishDateText = (post) => (post?.publishDate && /^\d{2}\.\d{2}\.\d{4}$/.test(post.createDate ?? "") ? post.createDate : "");

/** "dd.mm.yyyy" → ISO at 00:00 Baku time, or null when it is not a real date. */
export const parseDate = (text) => {
    const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(String(text ?? "").trim());
    if (!m) return null;
    const [, d, mo, y] = m;
    const date = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
    return date.getUTCFullYear() === Number(y) && date.getUTCMonth() === Number(mo) - 1 && date.getUTCDate() === Number(d)
        ? `${y}-${mo}-${d}T00:00:00+04:00`
        : null;
};

/** Today in Baku, "YYYY-MM-DD": publishDate is Baku midnight, and the API hides a post until its day comes. */
const todayIso = () => new Date(Date.now() + 4 * 3600e3).toISOString().slice(0, 10);

/** Today as the form writes it, "GG.AA.İİİİ": the latest publish date the form accepts. */
export const todayText = () => todayIso().split("-").reverse().join(".");

/** A valid date after today (the user's rule: past dates and today only). */
export const isFutureDate = (text) => {
    const iso = parseDate(text);
    return Boolean(iso) && iso.slice(0, 10) > todayIso();
};

/** The form's starting values. A legacy post opens with its text in the body editor and an empty summary for the admin to write. */
export const initialValues = (post) => {
    const legacy = isLegacy(post);
    return {
        titles: post ? texts(post, "title") : emptyTexts(),
        summaries: post && !legacy ? texts(post, "subtitle") : emptyTexts(),
        bodies: !post ? emptyTexts()
            : legacy ? Object.fromEntries(CMS_LOCALES.map((lng) => [lng, paragraphsHtml(post[`subtitle${SUFFIX[lng]}`])]))
                : texts(post, "body"),
        // The site's URLs use the English slug (recordSlug); older posts may only have the AZ one.
        slug: post ? post.slugEng || post.slug || "" : "",
        category: post?.categoryId ?? "",
        status: post ? post.status || STATUS.PUBLISHED : STATUS.DRAFT,
        date: publishDateText(post),
        // The admin's choice (relatedIds), not related[] (which falls back to the latest posts).
        related: post?.relatedIds ?? [],
        mainAlt: ownCover(post) ? texts(post, "coverImageAlt") : emptyTexts(),
        mainFile: null,
        gallery: postGallery(post),
        newImages: [],
        newAlts: [],
        removedImages: [],
        videos: postVideos(post),
    };
};

/**
 * Errors keyed by field. `mode`: "draft" checks the title and the formats only; "publish"
 * also what the API needs to publish (doc: create-newspaper): category, body, every alt
 * text, and the publish date the design asks for.
 */
export const validatePost = (values, { isNew, mode, hasMain }) => {
    const errors = {};
    if (!values.titles.az.trim()) errors.title = "Başlıq məcburidir";
    const slug = slugError(values.slug, isNew);
    if (slug) errors.slug = slug;
    if (values.date.trim() && !parseDate(values.date)) errors.date = "Tarixi GG.AA.İİİİ formatında yazın";
    else if (isFutureDate(values.date)) errors.date = `Gələcək tarix seçmək olmaz: ən son tarix bu gündür (${todayText()})`;
    if (mode === "publish") {
        if (!values.category) errors.category = "Kateqoriya seçin";
        if (!values.date.trim()) errors.date = "Tarix məcburidir";
        if (!hasBody(values.bodies.az)) errors.body = "Mətn məcburidir";
        const missing = missingAlts(values, hasMain);
        if (missing.main) errors.mainAlt = "Örtüyün alt mətnini yazın";
        if (Object.keys(missing).some((k) => k !== "main")) errors.imageAlts = "Hər qalereya şəklinin alt mətnini yazın";
    }
    if (values.related.length > RELATED_MAX) errors.related = `Ən çox ${RELATED_MAX} əlaqəli məqalə seçmək olar`;
    return errors;
};

/** API field (errors[].field) → the form's error key. */
export const SERVER_FIELDS = {
    title: "title", titleEng: "title", titleRu: "title", titleArab: "title",
    subtitle: "summary", subtitleEng: "summary", subtitleRu: "summary", subtitleArab: "summary",
    body: "body", bodyEng: "body", bodyRu: "body", bodyArab: "body",
    slug: "slug", slugEng: "slug", slugRu: "slug", slugArab: "slug",
    categoryId: "category", publishDate: "date",
    coverImage: "image", deleteCoverImage: "image",
    coverImageAlt: "mainAlt", coverImageAltEng: "mainAlt", coverImageAltRu: "mainAlt", coverImageAltArab: "mainAlt",
    newsPaperImages: "gallery", deleteNewsPaperImages: "gallery",
    imageAlts: "imageAlts", imagesJson: "imageAlts", alt: "imageAlts", altEng: "imageAlts", altRu: "imageAlts", altArab: "imageAlts",
    caption: "imageAlts", captionEng: "imageAlts", captionRu: "imageAlts", captionArab: "imageAlts",
    newspaperVideos: "video", videosJson: "video", deleteNewspaperVideos: "video",
    relatedIds: "related", status: "status",
};

const bodyValue = (html) => (hasBody(html) ? html : "");

/** FormData for POST /Newspaper/create-newspaper; `status`: the button pressed. */
export const createForm = (values, status) => {
    const fd = new FormData();
    CMS_LOCALES.forEach((lng) => {
        const s = SUFFIX[lng];
        appendText(fd, `title${s}`, values.titles[lng]);
        appendText(fd, `subtitle${s}`, values.summaries[lng]);
        const body = bodyValue(values.bodies[lng]);
        if (body) fd.append(`body${s}`, body);
        if (values.mainFile) appendText(fd, `coverImageAlt${s}`, values.mainAlt[lng]);
    });
    appendText(fd, "slugEng", values.slug);
    if (values.category) fd.append("categoryId", values.category);
    const date = parseDate(values.date);
    if (date) fd.append("publishDate", date);
    if (values.mainFile) fd.append("coverImage", values.mainFile);
    values.newImages.forEach((f) => fd.append("newsPaperImages", f));
    if (values.newImages.length) fd.append("imageAlts", imageAltsJson(values.newAlts));
    values.videos.forEach((v) => fd.append("newspaperVideos", v.url));
    values.related.forEach((id) => fd.append("relatedIds", id));
    fd.append("status", status);
    return fd;
};

/** FormData for PUT /Newspaper/update-newspaper: what changed, and always the status. */
export const updateForm = (values, post, status) => {
    const fd = new FormData();
    // Lower-case "id": userApi's invalidateUpdated reads it to refresh the cached post.
    fd.append("id", post.id);
    const hadCover = ownCover(post);
    CMS_LOCALES.forEach((lng) => {
        const s = SUFFIX[lng];
        appendChanged(fd, `title${s}`, values.titles[lng], post[`title${s}`]);
        appendChanged(fd, `subtitle${s}`, values.summaries[lng], post[`subtitle${s}`]);
        const body = bodyValue(values.bodies[lng]);
        if (body !== (post[`body${s}`] ?? "")) fd.append(`body${s}`, body);
        if (values.mainFile || hadCover) appendChanged(fd, `coverImageAlt${s}`, values.mainAlt[lng], hadCover ? post[`coverImageAlt${s}`] : "");
    });
    const slug = values.slug.trim();
    if (slug && slug !== (post.slugEng || post.slug || "")) fd.append("slugEng", slug);
    if (values.category !== (post.categoryId ?? "")) fd.append("categoryId", values.category);
    // The date can be changed, not cleared (the API ignores "").
    const date = parseDate(values.date);
    if (date && values.date.trim() !== publishDateText(post)) fd.append("publishDate", date);
    if (values.mainFile) fd.append("coverImage", values.mainFile);
    const saved = postGallery(post);
    values.removedImages.forEach((name) => fd.append("deleteNewsPaperImages", saved.find((g) => g.name === name)?.id ?? name));
    const edits = galleryEdits(values.gallery, saved);
    if (edits.length) fd.append("imagesJson", JSON.stringify(edits));
    values.newImages.forEach((f) => fd.append("newsPaperImages", f));
    if (values.newImages.length) fd.append("imageAlts", imageAltsJson(values.newAlts));
    const savedVideos = postVideos(post);
    savedVideos.filter((v) => !values.videos.some((x) => x.url === v.url)).forEach((v) => fd.append("deleteNewspaperVideos", v.id ?? v.url));
    values.videos.filter((v) => !savedVideos.some((x) => x.url === v.url)).forEach((v) => fd.append("newspaperVideos", v.url));
    // relatedIds replaces the whole list; one empty value clears it.
    if (values.related.join("|") !== (post.relatedIds ?? []).join("|")) {
        if (values.related.length) values.related.forEach((rid) => fd.append("relatedIds", rid));
        else fd.append("relatedIds", "");
    }
    fd.append("status", status);
    return fd;
};

/** The CMS table of categories (GET /NewspaperCategory/get-all-newspaper-categories), in the API's order. */
export const categoryDraft = (list) => [...list].sort(bySortOrder).map((c) => ({
    id: c.id,
    slug: c.slug ?? "",
    names: texts(c, "name"),
    active: c.isActive !== false,
    articles: c.articleCount ?? 0,
}));

/** API field (errors[].field) of update-newspaper-category → what the unsaved bar names. */
export const CATEGORY_SERVER_FIELDS = { name: "name", nameEng: "name", nameRu: "name", nameArab: "name", slug: "slug", sortOrder: "order", isActive: "active" };

/**
 * FormData for PUT /NewspaperCategory/update-newspaper-category: one per changed category,
 * in the new order (changed names, isActive, sortOrder). A move sends the new place (from 1)
 * and the server renumbers the rest (out, then in at that place), so the plan follows the
 * server's order as it goes and moves a category only when it is not in its place yet.
 */
export const categorySavePlan = (saved, draft) => {
    const before = new Map(saved.map((c) => [c.id, c]));
    let order = saved.map((c) => c.id);
    const forms = [];
    draft.forEach((c, place) => {
        const was = before.get(c.id);
        const fd = new FormData();
        fd.append("id", c.id);
        CMS_LOCALES.forEach((lng) => appendChanged(fd, `name${SUFFIX[lng]}`, c.names[lng], was?.names[lng]));
        if (c.active !== was?.active) fd.append("isActive", String(c.active));
        const at = order.indexOf(c.id);
        if (at !== place) {
            fd.append("sortOrder", String(place + 1));
            order = order.filter((x) => x !== c.id);
            order.splice(place, 0, c.id);
        }
        if ([...fd.keys()].length > 1) forms.push(fd);
    });
    return forms;
};

/** One row of the CMS list (Figma 238:46223). */
export const toRow = (raw) => ({
    raw,
    id: raw.id,
    title: raw.title || raw.titleEng || "—",
    titles: texts(raw, "title"),
    path: `/az${articlePath(raw)}`,
    image: blogCoverUrl(raw),
    category: raw.categoryName || raw.categoryNameEng || "",
    date: publishDateText(raw) || "",
    related: raw.relatedCount ?? 0,
    status: raw.status || STATUS.PUBLISHED,
    sortOrder: raw.sortOrder ?? 0,
});
