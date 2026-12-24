import { useEffect, useSyncExternalStore } from "react";
import { useGetCatalogCountriesQuery } from "../../../api/userApi.js";
import { parseApiError } from "../../../api/apiError.js";
import i18n from "../../../i18n/index.js";
import { COUNTRIES } from "../../../config/countries.js";
import { DESTINATION_SPECIALTIES } from "../../../config/specialties.js";
import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";

/**
 * Countries and specialties (Figma "04 · Ölkələr və ixtisaslar") on the Catalog API
 * (doc Bölmə 2): GET /Catalog/get-countries fills the list and the editor, and the
 * unsaved bar's "Yadda saxla" sends every change at once (PUT /Catalog/update-countries
 * with { countries: draft }, the same shape). Edits stay a draft in this tab until then.
 * buildSeed() below is the site's static catalog: the backend was seeded with it, and
 * its order is the design's IA v1.0 order that "İlkin sıranı bərpa et" goes back to.
 */
export const CATALOG_API_READY = true;
export const BLOCKED_REASON = "Yadda saxlama backend-də endpoint əlavə olunandan sonra aktiv olacaq.";

const COUNTRY_ORDER = ["germany", "turkey", "azerbaijan"];
const kebab = (key) => key.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const texts = (key) => Object.fromEntries(CMS_LOCALES.map((lng) => [lng, i18n.exists(key, { lng }) ? i18n.t(key, { lng }) : ""]));

const specialty = (key, extra = {}) => ({
    id: key,
    slug: kebab(key),
    names: texts(`specialties.${key}`),
    active: true,
    ...extra,
});

/** The catalog exactly as the public site renders it today. */
export const buildSeed = () =>
    COUNTRY_ORDER.map((key) => {
        const config = DESTINATION_SPECIALTIES[key] ?? { cards: [] };
        const main = [
            ...(config.featured
                ? [specialty(config.featured.key, { names: texts(`destinationsV2.featured.${config.featured.key}.eyebrow`), note: "Sanatoriyalar keçidi", kind: "link" })]
                : []),
            ...config.cards.map((k) => specialty(k)),
        ];
        return {
            key,
            slug: COUNTRIES.find((c) => c.key === key)?.to?.split("/").pop() || key,
            active: true,
            names: texts(`nav.${key}`),
            descriptions: texts(`destinationsV2.country.${key}.kicker`),
            main,
            // Azerbaijan's "Digər" card opens a separate group; null elsewhere.
            other: config.other ? config.other.map((k) => specialty(k)) : null,
            otherGroup: config.other ? { names: texts("destinationsV2.other.title"), active: true } : null,
        };
    });

/** The API answer with every language present ("" for an empty one). */
const fourTexts = (value) => Object.fromEntries(CMS_LOCALES.map((lng) => [lng, value?.[lng] ?? ""]));
const toItem = (item) => ({ ...item, names: fourTexts(item.names) });
export const normalizeCatalog = (list) => list.map((country) => ({
    ...country,
    slug: country.slug ?? "",
    active: Boolean(country.active),
    names: fourTexts(country.names),
    descriptions: fourTexts(country.descriptions),
    main: (country.main ?? []).map(toItem),
    other: Array.isArray(country.other) ? country.other.map(toItem) : null,
    otherGroup: country.otherGroup ? { ...country.otherGroup, names: fourTexts(country.otherGroup.names), active: Boolean(country.otherGroup.active) } : null,
}));

// ── Draft store (module level: survives moving between list and editor) ──
let state = { saved: null, draft: null, change: "" };
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const clone = (v) => structuredClone(v);
const isDirty = (s) => Boolean(s.saved) && JSON.stringify(s.saved) !== JSON.stringify(s.draft);

export const catalog = {
    /** Applies `fn(draft)` → new draft; `change` is the sentence the unsaved bar shows. */
    update(fn, change) {
        state = { ...state, draft: fn(clone(state.draft)), change };
        emit();
    },
    reset() {
        state = { ...state, draft: clone(state.saved), change: "" };
        emit();
    },
    /** After a successful save the draft becomes the saved version. */
    commit() {
        state = { ...state, saved: clone(state.draft), change: "" };
        emit();
    },
    /** Server data (a GET, or the save answer with real ids for new items) becomes saved and draft. */
    replace(list) {
        const data = normalizeCatalog(list);
        state = { saved: data, draft: clone(data), change: "" };
        emit();
    },
    /** A fresh GET is taken only while there are no unsaved edits (they are not thrown away). */
    load(list) {
        if (state.saved && isDirty(state)) return;
        catalog.replace(list);
    },
};

