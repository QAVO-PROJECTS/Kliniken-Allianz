import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { STATUS } from "../../../components/admin/cms/Publish.jsx";
import {
    SUFFIX, appendChanged, appendText, emptyTexts, galleryEdits, galleryOf, imageAltsJson, missingAlts, slugError, texts,
} from "../../../components/admin/cms/apiForm.js";
import { recordSlug } from "../../../config/recordSlug.js";
import { TOUR_TYPE } from "../../../config/tours.js";

/**
 * Wellness tours on /Tours/* (doc Bölmə 4), shown the V2 way (Figma "07 · Sağlamlıq
 * turizmi"). Updates send only what changed ("" clears a text). A tour leads to one
 * sanatorium or one hotel (linkedSanatoriumId / linkedOtelId). Not sent: German (Alm,
 * nameAL), location* (not in the CMS design), price, cars, videos and the old hotel
 * list (otelIds), which the API keeps as they are.
 */
export { SUFFIX, texts, emptyTexts };

/** One type per tour; older tours have none (null) until it is chosen (it cannot be cleared). */
export const TOUR_TYPES = [
    { value: TOUR_TYPE.sanatoriumTrip, label: "Sanatoriya səfəri" },
    { value: TOUR_TYPE.naftalanTour, label: "Naftalan turu" },
    { value: TOUR_TYPE.cityTour, label: "Şəhər turu" },
    { value: TOUR_TYPE.regionTour, label: "Rayon turu" },
];
export const typeLabel = (type) => TOUR_TYPES.find((t) => t.value === type)?.label ?? "";

/** API: name (AZ) at most 150, description (AZ) 1000; duration 200 in every language. */
export const NAME_MAX = 150;
export const DESCRIPTION_MAX = 1000;
export const DURATION_MAX = 200;
/** Figma "Foto": the main photo and 5 gallery frames (the API takes up to 20). */
export const GALLERY_MAX = 5;

// "Daxil olanlar" items use other suffixes: nameRU, nameEN, nameAR.
const SERVICE_KEYS = { az: "name", ru: "nameRU", en: "nameEN", ar: "nameAR" };
const bySortOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);

export const readServices = (tour) => [...(tour?.services ?? [])].sort(bySortOrder).map((s, i) => ({
    id: s.id ?? null,
    key: s.id ?? `srv-${i}`,
    names: Object.fromEntries(CMS_LOCALES.map((l) => [l, s[SERVICE_KEYS[l]] ?? ""])),
}));
export const tourGallery = (tour) => galleryOf(tour, "tourImages");
/** The saved card image (V1 answers could carry a path). */
export const cardImageOf = (tour) => (tour?.cardImage ? String(tour.cardImage).split("/").pop() : "");

/** The linked record as the form keeps it: "sanatorium:<id>", "otel:<id>" or "". */
export const linkOf = (tour) =>
    (tour?.linkedSanatorium?.id ? `sanatorium:${tour.linkedSanatorium.id}` : tour?.linkedOtel?.id ? `otel:${tour.linkedOtel.id}` : "");
const linkIds = (link) => {
    const at = link.indexOf(":");
    const kind = at > 0 ? link.slice(0, at) : "";
    const id = at > 0 ? link.slice(at + 1) : "";
    return { sanatorium: kind === "sanatorium" ? id : "", otel: kind === "otel" ? id : "" };
};

/** One list row. */
export const toRow = (raw) => {
    const linked = raw.linkedSanatorium ?? raw.linkedOtel;
    return {
        raw,
        id: raw.id,
        name: raw.name || raw.nameEng || "—",
        names: texts(raw, "name"),
        slug: recordSlug(raw),
        image: cardImageOf(raw),
        type: raw.type ?? "",
        duration: raw.duration || raw.durationEng || "",
        linked: linked ? { kind: raw.linkedSanatorium ? "Sanatoriya" : "Otel", name: linked.name || linked.nameEng || "" } : null,
        status: raw.status || STATUS.PUBLISHED,
        sortOrder: raw.sortOrder ?? null,
    };
};

/**
 * Errors keyed by field; `mode` as in the clinic form ("draft" | "publish" | "keep").
 * Publishing needs the type, the main photo and every alt text (doc: create-tour).
 */
export const validateTour = (values, { isNew, mode, hasMain }) => {
    const errors = {};
    if (!values.names.az.trim()) errors.name = "Başlığı daxil edin";
    if (mode === "publish" && !values.type) errors.type = "Turun tipini seçin";
    const slug = slugError(values.slug, isNew);
    if (slug) errors.slug = slug;
    if (mode === "publish" && !hasMain) errors.image = "Əsas foto seçin";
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
    duration: "duration", durationEng: "duration", durationRu: "duration", durationArab: "duration",
    type: "type",
    slug: "slug", slugEng: "slug", slugRu: "slug", slugArab: "slug",
    linkedSanatoriumId: "link", linkedOtelId: "link",
    servicesJson: "services", deleteTourServiceIds: "services",
    cardImage: "image",
    cardImageAlt: "mainAlt", cardImageAltEng: "mainAlt", cardImageAltRu: "mainAlt", cardImageAltArab: "mainAlt",
    tourImages: "gallery", deleteTourImages: "gallery",
    imageAlts: "imageAlts", imagesJson: "imageAlts", alt: "imageAlts", altEng: "imageAlts", altRu: "imageAlts", altArab: "imageAlts",
    sortOrder: "sortOrder", status: "status",
};

