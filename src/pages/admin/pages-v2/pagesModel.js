import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { createDraftStore } from "../../../components/admin/cms/draftStore.js";
import { STATUS } from "../../../components/admin/cms/Publish.jsx";
import { SUFFIX, localized, texts } from "../../../components/admin/cms/apiForm.js";

/**
 * Static pages (Figma "12 · Səhifələr") on /Page/* and /ContactInfo/* (doc Bölmə 6).
 * Every page has its own draft, filled from get-page-by-key (the contact page also from
 * get-contact-info) and replaced with the response after each save. The drafts are
 * module-level: unsaved edits survive a visit to another CMS screen.
 *
 * On the server a page draft is a separate copy: "Qaralama kimi saxla" (status=Draft)
 * keeps the published version on the site, "Dərc et" (Published) publishes the draft
 * with the new edits, discardDraft brings the published version back. The status is
 * always sent: without it update-page and update-contact-info publish.
 */
export const PAGES_API_READY = true;

// Home sections in the fixed IA order; `module` is the CMS section that owns the content.
// The API's journeyStep1…4 (the "Necə işləyirik" steps) are not in this list (doc Bölmə 6).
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

/** The list's "Struktur": the section count of about and privacy comes from the API. */
export const structureText = (key, sectionCount) => {
    if (sectionCount == null) return PAGES.find((p) => p.key === key)?.structure ?? "";
    if (key === "about") return `Giriş + ${sectionCount} bölmə`;
    if (key === "privacy") return `${sectionCount} hüquqi bölmə`;
    return PAGES.find((p) => p.key === key)?.structure ?? "";
};

const stores = Object.fromEntries(PAGES.map((p) => [p.key, createDraftStore(() => null)]));
/** { store, useStore } of one page's draft (no seed: the editor waits for the API). */
export const pageStore = (key) => stores[key];

/** API home title limit for a new or changed title (the saved 76–82 character titles stay valid). */
export const HOME_TITLE_MAX = 70;

const pad = (n) => String(n).padStart(2, "0");
/** dd.mm.yyyy of an API date (UTC), in the browser's time zone; "" without one. */
export const formatDay = (iso) => {
    const d = iso ? new Date(iso) : null;
    return d && !Number.isNaN(d.getTime()) ? `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}` : "";
};

// ── Section bodies: the API keeps HTML, the drawer edits plain text ──
const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** HTML body → the drawer's text: paragraphs split by a blank line, list items one per line. */
export const bodyText = (html) => {
    if (!html || typeof DOMParser === "undefined") return "";
    const doc = new DOMParser().parseFromString(String(html), "text/html");
    const lines = (el) => {
        el.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
        return el.textContent.replace(/\u00a0/g, " ").trim();
    };
    return [...doc.body.childNodes].map((node) => {
        if (node.nodeType === Node.TEXT_NODE) return node.textContent.trim();
        if (node.nodeType !== Node.ELEMENT_NODE) return "";
        if (node.tagName === "UL" || node.tagName === "OL") return [...node.querySelectorAll("li")].map(lines).filter(Boolean).join("\n");
        return lines(node);
    }).filter(Boolean).join("\n\n");
};

/**
 * The drawer's text → HTML for body* (doc: "a\n\nb" stays one line on the site):
 * a <p> per paragraph with <br> for a single line break, or for a list section
 * (principles) one <li> per line. & < > are escaped.
 */
