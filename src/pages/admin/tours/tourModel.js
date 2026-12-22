import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";

/**
 * Wellness tours on the existing API (/Tours/*), shown the V2 way (Figma
 * "07 · Sağlamlıq turizmi"). On the site these are the "Rayonlara turlar"
 * cards; sanatorium trips, the Naftalan tour and the city tour are fixed
 * sections of /services/wellness (config/tours.js), not API records.
 * Field names (and the API's own spellings: nameRU, deleteOtelds) are the V1 ones.
 */
export const SUFFIX = { az: "", ru: "Ru", en: "Eng", ar: "Arab" };
// Tour services use other suffixes.
const SERVICE_KEYS = { az: "name", ru: "nameRU", en: "nameEN", ar: "nameAR" };

export const texts = (item, field) =>
    Object.fromEntries(CMS_LOCALES.map((lng) => [lng, item?.[`${field}${SUFFIX[lng]}`] ?? ""]));
export const emptyTexts = () => Object.fromEntries(CMS_LOCALES.map((l) => [l, ""]));

export const readServices = (tour) => (tour?.services ?? []).map((s, i) => ({
    id: s.id ?? null,
    key: s.id ?? `srv-${i}`,
    names: Object.fromEntries(CMS_LOCALES.map((l) => [l, s[SERVICE_KEYS[l]] ?? ""])),
    nameAL: s.nameAL ?? "",
}));
export const readHotels = (tour) => tour?.otelIds ?? tour?.otels?.map((o) => o.id) ?? [];

/** Gallery entries come as file names or { id, url }. */
export const imageKey = (img) => img?.id ?? img;
export const imageFile = (img) => img?.url ?? img;

const serviceJson = (s) => ({
    ...(s.id ? { id: s.id } : {}),
    name: s.names.az.trim(),
    nameRU: s.names.ru.trim(),
    nameEN: s.names.en.trim(),
    nameAL: s.nameAL ?? "",
    nameAR: s.names.ar.trim(),
});

export const validateTour = (values, { isNew }) => {
    const errors = {};
    if (!values.names.az.trim()) errors.name = "Başlığı daxil edin";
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
    if (values.mainFile) fd.append("CardImage", values.mainFile);
    values.newImages.forEach((f) => fd.append("TourImages", f));
    values.hotels.forEach((id) => fd.append("otelIds", id));
    fd.append("servicesJson", JSON.stringify(values.services.map(serviceJson)));
    return fd;
};

/** Same shape as the V1 edit form: changed texts, every selected hotel, every service. */
export const updateForm = (values, tour) => {
    const fd = new FormData();
    fd.append("id", tour.id);
    CMS_LOCALES.forEach((lng) => {
        const s = SUFFIX[lng];
        const name = values.names[lng].trim();
        const desc = values.descriptions[lng].trim();
        if (name && name !== (tour[`name${s}`] ?? "")) fd.append(`Name${s}`, name);
        if (desc && desc !== (tour[`description${s}`] ?? "")) fd.append(`Description${s}`, desc);
    });
    if (values.mainFile) fd.append("CardImage", values.mainFile);
    values.newImages.forEach((f) => fd.append("TourImages", f));
    values.removedImages.forEach((key) => fd.append("DeleteTourImages", key));
    const before = readHotels(tour);
    values.hotels.forEach((id) => fd.append("otelIds", id));
    before.filter((id) => !values.hotels.includes(id)).forEach((id) => fd.append("deleteOtelds", id));
    fd.append("servicesJson", JSON.stringify(values.services.map(serviceJson)));
    readServices(tour).filter((o) => !values.services.some((s) => s.id === o.id)).forEach((o) => fd.append("deleteTourServiceIds", o.id));
    return fd;
};
