import { SOCIAL_LINKS } from "../../../components/layout/contactInfo.js";
import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { createDraftStore, localeTexts } from "../../../components/admin/cms/draftStore.js";

/**
 * Site settings (Figma "13 · Ayarlar"). No backend API: metrics, SEO and
 * languages are what the site renders today (about page, <title>/<meta>,
 * i18n setup); WhatsApp message templates do not exist on the site yet (every
 * WhatsApp button opens the chat without text), so they start empty.
 */
export const SETTINGS_API_READY = false;
export const BLOCKED_REASON = "Yadda saxlama backend-də endpoint əlavə olunandan sonra aktiv olacaq.";
const empty = () => Object.fromEntries(CMS_LOCALES.map((l) => [l, ""]));
const withSuffix = (texts, suffix) => Object.fromEntries(Object.entries(texts).map(([l, v]) => [l, v ? `${v}${suffix}` : ""]));

export const TABS = [
    { key: "metrics", label: "Göstəricilər", lead: "Təsdiqlənmiş göstəricilər · mənbəsiz rəqəm dərc olunmur" },
    { key: "whatsapp", label: "WhatsApp mesajları", lead: "Səhifəyə görə hazır mesaj şablonları · nömrə Əlaqə səhifəsindən" },
    { key: "seo", label: "SEO", lead: "Route üzrə meta məlumatlar · hreflang AZ/RU/EN/AR" },
    { key: "translations", label: "Tərcümələr", lead: "AZ əsas dil · RU / EN / AR · AR sağdan sola (RTL)" },
];

// Home <title>/<meta> live in index.html (Azerbaijani only).
const HOME_DESCRIPTION = "Kliniken Allianz Almaniya və digər ölkələrin aparıcı klinika və sanatoriyalarında müalicəni təşkil edir: həkim seçimi, viza, səyahət və yerləşmə.";

const buildSeed = () => ({
    metrics: [
        { key: "countries", label: localeTexts("aboutV2.metrics.countries"), source: "Ölkələr və ixtisaslar modulu", auto: "countries", show: true },
        { key: "hospitals", label: localeTexts("aboutV2.metrics.hospitals"), source: "Klinikalar modulu", auto: "hospitals", show: true },
        { key: "sanatoriums", label: localeTexts("aboutV2.metrics.sanatoriums"), source: "Sanatoriyalar modulu", auto: "sanatoriums", show: true },
        { key: "languages", label: localeTexts("aboutV2.metrics.languages"), source: "Tərcümələr ayarı", auto: "languages", show: true },
    ].map((m) => ({ ...m, checkedAt: "" })),
    whatsapp: {
        number: `+${SOCIAL_LINKS.whatsapp.replace(/\D/g, "").replace(/^(\d{3})(\d{2})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3 $4 $5")}`,
        templates: [
            { key: "general", title: "Ümumi (WhatsApp düyməsi)", scope: "Bütün səhifələr · fallback" },
            { key: "germany", title: "Almaniyada müalicə", scope: "/az/destinations/germany" },
            { key: "turkey", title: "Türkiyədə müalicə", scope: "/az/destinations/turkey" },
            { key: "azerbaijan", title: "Azərbaycanda müalicə", scope: "/az/destinations/azerbaijan" },
            { key: "wellness", title: "Sağlamlıq turizmi və istirahət", scope: "/az/services/wellness" },
            { key: "clinic", title: "Klinika detalı", scope: "{klinika} dəyişəni ilə" },
            { key: "sanatorium", title: "Sanatoriya detalı", scope: "{sanatoriya} dəyişəni ilə" },
            { key: "blog", title: "Bloq məqaləsi", scope: "{məqalə} dəyişəni ilə" },
        ].map((t) => ({ ...t, message: empty() })),
    },
    seo: [
        { key: "home", path: "/az", name: "Əsas səhifə", title: Object.fromEntries(CMS_LOCALES.map((l) => [l, "Kliniken Allianz"])), description: { ...empty(), az: HOME_DESCRIPTION }, index: true },
        { key: "about", path: "/az/about", name: "Haqqımızda", title: withSuffix(localeTexts("aboutV2.metaTitle"), " | Kliniken Allianz"), description: localeTexts("homeV2.hero.title"), index: true },
        { key: "contact", path: "/az/contact", name: "Əlaqə", title: withSuffix(localeTexts("nav.contact"), " | Kliniken Allianz"), description: localeTexts("contactV2.intro"), index: true },
        { key: "privacy", path: "/az/privacy-policy", name: "Məxfilik siyasəti", title: withSuffix(localeTexts("footer.privacy"), " | Kliniken Allianz"), description: localeTexts("privacyV2.metaDescription"), index: true },
        { key: "admin", path: "/admin/*", name: "CMS", title: empty(), description: empty(), index: false, locked: true },
    ],
    languages: [
        { key: "az", name: "Azərbaycan dili (AZ)", dir: "ltr", active: true, base: true },
        { key: "ru", name: "Русский (RU)", dir: "ltr", active: true },
        { key: "en", name: "English (EN)", dir: "ltr", active: true },
        { key: "ar", name: "العربية (AR)", dir: "rtl", active: true },
    ],
    // getLocalizedText: the missing language falls back to English, then Azerbaijani.
    fallback: "en",
});

export const { store: settings, useStore: useSettings } = createDraftStore(buildSeed);

export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
