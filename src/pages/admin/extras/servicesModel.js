import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { STATUS } from "../../../components/admin/cms/Publish.jsx";
import { SUFFIX, appendChanged, emptyTexts, slugError, texts } from "../../../components/admin/cms/apiForm.js";
import { LINK_MAX, linkError } from "./hotelModel.js";

/**
 * "Əlavə xidmətlər" on /AdditionalService/* (doc Bölmə 4). The backend ships six services;
 * the CMS edits them, switches them on and off and orders them. It cannot add or delete one:
 * create and delete are reserve endpoints with no design. There is no single GET, so the
 * editor reads the item from the list. Updates send only what changed ("" clears a text).
 * Not sent: `icon` (the site picks the icon by `key`) and German (Alm).
 */
export { LINK_MAX, linkError, emptyTexts, texts };
/** The six services the backend starts with (doc: the same keys). `key` never changes. */
export const GROUP_KEYS = ["visa", "transfer", "hotel", "interpreter", "escort", "translation"];
/** The admin list: drafts too (without it the admin does not see them either). */
export const LIST_ARGS = { includeInactive: true };
/** API: every language at most 200 (name) and 2000 (description); slug and link 200 / 500. */
export const NAME_MAX = 200;
export const DESCRIPTION_MAX = 2000;
export const SLUG_MAX = 200;

const LAST = Number.MAX_SAFE_INTEGER;
export const bySortOrder = (a, b) => (a.sortOrder ?? LAST) - (b.sortOrder ?? LAST);

/** One list row. `active` is the list's switch: Published = shown on the site. */
export const toRow = (raw) => {
    const status = raw.status || STATUS.PUBLISHED;
    return {
        raw,
        id: raw.id,
        key: raw.key || "",
        name: raw.name || raw.nameEng || raw.key || "—",
        names: texts(raw, "name"),
        slug: raw.slug || "",
        status,
        active: status === STATUS.PUBLISHED,
        sortOrder: raw.sortOrder ?? null,
    };
};

/** The list answer as rows, in the site's order. */
export const serviceRows = (data) => (Array.isArray(data?.data) ? data.data.map(toRow).sort(bySortOrder) : []);

/** The list switch: PUT with only id + status (doc). */
export const statusForm = (id, status) => {
    const fd = new FormData();
    fd.append("id", id);
    fd.append("status", status);
    return fd;
};

/** PUT /AdditionalService/reorder-additional-services: every service, drafts too, 1…n. */
export const reorderBody = (rows) => ({ items: rows.map((r, i) => ({ id: r.id, sortOrder: i + 1 })) });

/**
 * Errors keyed by field. `published`: the service is published after this save (the
 * "Dərc et" button or radio, or a published one saved as it is). The API checks a
 * published service's link and photo even when no status is sent: a link needs
 * «Keçid yoxlanılıb» and a photo needs its alt text.
 */
export const validateService = (values, { published, hasMain }) => {
    const errors = {};
    if (!values.names.az.trim()) errors.name = "Xidmət adını daxil edin";
    const slug = slugError(values.slug, false);
    if (slug) errors.slug = slug;
    const link = linkError(values.link);
    if (link) errors.link = link;
    else if (published && values.link.trim() && !values.linkChecked) errors.linkChecked = "«Keçid yoxlanılıb» qeyd edilməlidir";
    if (published && hasMain && !values.mainAlt.az.trim()) errors.mainAlt = "Əsas fotonun alt mətnini yazın";
    if (values.order && Number(values.order) < 1) errors.sortOrder = "Sıra 1-dən kiçik ola bilməz";
    return errors;
};

/** API field (errors[].field) → the form's error key. */
export const SERVER_FIELDS = {
    name: "name", nameEng: "name", nameRu: "name", nameArab: "name",
    description: "description", descriptionEng: "description", descriptionRu: "description", descriptionArab: "description",
    slug: "slug",
    externalLink: "link", linkVerified: "linkChecked",
    cardImage: "image",
    cardImageAlt: "mainAlt", cardImageAltEng: "mainAlt", cardImageAltRu: "mainAlt", cardImageAltArab: "mainAlt",
    sortOrder: "sortOrder", status: "status",
};

/** FormData for PUT /AdditionalService/update-additional-service: only what changed; `status` only when changed. */
export const updateForm = (values, service, status) => {
    const fd = new FormData();
    fd.append("id", service.id);
    CMS_LOCALES.forEach((lng) => {
        const s = SUFFIX[lng];
        appendChanged(fd, `name${s}`, values.names[lng], service[`name${s}`]);
        appendChanged(fd, `description${s}`, values.descriptions[lng], service[`description${s}`]);
        appendChanged(fd, `cardImageAlt${s}`, values.mainAlt[lng], service[`cardImageAlt${s}`]);
    });
    // One slug for every language, sent as `slug` ("" would change nothing).
    const slug = values.slug.trim();
    if (slug && slug !== (service.slug ?? "")) fd.append("slug", slug);
    // A new link resets linkVerified on the server, so the box goes with it; "" removes the link.
    const link = values.link.trim();
    if (link !== (service.externalLink ?? "")) {
        fd.append("externalLink", link);
        if (link) fd.append("linkVerified", String(values.linkChecked));
    } else if (link && values.linkChecked !== Boolean(service.linkVerified)) {
        fd.append("linkVerified", String(values.linkChecked));
    }
    if (values.mainFile) fd.append("cardImage", values.mainFile);
    if (status) fd.append("status", status);
    if (values.order && values.order !== String(service.sortOrder ?? "")) fd.append("sortOrder", values.order);
    return fd;
};
