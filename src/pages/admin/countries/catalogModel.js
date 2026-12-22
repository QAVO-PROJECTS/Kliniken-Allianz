import { useEffect, useSyncExternalStore } from "react";
import i18n from "../../../i18n/index.js";
import { COUNTRIES } from "../../../config/countries.js";
import { DESTINATION_SPECIALTIES } from "../../../config/specialties.js";
import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";

/**
 * Countries and specialties (Figma "04 · Ölkələr və ixtisaslar").
 *
 * The backend has no catalog API yet: the public site reads these lists from
 * config/countries.js, config/specialties.js and the translation files. The CMS
 * starts from exactly that, so what it shows is what the site shows. Edits stay
 * a draft in this browser tab until the API exists (CATALOG_API_READY).
 */
export const CATALOG_API_READY = false;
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

// ── Draft store (module level: survives moving between list and editor) ──
let state = { saved: null, draft: null, change: "" };
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const clone = (v) => structuredClone(v);

let loading = null;
const init = () => {
    if (state.saved || loading) return;
    loading = i18n.loadLanguages(CMS_LOCALES).then(() => {
        const seed = buildSeed();
        state = { saved: seed, draft: clone(seed), change: "" };
        emit();
    });
};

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
};

export const useCatalog = () => {
    useEffect(init, []);
    const snapshot = useSyncExternalStore(subscribe, () => state);
    const dirty = Boolean(snapshot.saved) && JSON.stringify(snapshot.saved) !== JSON.stringify(snapshot.draft);
    return { ...snapshot, ready: Boolean(snapshot.draft), dirty };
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
