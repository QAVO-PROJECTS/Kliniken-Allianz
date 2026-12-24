import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { STATUS } from "../../../components/admin/cms/Publish.jsx";
import {
    SUFFIX, appendChanged, appendText, changedLocalized, emptyTexts, galleryEdits, galleryOf, imageAltsJson, localized, missingAlts, slugError, texts,
} from "../../../components/admin/cms/apiForm.js";
import { sanatoriumPath } from "../../../config/recordSlug.js";

/**
 * Sanatoriums on /Sanatorium/* (doc Bölmə 3), shown the V2 way (Figma "06 · Sanatoriyalar").
 * Rooms and treatment services are lists of { name*, description* } items
 * (roomsJson / serviceJson); every sanatorium is in Azerbaijan, so only cityId is
 * sent. The legacy location* text is not sent any more (the API calls it optional;
 * the site shows "Azərbaycan" when it is empty), nor German (Alm) or *RoomDescription.
 */
export { SUFFIX, texts, emptyTexts };
/** API: "Qalereyada ən çox 5 şəkil ola bilər!" */
export const GALLERY_MAX = 5;

const bySortOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
/** One room or service as the form keeps it: { id, names, descriptions } (id null = new). */
const readItems = (list) => [...(list ?? [])].sort(bySortOrder).map((x) => ({
    id: x.id, names: texts(x, "name"), descriptions: texts(x, "description"),
}));
export const readRooms = (item) => readItems(item?.rooms);
export const readServices = (item) => readItems(item?.services);
export const sanatoriumGallery = (item) => galleryOf(item, "images");

/** Room / service count of a list row (roomCount / serviceCount, else the arrays). */
export const itemCount = (raw, field) =>
    (typeof raw?.[`${field}Count`] === "number" ? raw[`${field}Count`] : (raw?.[`${field}s`] ?? []).length);

/** One list row. */
export const toRow = (raw) => ({
    raw,
    id: raw.id,
    name: raw.name || raw.nameEng || "—",
    names: texts(raw, "name"),
    city: raw.city || raw.cityEng || "",
    path: sanatoriumPath(raw),
    image: raw.sanatoriumCardImage || "",
    rooms: itemCount(raw, "room"),
    services: itemCount(raw, "service"),
    status: raw.status || STATUS.PUBLISHED,
    sortOrder: raw.sortOrder ?? null,
});

/** Errors keyed by field; `mode` as in validateClinic ("draft" | "publish" | "keep"). */
export const validateSanatorium = (values, { isNew, mode, hasMain }) => {
    const errors = {};
    if (!values.names.az.trim()) errors.name = "Sanatoriya adını daxil edin";
    if (mode === "publish" && !values.city) errors.city = "Şəhər seçin";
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
    cityId: "city",
    slug: "slug", slugEng: "slug", slugRu: "slug", slugArab: "slug",
    sanatoriumCardImage: "image",
    cardImageAlt: "mainAlt", cardImageAltEng: "mainAlt", cardImageAltRu: "mainAlt", cardImageAltArab: "mainAlt",
    images: "gallery", deleteImageIds: "gallery",
    imageAlts: "imageAlts", imagesJson: "imageAlts", alt: "imageAlts", altEng: "imageAlts", altRu: "imageAlts", altArab: "imageAlts",
    roomsJson: "rooms", deleteRoomIds: "rooms",
    serviceJson: "services", deleteServiceIds: "services",
    videos: "videos", deleteVideoIds: "videos",
    sortOrder: "sortOrder", status: "status",
};

/** roomsJson / serviceJson element of a new item: name*, description* (no id, no sortOrder: it goes to the end). */
const newItemJson = (x) => ({ ...localized("name", x.names), ...localized("description", x.descriptions) });

/**
 * roomsJson / serviceJson for an update: the changed texts of saved items ({ id, … },
 * "" clears a language), then the new items. Items left out stay as they are; the
 * removed ones go in deleteRoomIds / deleteServiceIds. The CMS list has no reordering.
 */
const itemsJson = (items, savedRaw) => {
    const before = new Map((savedRaw ?? []).map((x) => [x.id, x]));
    const changed = items.filter((x) => x.id && before.has(x.id)).map((x) => {
        const was = before.get(x.id);
        const diff = { ...changedLocalized("name", x.names, was), ...changedLocalized("description", x.descriptions, was) };
        return Object.keys(diff).length ? { id: x.id, ...diff } : null;
    }).filter(Boolean);
    return [...changed, ...items.filter((x) => !x.id).map(newItemJson)];
};

