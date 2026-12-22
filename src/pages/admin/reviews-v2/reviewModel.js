import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { reviewCountry, reviewSpecialty } from "../../public/Reviews/reviewFilters.js";

/**
 * Reviews on the existing API (/CustomerView/*), shown the V2 way (Figma "11 ·
 * Rəylər"). The API has the display name, the patient's own country (one text),
 * the review text per language, a profile photo and a rating that V1 always set
 * to 5 (the site never shows it). Treatment country, specialty, type (video) and
 * status are not in the API yet (see pages/public/Reviews/reviewFilters.js).
 * V1 sends every field on update; the same shape is kept.
 */
export const SUFFIX = { az: "", ru: "Ru", en: "Eng", ar: "Arab" };
export const texts = (item) =>
    Object.fromEntries(CMS_LOCALES.map((lng) => [lng, item?.[`reviewText${SUFFIX[lng]}`] ?? ""]));
export const emptyTexts = () => Object.fromEntries(CMS_LOCALES.map((l) => [l, ""]));
export { reviewCountry, reviewSpecialty };

export const validateReview = (values) => {
    const errors = {};
    if (!values.name.trim()) errors.name = "Göstərilən adı daxil edin";
    if (!values.texts.az.trim()) errors.text = "Rəy mətnini daxil edin";
    if (!values.consent) errors.consent = "Pasiyentin yazılı razılığını təsdiqləyin";
    if (!values.sourceChecked) errors.source = "Mənbənin yoxlanıldığını təsdiqləyin";
    return errors;
};

export const reviewForm = (values, review) => {
    const fd = new FormData();
    if (review) fd.append("id", review.id);
    fd.append("customerName", values.name.trim());
    CMS_LOCALES.forEach((lng) => fd.append(`reviewText${SUFFIX[lng]}`, values.texts[lng].trim()));
    fd.append("reviewTextAlm", review?.reviewTextAlm ?? "");
    fd.append("country", values.patientCountry.trim());
    fd.append("rating", review?.rating ?? 5);
    if (values.photo) fd.append("profilImage", values.photo);
    return fd;
};
