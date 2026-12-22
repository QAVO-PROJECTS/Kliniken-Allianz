import i18n from "../../../i18n/index.js";
import { COUNTRIES, clinicCountry, clinicPath } from "../../../config/countries.js";
import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";

/**
 * Clinics on the existing API (/Clinic/*), shown the V2 way (Figma "05 · Klinikalar").
 * Text fields come per language with suffixes; the API also has German (Alm)
 * fields, which the V2 site does not use: they are kept as they are.
 */
export const SUFFIX = { az: "", ru: "Ru", en: "Eng", ar: "Arab" };
export const COUNTRY_KEYS = COUNTRIES.map((c) => c.key);

// German country names for the API's LocationAlm field.
const DE_NAMES = { germany: "Deutschland", turkey: "Türkei", azerbaijan: "Aserbaidschan" };

export const countryName = (key, lng = "az") => (key ? i18n.t(`nav.${key}`, { lng }) : "");

/** Location fields for a country, every language (what clinicCountry() reads back). */
export const locationFields = (key) => ({
    Location: countryName(key, "az"),
    LocationRu: countryName(key, "ru"),
    LocationEng: countryName(key, "en"),
    LocationArab: countryName(key, "ar"),
    LocationAlm: DE_NAMES[key] ?? countryName(key, "en"),
});

export const texts = (clinic, field) =>
    Object.fromEntries(CMS_LOCALES.map((lng) => [lng, clinic?.[`${field}${SUFFIX[lng]}`] ?? ""]));

/** One list row. */
export const toRow = (raw) => ({
    raw,
    id: raw.id,
    name: raw.name || raw.nameEng || "—",
    names: texts(raw, "name"),
    country: clinicCountry(raw),
    location: raw.location || raw.locationEng || "",
    path: clinicPath(raw),
    image: raw.clinicCardImage || "",
    services: Array.isArray(raw.services) ? raw.services.length : null,
});

/** Errors keyed by field; `isNew` also requires the main image (the API needs one). */
export const validateClinic = (values, { isNew }) => {
    const errors = {};
    if (!values.country) errors.country = "Ölkə seçin";
    if (!values.names.az.trim()) errors.name = "Klinika adını daxil edin";
    if (isNew && !values.mainFile) errors.image = "Əsas foto seçin";
    if (!values.services.length) errors.services = "Ən azı bir xidmət seçin";
    return errors;
};

/** FormData for POST /Clinic/create-clinic (field names as the V1 form sends them). */
export const createForm = (values) => {
    const fd = new FormData();
    CMS_LOCALES.forEach((lng) => {
        fd.append(`Name${SUFFIX[lng]}`, values.names[lng].trim());
        fd.append(`Description${SUFFIX[lng]}`, values.descriptions[lng].trim());
    });
    fd.append("NameAlm", "");
    fd.append("DescriptionAlm", "");
    Object.entries(locationFields(values.country)).forEach(([k, v]) => fd.append(k, v));
    fd.append("ClinicCardImage", values.mainFile);
    values.newImages.forEach((file) => fd.append("ClinicImages", file));
    values.services.forEach((id) => fd.append("ClinicServiceIds", id));
    return fd;
};

/**
 * FormData for PUT /Clinic/update-clinic: only what changed. The API keeps a
 * field when it is absent, so text can be changed but not emptied (same as V1).
 */
export const updateForm = (values, clinic) => {
    const fd = new FormData();
    fd.append("id", clinic.id);
    CMS_LOCALES.forEach((lng) => {
        const s = SUFFIX[lng];
        const name = values.names[lng].trim();
        const desc = values.descriptions[lng].trim();
        if (name && name !== (clinic[`name${s}`] ?? "")) fd.append(`name${s}`, name);
        if (desc && desc !== (clinic[`description${s}`] ?? "")) fd.append(`description${s}`, desc);
    });
    if (values.country && values.country !== clinicCountry(clinic)) {
        Object.entries(locationFields(values.country)).forEach(([k, v]) => fd.append(k, v));
    }
    if (values.mainFile) fd.append("clinicCardImage", values.mainFile);
    values.newImages.forEach((file) => fd.append("clinicImages", file));
    values.removedImages.forEach((name) => fd.append("DeleteClinicImages", name));
    const before = (clinic.services ?? []).map((s) => s.id);
    values.services.filter((id) => !before.includes(id)).forEach((id) => fd.append("ClinicServiceIds", id));
    before.filter((id) => !values.services.includes(id)).forEach((id) => fd.append("DeleteClinicServiceIds", id));
    return fd;
};