export const bodyHtml = (text, list = false) => {
    const t = String(text ?? "").replace(/\r/g, "").trim();
    if (!t) return "";
    if (list) return `<ul>${t.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ul>`;
    return t.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${escapeHtml(p).replace(/\s*\n\s*/g, "<br>")}</p>`).join("");
};

/** "994502164292" or "+994502164292" → "+994 50 216 42 92" (the form's format); other numbers stay as they are. */
export const formatPhone = (value) => {
    const raw = String(value ?? "").trim();
    const digits = raw.replace(/\D/g, "");
    return /^994\d{9}$/.test(digits) ? `+${digits.replace(/^(\d{3})(\d{2})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3 $4 $5")}` : raw;
};

const bySortOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
const perLocale = (fn) => Object.fromEntries(CMS_LOCALES.map((l) => [l, fn(l)]));

const toSections = (page) => [...(page?.sections ?? [])].sort(bySortOrder).map((s) => ({
    id: s.id,
    key: s.key,
    title: texts(s, "title"),
    text: perLocale((l) => bodyText(s[`body${SUFFIX[l]}`])),
    // "principles" keeps its points as <ul><li> (doc: no separate field).
    list: s.key === "principles",
}));

/** Draft (Page) or Published; the contact page also counts its contact details. */
export const savedStatus = (page, info) =>
    (page?.status === STATUS.DRAFT || info?.status === STATUS.DRAFT ? STATUS.DRAFT : STATUS.PUBLISHED);

/**
 * The editor's values of a page: PageDto (+ ContactInfoDto for contact) → form.
 * null from the API becomes "" (the editor calls .trim() on the values). `status` is the
 * Dərc radio; `server` is what the server had at the last load or save (never edited):
 * the statuses of the page and of the contact details, and the last publish date.
 */
export const toForm = (key, page, info) => {
    const status = savedStatus(page, info);
    const server = {
        page: page?.status ?? STATUS.PUBLISHED,
        info: info?.status ?? null,
        published: [page?.publishedDate, info?.publishedDate].filter(Boolean).sort().at(-1) ?? null,
    };
    if (key === "home") {
        const found = new Map((page?.sections ?? []).map((s) => [s.key, s]));
        return {
            status,
            server,
            hero: { tag: texts(page, "intro"), title: texts(page, "title"), lead: texts(page, "subtitle"), cta: texts(page, "buttonText") },
            cover: page?.coverImage ?? "",
            coverAlt: texts(page, "coverImageAlt"),
            sections: HOME_SECTIONS.filter((s) => found.has(s.key)).map((s) => ({ ...s, id: found.get(s.key).id, active: found.get(s.key).isVisible !== false })),
        };
    }
    if (key === "about") return { status, server, titles: texts(page, "title"), lead: texts(page, "intro"), sections: toSections(page) };
    if (key === "privacy") {
        return {
            status,
            server,
            titles: texts(page, "title"),
            effectiveDate: page?.effectiveDate ? String(page.effectiveDate).slice(0, 10) : "",
            legalChecked: page?.legalReviewCompleted === true,
            sections: toSections(page),
        };
    }
    return {
        status,
        server,
        titles: texts(page, "title"),
        phone: formatPhone(info?.phoneNumber),
        // whatsAppNumber comes as digits only; the form (and contactErrors) use +994 XX XXX XX XX.
        whatsapp: formatPhone(info?.whatsAppNumber),
        email: info?.email ?? "",
        address: texts(info, "address"),
        hours: info?.workingHours ?? "",
        mapEmbed: info?.mapUrl ?? "",
    };
};

/** Values for the "Tərcümələr" badges: the texts each page edits per language. */
export const localeValues = (key, page) => {
    if (key === "home") return page.hero.title;
    if (key === "contact" && page.address.az.trim()) return perLocale((l) => (page.titles[l].trim() && page.address[l].trim() ? "1" : ""));
    return page.titles;
};

// ── Validation ──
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

/** Home titles over the limit that the admin wrote or changed (an unchanged long title is accepted). */
export const longHomeTitles = (page, saved) =>
    CMS_LOCALES.filter((l) => page.hero.title[l].trim().length > HOME_TITLE_MAX && page.hero.title[l].trim() !== (saved?.hero.title[l] ?? "").trim());

/**
 * What stops a save, keyed like the fields. The contact details are checked for a draft
 * too (the API does); the publish rules (doc: update-page "Dərc şərtləri") only for Dərc.
 */
export const pageErrors = (key, page, saved, mode, { hasCover = false } = {}) => {
    const e = key === "contact" ? contactErrors(page) : {};
    if (mode !== "publish") return e;
    const need = (value, field, message) => { if (!String(value ?? "").trim()) e[field] = message; };
    if (key === "home") {
        need(page.hero.title.az, "title", "Başlıq məcburidir");
        need(page.hero.lead.az, "lead", "Alt mətn məcburidir");
        need(page.hero.cta.az, "cta", "Əsas düymənin mətni məcburidir");
        const long = longHomeTitles(page, saved);
        if (long.length && !e.title) e.title = `Başlıq ən çox ${HOME_TITLE_MAX} simvol ola bilər (${long.map((l) => l.toUpperCase()).join(", ")})`;
        if (hasCover) need(page.coverAlt.az, "coverAlt", "Hero şəklinin alt mətnini yazın");
        return e;
    }
    need(page.titles.az, "title", "Başlıq məcburidir");
    if (key === "about") need(page.lead.az, "lead", "Giriş mətni məcburidir");
    if (key === "privacy") {
        need(page.effectiveDate, "date", "Qüvvəyə minmə tarixi məcburidir");
        if (!page.legalChecked) e.legal = "Hüquqi yoxlama qeyd olunmalıdır";
    }
    return e;
};

/** API field (errors[].field) → the editor's error key; unknown fields go to the summary. */
export const SERVER_FIELDS = {
    ...Object.fromEntries(CMS_LOCALES.flatMap((l) => {
        const s = SUFFIX[l];
        return [
            [`title${s}`, "title"], [`subtitle${s}`, "lead"], [`intro${s}`, "tag"], [`buttonText${s}`, "cta"],
            [`coverImageAlt${s}`, "coverAlt"], [`address${s}`, "address"], [`workingHours${s}`, "hours"],
        ];
    })),
    coverImage: "cover", effectiveDate: "date", deleteEffectiveDate: "date", legalReviewCompleted: "legal",
    sectionsJson: "sections", sectionImages: "sections", deleteSectionIds: "sections",
    phoneNumber: "phone", whatsAppNumber: "whatsapp", email: "email", mapUrl: "map",
};
// about: intro* is the lead ("Giriş mətni"), not the home hero tag.
export const serverFields = (key) => (key === "about"
    ? { ...SERVER_FIELDS, ...Object.fromEntries(CMS_LOCALES.map((l) => [`intro${SUFFIX[l]}`, "lead"])) }
    : SERVER_FIELDS);

// ── Saving ──
const changedText = (value, before) => (value ?? "").trim() !== (before ?? "").trim();

/** sectionsJson items for about / privacy: changed sections by id, new ones without id or key (the API adds them). */
const sectionEdits = (draft, saved) => {
    const before = new Map(saved.sections.map((s) => [s.id, s]));
    return draft.sections.map((s) => {
        if (!s.id) {
            return {
                ...localized("title", s.title),
                ...Object.fromEntries(CMS_LOCALES.map((l) => [`body${SUFFIX[l]}`, bodyHtml(s.text[l], s.list)]).filter(([, v]) => v)),
            };
        }
        const was = before.get(s.id);
        const entry = { id: s.id };
        CMS_LOCALES.forEach((l) => {
            if (changedText(s.title[l], was?.title[l])) entry[`title${SUFFIX[l]}`] = s.title[l].trim();
            if (changedText(s.text[l], was?.text[l])) entry[`body${SUFFIX[l]}`] = bodyHtml(s.text[l], s.list);
        });
        return Object.keys(entry).length > 1 ? entry : null;
    }).filter(Boolean);
};

/** Saved sections that are no longer in the draft. */
const removedSectionIds = (draft, saved) => saved.sections.filter((s) => s.id && !draft.sections.some((d) => d.id === s.id)).map((s) => s.id);

/**
 * The requests of a save: `page` (FormData for update-page) and, for contact, `info`
 * (JSON for update-contact-info), each null when it has nothing to change. Only what
 * changed is sent ("" clears), plus the status. A draft on the server (saved.server) still
 * needs a request without edits to be published.
 */
export const saveRequests = (key, draft, saved, status, { coverFile = null } = {}) => {
    const { page: pageStatus, info: infoStatus } = saved.server;
    const fd = new FormData();
    fd.append("key", key);
    let changed = false;
    // A changed text is sent trimmed, a cleared one as "" (the API clears it).
    const text = (field, value, before) => {
        if (!changedText(value, before)) return;
        fd.append(field, (value ?? "").trim());
        changed = true;
    };

    if (key === "home") {
        CMS_LOCALES.forEach((l) => {
            const s = SUFFIX[l];
            text(`intro${s}`, draft.hero.tag[l], saved.hero.tag[l]);
            text(`title${s}`, draft.hero.title[l], saved.hero.title[l]);
            text(`subtitle${s}`, draft.hero.lead[l], saved.hero.lead[l]);
            text(`buttonText${s}`, draft.hero.cta[l], saved.hero.cta[l]);
            text(`coverImageAlt${s}`, draft.coverAlt[l], saved.coverAlt[l]);
        });
        if (coverFile) { fd.append("coverImage", coverFile); changed = true; }
        // Home sections cannot be added, removed or moved: only their visibility changes.
        const visibility = draft.sections
            .filter((s) => s.active !== saved.sections.find((x) => x.key === s.key)?.active)
            .map((s) => ({ id: s.id, isVisible: s.active }));
        if (visibility.length) { fd.append("sectionsJson", JSON.stringify(visibility)); changed = true; }
    } else {
        CMS_LOCALES.forEach((l) => text(`title${SUFFIX[l]}`, draft.titles[l], saved.titles[l]));
    }
    if (key === "about") CMS_LOCALES.forEach((l) => text(`intro${SUFFIX[l]}`, draft.lead[l], saved.lead[l]));
    if (key === "privacy") {
        if (draft.effectiveDate !== saved.effectiveDate) {
            // A cleared date is deleted with its own flag (doc: do not send an empty text).
            if (draft.effectiveDate) fd.append("effectiveDate", draft.effectiveDate);
            else fd.append("deleteEffectiveDate", "true");
            changed = true;
        }
        if (draft.legalChecked !== saved.legalChecked) { fd.append("legalReviewCompleted", String(draft.legalChecked)); changed = true; }
    }
    if (key === "about" || key === "privacy") {
        const edits = sectionEdits(draft, saved);
        if (edits.length) { fd.append("sectionsJson", JSON.stringify(edits)); changed = true; }
        removedSectionIds(draft, saved).forEach((sid) => { fd.append("deleteSectionIds", sid); changed = true; });
    }
    fd.append("status", status);

    if (key !== "contact") return { page: changed || pageStatus !== status ? fd : null, info: null };

    // Contact: the details go to update-contact-info; the page itself only when its title
    // changed or its own draft is published.
    const info = { status };
    const put = (field, value, before) => { if (changedText(value, before)) info[field] = value.trim(); };
    put("phoneNumber", draft.phone, saved.phone);
    put("whatsAppNumber", draft.whatsapp, saved.whatsapp);
    put("email", draft.email, saved.email);
    CMS_LOCALES.forEach((l) => put(`address${SUFFIX[l]}`, draft.address[l], saved.address[l]));
    put("workingHours", draft.hours, saved.hours);
    put("mapUrl", draft.mapEmbed, saved.mapEmbed);
    const infoChanged = Object.keys(info).length > 1;
    return {
        page: changed || (status === STATUS.PUBLISHED && pageStatus === STATUS.DRAFT) ? fd : null,
        info: infoChanged || infoStatus !== status ? info : null,
    };
};

/** update-page form that throws the page's draft away (the other fields are ignored; Draft keeps it unpublished either way). */
export const discardPageForm = (key) => {
    const fd = new FormData();
    fd.append("key", key);
    fd.append("discardDraft", "true");
    fd.append("status", STATUS.DRAFT);
    return fd;
};
export const DISCARD_INFO = Object.freeze({ discardDraft: true, status: STATUS.DRAFT });
