import { CONTACT, SOCIAL_LINKS } from "../../../components/layout/contactInfo.js";
import { ABOUT } from "../../../config/about.js";
import { PRIVACY } from "../../../config/privacy.js";
import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { createDraftStore, localeTexts } from "../../../components/admin/cms/draftStore.js";

/**
 * Static pages (Figma "12 · Səhifələr"). No backend API: the public pages read
 * translations and config (about.js, privacy.js, contactInfo.js). The CMS starts
 * from that; edits stay a draft until the API exists (PAGES_API_READY).
 */
export const PAGES_API_READY = false;
export const BLOCKED_REASON = "Yadda saxlama backend-də endpoint əlavə olunandan sonra aktiv olacaq.";

const allLocales = (value) => Object.fromEntries(CMS_LOCALES.map((l) => [l, typeof value === "string" ? value : value?.[l] ?? ""]));
const empty = () => allLocales("");

// Home sections in the fixed IA order; `module` is the CMS section that owns the content.
const HOME_SECTIONS = [
    { key: "hero", title: "Hero", note: "#hero · CMS mətn + media" },
    { key: "network", title: "İstiqamətlər", note: "#istiqametler · Ölkələr modulundan", module: "/admin/countries" },
    { key: "journey", title: "Necə işləyirik", note: "#prosess · Proseslər modulundan", module: "/admin/processes" },
    { key: "services", title: "Xidmətlərimiz", note: "#xidmetler · 4 xidmət kartı", module: "/admin/additional-services" },
    { key: "hospitals", title: "Tərəfdaş xəstəxanalar", note: "#xestexanalar · Klinikalar modulundan", module: "/admin/clinics" },
    { key: "reviews", title: "Rəylər", note: "#reyler · Yalnız təsdiqli rəylər", module: "/admin/reviews" },
    { key: "blog", title: "Bloq", note: "#bloq · Son məqalələr", module: "/admin/blog" },
    { key: "contactBand", title: "Əlaqə", note: "#elaqe · Əlaqə səhifəsindən", module: "/admin/pages/contact" },
];

export const PAGES = [
    { key: "home", title: "Əsas səhifə", path: "/az", structure: "8 bölmə · sabit sıra" },
    { key: "about", title: "Haqqımızda", path: "/az/about", structure: "Giriş + 3 bölmə" },
    { key: "contact", title: "Əlaqə", path: "/az/contact", structure: "Kontakt + forma + xəritə" },
    { key: "privacy", title: "Məxfilik siyasəti", path: "/az/privacy-policy", structure: "3 hüquqi bölmə" },
];

const buildSeed = () => ({
    home: {
        titles: localeTexts("nav.home"),
        sections: HOME_SECTIONS.map((s) => ({ ...s, active: true })),
        hero: {
            tag: localeTexts("homeV2.hero.tag"),
            title: localeTexts("homeV2.hero.title"),
            lead: localeTexts("homeV2.hero.lead"),
            cta: localeTexts("homeV2.common.whatsappCta"),
        },
    },
    about: {
        titles: localeTexts("nav.about"),
        // The about hero repeats the home hero title as its lead (AboutPage).
        lead: localeTexts("homeV2.hero.title"),
        sections: [
            { key: "mission", title: localeTexts("aboutV2.mission.title"), text: localeTexts("footer.tagline") },
            {
                key: "principles",
                title: localeTexts("aboutV2.principles.title"),
                text: allLocales(""),
                items: ABOUT.principles.map((k) => localeTexts(`aboutUs.section2.cards.${k}.title`)),
            },
            { key: "team", title: localeTexts("aboutV2.team.title"), text: allLocales("") },
        ],
    },
    contact: {
        titles: localeTexts("nav.contact"),
        phone: CONTACT.phoneDisplay,
        whatsapp: `+${SOCIAL_LINKS.whatsapp.replace(/\D/g, "").replace(/^(\d{3})(\d{2})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3 $4 $5")}`,
        email: CONTACT.email,
        address: allLocales(CONTACT.address),
        hours: CONTACT.hours,
        mapEmbed: CONTACT.mapEmbed,
    },
    privacy: {
        titles: localeTexts("footer.privacy"),
        effectiveDate: PRIVACY.effectiveDate ?? "",
        sections: PRIVACY.sections.map((s) => ({
            key: s.key,
            title: localeTexts(`privacyV2.sections.${s.key}.title`),
            text: s.paragraphs ? Object.fromEntries(CMS_LOCALES.map((l) => [l, (s.paragraphs[l] ?? []).join("\n\n")])) : empty(),
        })),
        legalChecked: false,
    },
});

export const { store: pages, useStore: usePages } = createDraftStore(buildSeed);

// ── Validation (contact page) ──
export const PHONE_RE = /^\+994 \d{2} \d{3} \d{2} \d{2}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const contactErrors = (c) => {
    const e = {};
    if (!PHONE_RE.test(c.phone.trim())) e.phone = "Nömrə tam deyil — format: +994 XX XXX XX XX";
    if (!PHONE_RE.test(c.whatsapp.trim())) e.whatsapp = "Nömrə tam deyil — format: +994 XX XXX XX XX";
    if (!EMAIL_RE.test(c.email.trim())) e.email = "E-poçt formatı səhvdir (məs. ad@domen.com)";
    if (c.mapEmbed.trim() && !/^https:\/\/www\.google\.com\/maps\/embed\?/.test(c.mapEmbed.trim())) e.map = "Google Maps «Embed» linki olmalıdır (https://www.google.com/maps/embed?…)";
    return e;
};