export const useCatalog = () => {
    const query = useGetCatalogCountriesQuery();
    const list = query.data?.data;
    useEffect(() => { if (Array.isArray(list)) catalog.load(list); }, [list]);
    const snapshot = useSyncExternalStore(subscribe, () => state);
    return {
        ...snapshot,
        ready: Boolean(snapshot.draft),
        dirty: isDirty(snapshot),
        // The first load failed: nothing to show yet.
        failed: query.isError && !snapshot.draft,
        retrying: query.isFetching,
        refetch: query.refetch,
    };
};

// ── Helpers ──
/** Lets long paths wrap after a slash instead of mid-word. */
export const breakable = (text) => String(text).replace(/\//g, "/\u200B");
export const pad2 = (n) => String(n).padStart(2, "0");
export const countryPath = (country) => `/az/destinations/${country.slug}`;
export const specialtyCount = (country) =>
    country.other ? `${country.main.length} əsas + Digər (${country.other.length})` : `${country.main.length} ixtisas`;

const AZ_LATIN = { ə: "e", ı: "i", ö: "o", ü: "u", ş: "s", ç: "c", ğ: "g" };
/** "Saç əkimi" → "sac-ekimi" */
export const slugify = (text) =>
    String(text).toLocaleLowerCase("az").replace(/[əıöüşçğ]/g, (c) => AZ_LATIN[c])
        .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const norm = (s) => String(s ?? "").trim().toLocaleLowerCase("az");

/**
 * Required fields, slug format, and no duplicate category inside the country
 * (main list and "Digər" group together): the design's "təkrarlanan kateqoriya".
 */
export const validateSpecialty = (country, value, selfId) => {
    const errors = {};
    const lists = [["main", "Əsas siyahıda"], ["other", "Digər qrupunda"]];
    const name = norm(value.names.az);
    if (!name) errors.name = "İxtisas adını daxil edin.";
    if (!value.slug.trim()) errors.slug = "Slug daxil edin.";
    else if (!SLUG_PATTERN.test(value.slug)) errors.slug = "Yalnız kiçik latın hərfləri, rəqəm və tire istifadə edin.";
    for (const [key, where] of lists) {
        (country[key] ?? []).forEach((item, i) => {
            if (item.id === selfId) return;
            if (!errors.name && name && norm(item.names.az) === name) {
                errors.name = `Bu ixtisas ${where} artıq var (${pad2(i + 1)}). Təkrarlanan (köhnə) kateqoriya yaradıla bilməz.`;
            }
            if (!errors.slug && item.slug === value.slug.trim()) errors.slug = "Bu slug artıq istifadə olunur.";
        });
    }
    return errors;
};

/** The design's IA v1.0 order of a list (the site's static catalog; the backend was seeded with it). */
export const iaOrder = (countryKey, listKey) => {
    const config = DESTINATION_SPECIALTIES[countryKey];
    if (!config) return [];
    return listKey === "other" ? [...(config.other ?? [])] : [...(config.featured ? [config.featured.key] : []), ...config.cards];
};

/** The list's IA items are not in the IA order (items added later are left out of the check). */
export const differsFromIa = (countryKey, listKey, items = []) => {
    const ia = iaOrder(countryKey, listKey);
    const ids = (items ?? []).map((s) => s.id).filter((x) => ia.includes(x));
    return ids.join() !== ia.filter((x) => ids.includes(x)).join();
};

/** The first thing that keeps the draft from being saved, as a sentence ("" = none). */
export const catalogProblem = (draft) => {
    for (const country of draft) {
        const name = country.names.az.trim() || country.key;
        if (!country.names.az.trim()) return `${country.key}: ölkə adını daxil edin.`;
        if (!SLUG_PATTERN.test(country.slug)) return `${name}: slug yalnız kiçik latın hərfləri, rəqəm və tire ola bilər.`;
        if (draft.some((c) => c.key !== country.key && c.slug === country.slug)) return `${name}: bu slug başqa ölkədə istifadə olunur.`;
        if (country.otherGroup && !country.otherGroup.names.az.trim()) return `${name}: «Digər» qrupunun adını daxil edin.`;
    }
    return "";
};

/**
 * A failed save as one text. Field names start with the country key and may point at a row
 * ("germany.main[2].names"), so each message says which country and specialty it is about.
 */
export const catalogErrorText = (error, draft = []) => {
    const parsed = parseApiError(error);
    const entries = Object.entries(parsed.fieldErrors ?? {});
    if (!entries.length) return parsed.message || "Yadda saxlamaq alınmadı. Yenidən cəhd edin.";
    return entries.map(([field, message]) => {
        const [countryKey, rest = ""] = field.split(/\.(.*)/s);
        const country = draft.find((c) => c.key === countryKey);
        if (!country) return message;
        const row = /^(main|other)\[(\d+)\]/.exec(rest);
        const item = row ? country[row[1]]?.[Number(row[2])] : null;
        return `${country.names.az || countryKey}${item ? ` · ${item.names.az}` : ""}: ${message}`;
    }).join(" ");
};
