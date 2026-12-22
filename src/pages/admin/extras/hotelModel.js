import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { locationFields } from "../clinics/clinicModel.js";

/**
 * Partner hotels on the existing API (/Otels/*). V1 sends every field on update
 * (not just the changed ones); the same shape is kept here. `raiting` (sic) and
 * the German fields stay as the API has them.
 */
export const SUFFIX = { az: "", ru: "Ru", en: "Eng", ar: "Arab" };
export const texts = (item, field) =>
    Object.fromEntries(CMS_LOCALES.map((lng) => [lng, item?.[`${field}${SUFFIX[lng]}`] ?? ""]));
export const emptyTexts = () => Object.fromEntries(CMS_LOCALES.map((l) => [l, ""]));

/** https:// only; returns an error text or "". */
export const linkError = (url) => {
    const v = url.trim();
    if (!v) return "";
    if (!/^https:\/\//i.test(v)) return "Yanlış format: keçid https:// ilə başlamalıdır";
    try { new URL(v); } catch { return "Keçid düzgün URL deyil"; }
    return "";
};

export const validateHotel = (values, { isNew }) => {
    const errors = {};
    if (!values.names.az.trim()) errors.name = "Otel adını daxil edin";
    if (!values.rating) errors.rating = "Ulduz sayını seçin";
    const link = linkError(values.link);
    if (link) errors.link = link;
    else if (values.link.trim() && !values.linkChecked) errors.linkChecked = "«Keçid yoxlanılıb» qeyd edilməlidir";
    if (isNew && !values.mainFile) errors.image = "Kart şəklini seçin";
    return errors;
};

export const hotelForm = (values, hotel) => {
    const fd = new FormData();
    if (hotel) fd.append("id", hotel.id);
    CMS_LOCALES.forEach((lng) => fd.append(`name${SUFFIX[lng]}`, values.names[lng].trim()));
    fd.append("nameAlm", hotel?.nameAlm ?? "");
    // Every hotel is in Azerbaijan today; keep an existing location as it is.
    const loc = hotel ? {
        location: hotel.location ?? "", locationRu: hotel.locationRu ?? "", locationEng: hotel.locationEng ?? "",
        locationAlm: hotel.locationAlm ?? "", locationArab: hotel.locationArab ?? "",
    } : Object.fromEntries(Object.entries(locationFields("azerbaijan")).map(([k, v]) => [k.charAt(0).toLowerCase() + k.slice(1), v]));
    Object.entries(loc).forEach(([k, v]) => fd.append(k, v));
    fd.append("raiting", Number(values.rating));
    fd.append("otelLink", values.link.trim());
    if (values.mainFile) fd.append("cardImage", values.mainFile);
    return fd;
};
