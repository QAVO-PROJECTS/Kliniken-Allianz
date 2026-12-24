import { CMS_LOCALES } from "./locales.js";

/**
 * Shared pieces of the CMS forms that write form-data to the API (doc §3):
 * per-language fields with suffixes, partial updates ("" clears), slugs and
 * galleries with alt text (galleryItems[], imageAlts, imagesJson).
 */

/** API field suffix per CMS language. German (Alm) is not used by V2 and never sent. */
export const SUFFIX = { az: "", ru: "Ru", en: "Eng", ar: "Arab" };

/** API: "Slug yalnız kiçik latın hərfləri, rəqəm və tək defisdən ibarət ola bilər!" */
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SLUG_ERROR = "Slug məcburidir (kiçik hərf, tire ilə)";

export const emptyTexts = () => Object.fromEntries(CMS_LOCALES.map((l) => [l, ""]));

/** { az, ru, en, ar } of a record's field (null → ""). */
export const texts = (record, field) =>
    Object.fromEntries(CMS_LOCALES.map((lng) => [lng, record?.[`${field}${SUFFIX[lng]}`] ?? ""]));

/** { field, fieldEng, … } with the filled languages only: for new records and items. */
export const localized = (field, values) =>
    Object.fromEntries(CMS_LOCALES.map((lng) => [`${field}${SUFFIX[lng]}`, (values?.[lng] ?? "").trim()]).filter(([, v]) => v));

/** The languages whose text changed against `before` (a record), "" for a cleared one. */
export const changedLocalized = (field, values, before) =>
    Object.fromEntries(CMS_LOCALES
        .map((lng) => [`${field}${SUFFIX[lng]}`, (values?.[lng] ?? "").trim()])
        .filter(([key, v]) => v !== (before?.[key] ?? "")));

export const appendText = (fd, key, value) => {
    const v = (value ?? "").trim();
    if (v) fd.append(key, v);
};

/** Partial update: a changed value is sent, a cleared one as "" (the API clears it). */
export const appendChanged = (fd, key, value, before) => {
    const v = (value ?? "").trim();
    if (v !== (before ?? "")) fd.append(key, v);
};

/** Slug check for a form: empty is fine for a new record (the API makes one from the name). */
export const slugError = (slug, isNew) => {
    const s = slug.trim();
    return (s ? !SLUG_RE.test(s) : !isNew) ? SLUG_ERROR : "";
};

/**
 * The saved gallery in its order: galleryItems[] (id, file name, alt*), or the
 * bare file names of an older answer (`namesField`, e.g. "clinicImages").
 */
export const galleryOf = (record, namesField) => {
    const items = Array.isArray(record?.galleryItems)
        ? [...record.galleryItems].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        : (record?.[namesField] ?? []).map((name) => ({ id: null, name }));
    return items.map((item) => ({ id: item.id ?? null, name: item.name, alt: texts(item, "alt") }));
};

const ALT_FIELD = Object.fromEntries(CMS_LOCALES.map((lng) => [lng, `alt${SUFFIX[lng]}`]));

/** imageAlts for the new files, in their order: [{ alt, altEng, … }] (filled languages only). */
export const imageAltsJson = (alts) => JSON.stringify(alts.map((a) => localized("alt", a)));

/**
 * imagesJson for the saved images that stay: changed alt texts, and the full order
 * (sortOrder 1…n) when they were moved. Deleted ones go in the delete field.
 */
export const galleryEdits = (kept, original) => {
    const keyOf = (g) => g.id ?? g.name;
    const before = new Map(original.map((g) => [keyOf(g), g]));
    const keptKeys = kept.map(keyOf);
    const reordered = keptKeys.join("|") !== original.map(keyOf).filter((k) => keptKeys.includes(k)).join("|");
    return kept.map((item, i) => {
        const entry = item.id ? { id: item.id } : { name: item.name };
        const was = before.get(keyOf(item));
        CMS_LOCALES.forEach((lng) => {
            const v = item.alt[lng].trim();
            if (v !== (was?.alt[lng] ?? "")) entry[ALT_FIELD[lng]] = v;
        });
        if (reordered) entry.sortOrder = i + 1;
        return Object.keys(entry).length > 1 ? entry : null;
    }).filter(Boolean);
};

/**
 * Images whose az alt text is empty: { "main": true, "old:0": true, "new:1": true }.
 * `values` carries mainAlt, gallery[] (with alt) and newAlts[] (the MediaField keys).
 */
export const missingAlts = (values, hasMain) => {
    const out = {};
    if (hasMain && !values.mainAlt.az.trim()) out.main = true;
    values.gallery.forEach((g, i) => { if (!g.alt.az.trim()) out[`old:${i}`] = true; });
    values.newAlts.forEach((a, i) => { if (!a.az.trim()) out[`new:${i}`] = true; });
    return out;
};

/** Row messages for MediaField's alt fields, from the form's errors (mainAlt, imageAlts). */
export const altFieldErrors = (errors, values) => {
    const out = {};
    if (errors.mainAlt) out.main = errors.mainAlt;
    if (errors.imageAlts) Object.keys(missingAlts(values, false)).forEach((k) => { out[k] = "Alt mətni yazın"; });
    return out;
};

/** MediaField's alt onChange for a form that keeps mainAlt, gallery[].alt and newAlts[]. */
export const altPatch = (values, key, lng, value) => {
    if (key === "main") return { mainAlt: { ...values.mainAlt, [lng]: value } };
    const [kind, index] = key.split(":");
    const i = Number(index);
    if (kind === "old") return { gallery: values.gallery.map((g, j) => (j === i ? { ...g, alt: { ...g.alt, [lng]: value } } : g)) };
    return { newAlts: values.newAlts.map((a, j) => (j === i ? { ...a, [lng]: value } : a)) };
};