/** FormData for POST /Sanatorium/create-sanatorium; `status`: the button pressed. */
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
    if (values.mainFile) fd.append("sanatoriumCardImage", values.mainFile);
    values.newImages.forEach((f) => fd.append("images", f));
    if (values.newImages.length) fd.append("imageAlts", imageAltsJson(values.newAlts));
    values.videos.forEach((url) => fd.append("videos", url));
    if (values.rooms.length) fd.append("roomsJson", JSON.stringify(values.rooms.map(newItemJson)));
    if (values.services.length) fd.append("serviceJson", JSON.stringify(values.services.map(newItemJson)));
    fd.append("status", status);
    if (values.order) fd.append("sortOrder", values.order);
    return fd;
};

/** FormData for PUT /Sanatorium/update-sanatorium: only what changed; `status` only when changed. */
export const updateForm = (values, item, status) => {
    const fd = new FormData();
    fd.append("id", item.id);
    CMS_LOCALES.forEach((lng) => {
        const s = SUFFIX[lng];
        appendChanged(fd, `name${s}`, values.names[lng], item[`name${s}`]);
        appendChanged(fd, `description${s}`, values.descriptions[lng], item[`description${s}`]);
        appendChanged(fd, `cardImageAlt${s}`, values.mainAlt[lng], item[`cardImageAlt${s}`]);
    });
    if (values.city !== (item.cityId ?? "")) fd.append("cityId", values.city);
    const slug = values.slug.trim();
    if (slug && slug !== (item.slugEng || item.slug || "")) fd.append("slugEng", slug);
    if (values.mainFile) fd.append("sanatoriumCardImage", values.mainFile);
    values.removedImages.forEach((name) => fd.append("deleteImageIds", name));
    const edits = galleryEdits(values.gallery, sanatoriumGallery(item));
    if (edits.length) fd.append("imagesJson", JSON.stringify(edits));
    values.newImages.forEach((f) => fd.append("images", f));
    if (values.newImages.length) fd.append("imageAlts", imageAltsJson(values.newAlts));
    const oldVideos = item.videos ?? [];
    values.videos.filter((v) => !oldVideos.includes(v)).forEach((v) => fd.append("videos", v));
    oldVideos.filter((v) => !values.videos.includes(v)).forEach((v) => fd.append("deleteVideoIds", v));

    // Never the legacy *RoomDescription fields: the API says not to mix them with roomsJson.
    const rooms = itemsJson(values.rooms, item.rooms);
    if (rooms.length) fd.append("roomsJson", JSON.stringify(rooms));
    (item.rooms ?? []).filter((r) => !values.rooms.some((x) => x.id === r.id)).forEach((r) => fd.append("deleteRoomIds", r.id));
    const services = itemsJson(values.services, item.services);
    if (services.length) fd.append("serviceJson", JSON.stringify(services));
    (item.services ?? []).filter((o) => !values.services.some((x) => x.id === o.id)).forEach((o) => fd.append("deleteServiceIds", o.id));

    if (status) fd.append("status", status);
    if (values.order && values.order !== String(item.sortOrder ?? "")) fd.append("sortOrder", values.order);
    return fd;
};

/** "1 otaq əlavə edildi, 1 xidmət silindi" — what the unsaved bar says. */
export const changeSummary = (values, item) => {
    const parts = [];
    const count = (now, saved) => [now.filter((x) => !x.id).length, (saved ?? []).filter((o) => !now.some((x) => x.id === o.id)).length];
    const [addedRooms, removedRooms] = count(values.rooms, item?.rooms);
    const [addedServices, removedServices] = count(values.services, item?.services);
    if (addedRooms) parts.push(`${addedRooms} otaq əlavə edildi`);
    if (removedRooms) parts.push(`${removedRooms} otaq silindi`);
    if (addedServices) parts.push(`${addedServices} xidmət əlavə edildi`);
    if (removedServices) parts.push(`${removedServices} xidmət silindi`);
    if (values.newImages.length || values.mainFile) parts.push("yeni şəkil");
    if (values.removedImages.length) parts.push(`${values.removedImages.length} şəkil silindi`);
    return parts.length ? `${parts.join(", ")} — yadda saxlanmayıb.` : "Yadda saxlanmamış dəyişikliklər var.";
};
