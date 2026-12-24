import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { STATUS } from "../../../components/admin/cms/Publish.jsx";
import {
    SUFFIX, appendChanged, appendText, emptyTexts, galleryEdits, galleryOf, imageAltsJson, missingAlts, slugError, texts,
} from "../../../components/admin/cms/apiForm.js";

/**
 * Partner hotels on /Otels/* (doc Bölmə 4), listed on /services/additional (they have
 * no page of their own). Updates send only what changed ("" clears a text). Not sent:
 * the legacy location* text (cityId replaces it), `raiting` (not in the design; the API
 * keeps the saved value) and German (Alm).
 */
export { SUFFIX, texts, emptyTexts };
/** API: "Qalereyada ən çox 3 şəkil ola bilər!" */
export const GALLERY_MAX = 3;
/** API: "Name ən çox 200 simvol ola bilər!" (the AZ name; translations have no limit). */
export const NAME_MAX = 200;
/** API: "Keçid ən çox 500 simvol ola bilər!" */
export const LINK_MAX = 500;

export const hotelGallery = (hotel) => galleryOf(hotel, "images");

/** https:// only; returns an error text or "". */
export const linkError = (url) => {
    const v = url.trim();
    if (!v) return "";
    if (!/^https:\/\//i.test(v)) return "Yanlış format: keçid https:// ilə başlamalıdır";
    try { new URL(v); } catch { return "Keçid düzgün URL deyil"; }
    return "";
};

/** Figma list "Media": n / 4 = gallery images + the main photo (a draft without one has cardImage ""). */
export const mediaCount = (raw) =>
    (typeof raw?.imageCount === "number" ? raw.imageCount : (raw?.images ?? []).length) + (raw?.cardImage ? 1 : 0);

/** Figma list "Xarici keçid": Yoxlanılıb / Yoxlanılmayıb / Yoxdur. */
export const linkState = (row) => (!row.link ? "Yoxdur" : row.linkVerified ? "Yoxlanılıb" : "Yoxlanılmayıb");

/** One list row. */
export const toRow = (raw) => ({
    raw,
    id: raw.id,
    name: raw.name || raw.nameEng || "—",
    names: texts(raw, "name"),
    // The CMS slug field edits the English slug (the site's URLs use it); older hotels may only have the AZ one.
    slug: raw.slugEng || raw.slug || "",
    city: raw.city || raw.cityEng || "",
    image: raw.cardImage || "",
    link: raw.otelLink || "",
    linkVerified: Boolean(raw.otelLink && raw.linkVerified),
    media: mediaCount(raw),
    status: raw.status || STATUS.PUBLISHED,
    sortOrder: raw.sortOrder ?? null,
});

/**
 * Errors keyed by field; `mode` as in the clinic form ("draft" | "publish" | "keep").
 * The publish rules (link, «Keçid yoxlanılıb», alt texts) apply only when
 * status=Published is sent: every older hotel has linkVerified=false, and an update
 * without status keeps it as it is (doc Bölmə 4, "Köhnə yazılar").
 * The main photo is optional: with a status the API saves and publishes without one.
 */
export const validateHotel = (values, { isNew, mode, hasMain }) => {
    const errors = {};
    if (!values.names.az.trim()) errors.name = "Otel adını daxil edin";
    const slug = slugError(values.slug, isNew);
    if (slug) errors.slug = slug;
    const link = linkError(values.link);
    if (link) errors.link = link;
    else if (mode === "publish" && !values.link.trim()) errors.link = "Dərc etmək üçün xarici keçidi yazın";
    else if (mode === "publish" && !values.linkChecked) errors.linkChecked = "«Keçid yoxlanılıb» qeyd edilməlidir";
    if (mode === "publish") {
        const missing = missingAlts(values, hasMain);
        if (missing.main) errors.mainAlt = "Əsas fotonun alt mətnini yazın";
        if (Object.keys(missing).some((k) => k !== "main")) errors.imageAlts = "Hər qalereya şəklinin alt mətnini yazın";
    }
    if (values.order && Number(values.order) < 1) errors.sortOrder = "Sıra 1-dən kiçik ola bilməz";
    return errors;
};

/** API field (errors[].field) → the form's error key. */
export const SERVER_FIELDS = {
    name: "name", nameEng: "name", nameRu: "name", nameArab: "name",
    description: "description", descriptionEng: "description", descriptionRu: "description", descriptionArab: "description",
    cityId: "city",
    slug: "slug", slugEng: "slug", slugRu: "slug", slugArab: "slug",
    otelLink: "link", linkVerified: "linkChecked",
    cardImage: "image",
    cardImageAlt: "mainAlt", cardImageAltEng: "mainAlt", cardImageAltRu: "mainAlt", cardImageAltArab: "mainAlt",
    images: "gallery", deleteImageIds: "gallery",
    imageAlts: "imageAlts", imagesJson: "imageAlts", alt: "imageAlts", altEng: "imageAlts", altRu: "imageAlts", altArab: "imageAlts",
    sortOrder: "sortOrder", status: "status",
};

/** FormData for POST /Otels/create-otel; `status`: the button pressed. */
export const createForm = (values, status) => {
    const fd = new FormData();
    CMS_LOCALES.forEach((lng) => {
        const s = SUFFIX[lng];
        appendText(fd, `name${s}`, values.names[lng]);
        appendText(fd, `description${s}`, values.descriptions[lng]);
        appendText(fd, `cardImageAlt${s}`, values.mainAlt[lng]);
    });
    if (values.city) fd.append("cityId", values.city);
    appendText(fd, "slugEng", values.slug);
    const link = values.link.trim();
    if (link) {
        fd.append("otelLink", link);
        fd.append("linkVerified", String(values.linkChecked));
    }
    if (values.mainFile) fd.append("cardImage", values.mainFile);
    values.newImages.forEach((f) => fd.append("images", f));
    if (values.newImages.length) fd.append("imageAlts", imageAltsJson(values.newAlts));
    fd.append("status", status);
    if (values.order) fd.append("sortOrder", values.order);
    return fd;
};

/** FormData for PUT /Otels/update-otel: only what changed; `status` only when changed. */
export const updateForm = (values, hotel, status) => {
    const fd = new FormData();
    fd.append("id", hotel.id);
    CMS_LOCALES.forEach((lng) => {
        const s = SUFFIX[lng];
        appendChanged(fd, `name${s}`, values.names[lng], hotel[`name${s}`]);
        appendChanged(fd, `description${s}`, values.descriptions[lng], hotel[`description${s}`]);
        appendChanged(fd, `cardImageAlt${s}`, values.mainAlt[lng], hotel[`cardImageAlt${s}`]);
    });
    if (values.city !== (hotel.cityId ?? "")) fd.append("cityId", values.city);
    const slug = values.slug.trim();
    if (slug && slug !== (hotel.slugEng || hotel.slug || "")) fd.append("slugEng", slug);
    // A new link resets linkVerified on the server, so the box goes with it; "" removes the link.
    const link = values.link.trim();
    if (link !== (hotel.otelLink ?? "")) {
        fd.append("otelLink", link);
        if (link) fd.append("linkVerified", String(values.linkChecked));
    } else if (link && values.linkChecked !== Boolean(hotel.linkVerified)) {
        fd.append("linkVerified", String(values.linkChecked));
    }
    if (values.mainFile) fd.append("cardImage", values.mainFile);
    values.removedImages.forEach((name) => fd.append("deleteImageIds", name));
    const edits = galleryEdits(values.gallery, hotelGallery(hotel));
    if (edits.length) fd.append("imagesJson", JSON.stringify(edits));
    values.newImages.forEach((f) => fd.append("images", f));
    if (values.newImages.length) fd.append("imageAlts", imageAltsJson(values.newAlts));
    if (status) fd.append("status", status);
    if (values.order && values.order !== String(hotel.sortOrder ?? "")) fd.append("sortOrder", values.order);
    return fd;
};
