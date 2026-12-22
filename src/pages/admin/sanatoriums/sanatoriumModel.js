import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { locationFields } from "../clinics/clinicModel.js";

/**
 * Sanatoriums on the existing API (/Sanatorium/*), shown the V2 way (Figma
 * "06 · Sanatoriyalar"). Field names are the ones the V1 forms send.
 */
export const SUFFIX = { az: "", ru: "Ru", en: "Eng", ar: "Arab" };

/** The API has three fixed room types, each a description per language. */
export const ROOM_TYPES = [
    { key: "standard", api: "standardRoomDescription", form: "StandardRoomDescription", label: "Standart otaq" },
    { key: "comfort", api: "comfortRoomDescription", form: "ComfortRoomDescription", label: "Comfort otaq" },
    { key: "vip", api: "vipRoomDescription", form: "VipRoomDescription", label: "VIP otaq" },
];

export const texts = (item, field) =>
    Object.fromEntries(CMS_LOCALES.map((lng) => [lng, item?.[`${field}${SUFFIX[lng]}`] ?? ""]));
export const emptyTexts = () => Object.fromEntries(CMS_LOCALES.map((l) => [l, ""]));
const hasText = (t) => Object.values(t).some((v) => String(v).trim());

export const readRooms = (item) =>
    Object.fromEntries(ROOM_TYPES.map((r) => [r.key, texts(item, r.api)]));
export const activeRooms = (rooms) => ROOM_TYPES.filter((r) => hasText(rooms[r.key])).map((r) => r.key);

export const readServices = (item) =>
    (item?.services ?? []).map((s) => ({ id: s.id, names: texts(s, "name"), nameAlm: s.nameAlm ?? "" }));

const serviceJson = (s) => ({
    id: s.id ?? null,
    name: s.names.az.trim(),
    nameRu: s.names.ru.trim(),
    nameEng: s.names.en.trim(),
    nameArab: s.names.ar.trim(),
    nameAlm: s.nameAlm ?? "",
});

export const validateSanatorium = (values, { isNew }) => {
    const errors = {};
    if (!values.names.az.trim()) errors.name = "Sanatoriya adını daxil edin";
    if (isNew && !values.mainFile) errors.image = "Əsas foto seçin";
    return errors;
};

export const createForm = (values) => {
    const fd = new FormData();
    CMS_LOCALES.forEach((lng) => {
        fd.append(`Name${SUFFIX[lng]}`, values.names[lng].trim());
        fd.append(`Description${SUFFIX[lng]}`, values.descriptions[lng].trim());
    });
    fd.append("NameAlm", "");
    fd.append("DescriptionAlm", "");
    // Every sanatorium is in Azerbaijan (Figma: "Ölkə: Azərbaycan (sabit)").
    Object.entries(locationFields("azerbaijan")).forEach(([k, v]) => fd.append(k, v));
    ROOM_TYPES.forEach((r) => {
        CMS_LOCALES.forEach((lng) => fd.append(`${r.form}${SUFFIX[lng]}`, values.rooms[r.key][lng].trim()));
        fd.append(`${r.form}Alm`, "");
    });
    fd.append("SanatoriumCardImage", values.mainFile);
    values.newImages.forEach((f) => fd.append("Images", f));
    values.videos.forEach((url) => fd.append("Videos", url));
    fd.append("serviceJson", JSON.stringify(values.services.map((s) => ({ ...serviceJson(s), id: undefined }))));
    return fd;
};

/**
 * Only what changed. A removed room type sends empty descriptions (V1 had no way
 * to remove one; the backend must treat "" as "clear" — listed in the backend notes).
 */
export const updateForm = (values, item) => {
    const fd = new FormData();
    fd.append("id", item.id);
    CMS_LOCALES.forEach((lng) => {
        const s = SUFFIX[lng];
        const name = values.names[lng].trim();
        const desc = values.descriptions[lng].trim();
        if (name && name !== (item[`name${s}`] ?? "")) fd.append(`Name${s}`, name);
        if (desc && desc !== (item[`description${s}`] ?? "")) fd.append(`Description${s}`, desc);
    });
    const before = readRooms(item);
    ROOM_TYPES.forEach((r) => {
        const removed = hasText(before[r.key]) && !hasText(values.rooms[r.key]);
        CMS_LOCALES.forEach((lng) => {
            const next = values.rooms[r.key][lng].trim();
            if (removed || (next && next !== before[r.key][lng])) fd.append(`${r.form}${SUFFIX[lng]}`, next);
        });
    });
    if (values.mainFile) fd.append("SanatoriumCardImage", values.mainFile);
    values.newImages.forEach((f) => fd.append("Images", f));
    values.removedImages.forEach((f) => fd.append("DeleteImageIds", f));
    const oldVideos = item.videos ?? [];
    values.videos.filter((v) => !oldVideos.includes(v)).forEach((v) => fd.append("Videos", v));
    oldVideos.filter((v) => !values.videos.includes(v)).forEach((v) => fd.append("DeleteVideoIds", v));

    const oldServices = readServices(item);
    const kept = values.services.filter((s) => s.id);
    const changed = kept.filter((s) => {
        const o = oldServices.find((x) => x.id === s.id);
        return o && CMS_LOCALES.some((l) => o.names[l] !== s.names[l]);
    });
    const added = values.services.filter((s) => !s.id);
    if (changed.length || added.length) fd.append("serviceJson", JSON.stringify([...changed, ...added].map(serviceJson)));
    oldServices.filter((o) => !kept.some((s) => s.id === o.id)).forEach((o) => fd.append("DeleteServiceIds", o.id));
    return fd;
};

/** "1 otaq əlavə edildi, 1 xidmət silindi" — what the unsaved bar says. */
export const changeSummary = (values, item) => {
    const parts = [];
    const beforeRooms = item ? activeRooms(readRooms(item)) : [];
    const nowRooms = activeRooms(values.rooms);
    const addedRooms = nowRooms.filter((r) => !beforeRooms.includes(r)).length;
    const removedRooms = beforeRooms.filter((r) => !nowRooms.includes(r)).length;
    const oldServices = item ? readServices(item) : [];
    const addedServices = values.services.filter((s) => !s.id).length;
    const removedServices = oldServices.filter((o) => !values.services.some((s) => s.id === o.id)).length;
    if (addedRooms) parts.push(`${addedRooms} otaq əlavə edildi`);
    if (removedRooms) parts.push(`${removedRooms} otaq silindi`);
    if (addedServices) parts.push(`${addedServices} xidmət əlavə edildi`);
    if (removedServices) parts.push(`${removedServices} xidmət silindi`);
    if (values.newImages.length || values.mainFile) parts.push("yeni şəkil");
    if (values.removedImages.length) parts.push(`${values.removedImages.length} şəkil silindi`);
    return parts.length ? `${parts.join(", ")} — yadda saxlanmayıb.` : "Yadda saxlanmamış dəyişikliklər var.";
};