/** servicesJson element of a new item: the filled languages (no id, no sortOrder: it goes to the end). */
const newServiceJson = (s) => Object.fromEntries(CMS_LOCALES
    .map((l) => [SERVICE_KEYS[l], s.names[l].trim()])
    .filter(([, v]) => v));

/**
 * servicesJson for an update: the changed languages of saved items ("" clears one; the
 * AZ name goes along unchanged, so no element reaches the API without its name), then
 * the new items. Items left out stay as they are; the removed ones go in deleteTourServiceIds.
 */
const servicesJson = (items, saved) => {
    const before = new Map((saved ?? []).map((s) => [s.id, s]));
    const changed = items.filter((s) => s.id && before.has(s.id)).map((s) => {
        const was = before.get(s.id);
        const diff = Object.fromEntries(CMS_LOCALES
            .map((l) => [SERVICE_KEYS[l], s.names[l].trim()])
            .filter(([key, v]) => v !== (was[key] ?? "")));
        return Object.keys(diff).length ? { id: s.id, name: s.names.az.trim(), ...diff } : null;
    }).filter(Boolean);
    return [...changed, ...items.filter((s) => !s.id).map(newServiceJson)];
};

/** FormData for POST /Tours/create-tour; `status`: the button pressed. */
export const createForm = (values, status) => {
    const fd = new FormData();
    CMS_LOCALES.forEach((lng) => {
        const s = SUFFIX[lng];
        appendText(fd, `name${s}`, values.names[lng]);
        appendText(fd, `description${s}`, values.descriptions[lng]);
        appendText(fd, `duration${s}`, values.durations[lng]);
        appendText(fd, `cardImageAlt${s}`, values.mainAlt[lng]);
    });
    if (values.type) fd.append("type", values.type);
    appendText(fd, "slugEng", values.slug);
    const link = linkIds(values.link);
    if (link.sanatorium) fd.append("linkedSanatoriumId", link.sanatorium);
    if (link.otel) fd.append("linkedOtelId", link.otel);
    if (values.services.length) fd.append("servicesJson", JSON.stringify(values.services.map(newServiceJson)));
    if (values.mainFile) fd.append("cardImage", values.mainFile);
    values.newImages.forEach((f) => fd.append("tourImages", f));
    if (values.newImages.length) fd.append("imageAlts", imageAltsJson(values.newAlts));
    fd.append("status", status);
    if (values.order) fd.append("sortOrder", values.order);
    return fd;
};

/** FormData for PUT /Tours/update-tour: only what changed; `status` only when changed. */
export const updateForm = (values, tour, status) => {
    const fd = new FormData();
    fd.append("id", tour.id);
    CMS_LOCALES.forEach((lng) => {
        const s = SUFFIX[lng];
        appendChanged(fd, `name${s}`, values.names[lng], tour[`name${s}`]);
        appendChanged(fd, `description${s}`, values.descriptions[lng], tour[`description${s}`]);
        appendChanged(fd, `duration${s}`, values.durations[lng], tour[`duration${s}`]);
        appendChanged(fd, `cardImageAlt${s}`, values.mainAlt[lng], tour[`cardImageAlt${s}`]);
    });
    // A chosen type can be changed, not cleared ("" is ignored by the API).
    if (values.type && values.type !== (tour.type ?? "")) fd.append("type", values.type);
    const slug = values.slug.trim();
    if (slug && slug !== (tour.slugEng || tour.slug || "")) fd.append("slugEng", slug);
    // Moving from a sanatorium to a hotel (or back) sends both: the old one as "".
    const now = linkIds(values.link);
    const before = linkIds(linkOf(tour));
    if (now.sanatorium !== before.sanatorium) fd.append("linkedSanatoriumId", now.sanatorium);
    if (now.otel !== before.otel) fd.append("linkedOtelId", now.otel);
    const services = servicesJson(values.services, tour.services);
    if (services.length) fd.append("servicesJson", JSON.stringify(services));
    (tour.services ?? []).filter((o) => !values.services.some((s) => s.id === o.id)).forEach((o) => fd.append("deleteTourServiceIds", o.id));
    if (values.mainFile) fd.append("cardImage", values.mainFile);
    values.removedImages.forEach((name) => fd.append("deleteTourImages", name));
    const edits = galleryEdits(values.gallery, tourGallery(tour));
    if (edits.length) fd.append("imagesJson", JSON.stringify(edits));
    values.newImages.forEach((f) => fd.append("tourImages", f));
    if (values.newImages.length) fd.append("imageAlts", imageAltsJson(values.newAlts));
    if (status) fd.append("status", status);
    if (values.order && values.order !== String(tour.sortOrder ?? "")) fd.append("sortOrder", values.order);
    return fd;
};
