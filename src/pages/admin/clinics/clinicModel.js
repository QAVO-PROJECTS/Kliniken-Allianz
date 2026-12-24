import i18n from "../../../i18n/index.js";
import { COUNTRIES, clinicCountry, clinicPath } from "../../../config/countries.js";
import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { STATUS } from "../../../components/admin/cms/Publish.jsx";
import {
    SUFFIX, appendChanged, appendText, galleryEdits, galleryOf, imageAltsJson, missingAlts, slugError, texts,
} from "../../../components/admin/cms/apiForm.js";

/**
 * Clinics on /Clinic/* (doc Bölmə 3), shown the V2 way (Figma "05 · Klinikalar").
 * Text fields come per language with suffixes; the API also has German (Alm)
 * fields, which the V2 site does not use: the form never sends them.
 */
export { SUFFIX, texts };
export const COUNTRY_KEYS = COUNTRIES.map((c) => c.key);
/** API: "Qalereyada ən çox 4 şəkil ola bilər!" */
export const GALLERY_MAX = 4;

export const countryName = (key, lng = "az") => (key ? i18n.t(`nav.${key}`, { lng }) : "");

/** The saved gallery of a clinic in its order (galleryItems[], or clinicImages of an older answer). */
export const clinicGallery = (clinic) => galleryOf(clinic, "clinicImages");

/** One list row. */
export const toRow = (raw) => ({
    raw,
    id: raw.id,
    name: raw.name || raw.nameEng || "—",
    names: texts(raw, "name"),
    country: clinicCountry(raw),
    location: raw.location || raw.locationEng || "",
    city: raw.city || raw.cityEng || "",
    path: clinicPath(raw),
    image: raw.clinicCardImage || "",
    services: typeof raw.serviceCount === "number" ? raw.serviceCount : Array.isArray(raw.services) ? raw.services.length : null,
    status: raw.status || STATUS.PUBLISHED,
    sortOrder: raw.sortOrder ?? null,
});

/**
 * Errors keyed by field. `mode` follows the API's publish rules:
 *   "draft"   – status=Draft: only the name (and well-formed values);
 *   "publish" – status=Published is sent: everything the API checks before publishing
 *               (country, city, main photo and its alt, a service, every gallery alt);
 *   "keep"    – an edit that leaves a published clinic published: status is not sent, the
 *               API does not re-check, so older clinics without city or alt still save.
 */
export const validateClinic = (values, { isNew, mode, hasMain }) => {
    const errors = {};
    const strict = mode !== "draft";
    if (strict && !values.country) errors.country = "Ölkə seçin";
    if (mode === "publish" && !values.city) errors.city = "Şəhər seçin";
    if (!values.names.az.trim()) errors.name = "Klinika adını daxil edin";
    const slug = slugError(values.slug, isNew);
    if (slug) errors.slug = slug;
    if (mode === "publish" && !hasMain) errors.image = "Əsas foto seçin";
    if (strict && !values.services.length) errors.services = "Ən azı bir xidmət seçin";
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
    countryId: "country", cityId: "city",
    slug: "slug", slugEng: "slug", slugRu: "slug", slugArab: "slug",
    clinicCardImage: "image",
    cardImageAlt: "mainAlt", cardImageAltEng: "mainAlt", cardImageAltRu: "mainAlt", cardImageAltArab: "mainAlt",
    clinicImages: "gallery", deleteClinicImages: "gallery",
    imageAlts: "imageAlts", imagesJson: "imageAlts", alt: "imageAlts", altEng: "imageAlts", altRu: "imageAlts", altArab: "imageAlts",
    clinicServiceIds: "services", deleteClinicServiceIds: "services",
    sortOrder: "sortOrder", status: "status",
};

/** FormData for POST /Clinic/create-clinic; `status` is Draft or Published (the button pressed). */
export const createForm = (values, status) => {
    const fd = new FormData();
    CMS_LOCALES.forEach((lng) => {
        const s = SUFFIX[lng];
        appendText(fd, `name${s}`, values.names[lng]);
        appendText(fd, `description${s}`, values.descriptions[lng]);
        appendText(fd, `cardImageAlt${s}`, values.mainAlt[lng]);
    });
    if (values.country) fd.append("countryId", values.country);
    if (values.city) fd.append("cityId", values.city);
    // The site's URLs use the English slug in every language (recordSlug).
    appendText(fd, "slugEng", values.slug);
    if (values.mainFile) fd.append("clinicCardImage", values.mainFile);
    values.newImages.forEach((file) => fd.append("clinicImages", file));
    if (values.newImages.length) fd.append("imageAlts", imageAltsJson(values.newAlts));
    values.services.forEach((id) => fd.append("clinicServiceIds", id));
    fd.append("status", status);
    if (values.order) fd.append("sortOrder", values.order);
    return fd;
};

/**
 * FormData for PUT /Clinic/update-clinic: only what changed. `status` is sent only when
 * the admin changed it (null otherwise), so the API keeps older clinics as they are.
 */
export const updateForm = (values, clinic, status) => {
    const fd = new FormData();
    fd.append("id", clinic.id);
    CMS_LOCALES.forEach((lng) => {
        const s = SUFFIX[lng];
        appendChanged(fd, `name${s}`, values.names[lng], clinic[`name${s}`]);
        appendChanged(fd, `description${s}`, values.descriptions[lng], clinic[`description${s}`]);
        appendChanged(fd, `cardImageAlt${s}`, values.mainAlt[lng], clinic[`cardImageAlt${s}`]);
    });
    // A new country needs its city (or "") in the same request, or the API answers 400.
    const countryChanged = values.country !== (clinicCountry(clinic) ?? "");
    if (countryChanged) fd.append("countryId", values.country);
    if (countryChanged || values.city !== (clinic.cityId ?? "")) fd.append("cityId", values.city);
    const slug = values.slug.trim();
    if (slug && slug !== (clinic.slugEng || clinic.slug || "")) fd.append("slugEng", slug);
    if (values.mainFile) fd.append("clinicCardImage", values.mainFile);
    // Order of work on the API side: deletions, then imagesJson, then the new files.
    values.removedImages.forEach((name) => fd.append("deleteClinicImages", name));
    const edits = galleryEdits(values.gallery, clinicGallery(clinic));
    if (edits.length) fd.append("imagesJson", JSON.stringify(edits));
    values.newImages.forEach((file) => fd.append("clinicImages", file));
    if (values.newImages.length) fd.append("imageAlts", imageAltsJson(values.newAlts));
    const before = (clinic.services ?? []).map((s) => s.id);
    values.services.filter((id) => !before.includes(id)).forEach((id) => fd.append("clinicServiceIds", id));
    before.filter((id) => !values.services.includes(id)).forEach((id) => fd.append("deleteClinicServiceIds", id));
    if (status) fd.append("status", status);
    if (values.order && values.order !== String(clinic.sortOrder ?? "")) fd.append("sortOrder", values.order);
    return fd;
};
