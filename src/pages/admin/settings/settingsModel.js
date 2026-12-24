import { SOCIAL_LINKS } from "../../../components/layout/contactInfo.js";
import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { createDraftStore } from "../../../components/admin/cms/draftStore.js";
import { SUFFIX, texts } from "../../../components/admin/cms/apiForm.js";
import { STATUS } from "../../../components/admin/cms/Publish.jsx";
import { formatPhone } from "../pages-v2/pagesModel.js";

/**
 * Site settings (Figma "13 · Ayarlar") on the section 6 API: metrics (Metric, SourceDocument),
 * WhatsApp message templates, SEO rows and languages. Every tab keeps its own draft, filled
 * from its list; "Yadda saxla" sends one request per changed item (partial update: only the
 * changed fields) and puts each response back into the tab.
 */
export const SETTINGS_API_READY = true;

export const TABS = [
    { key: "metrics", label: "Göstəricilər", lead: "Təsdiqlənmiş göstəricilər · mənbəsiz rəqəm dərc olunmur" },
    { key: "whatsapp", label: "WhatsApp mesajları", lead: "Səhifəyə görə hazır mesaj şablonları · nömrə Əlaqə səhifəsindən" },
    { key: "seo", label: "SEO", lead: "Route üzrə meta məlumatlar · hreflang AZ/RU/EN/AR" },
    { key: "translations", label: "Tərcümələr", lead: "AZ əsas dil · RU / EN / AR · AR sağdan sola (RTL)" },
];
export const TAB_ORDER = TABS.map((t) => t.key);
export const TAB_LABEL = Object.fromEntries(TABS.map((t) => [t.key, t.label]));

/** One draft per tab: empty until its list arrives, then always the server's data. */
export const stores = Object.fromEntries(TAB_ORDER.map((key) => [key, createDraftStore(() => null)]));

export const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };
// API limits (doc §6). SEO texts: 60 / 160 on a published row, 200 / 500 on a draft.
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
const DRAFT_TITLE_MAX = 200;
const DRAFT_DESCRIPTION_MAX = 500;
const LABEL_MAX = 100;
export const VALUE_MAX = 50;
export const MESSAGE_MAX = 1000;
export const CANONICAL_MAX = 500;
/** The only variables a WhatsApp template may use (the site fills them in). */
export const WA_VARIABLES = ["{səhifə}", "{ixtisas}", "{klinika}", "{sanatoriya}", "{məqalə}"];

const byOrder = (list) => [...(list ?? [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
const changed = (value, before) => (value ?? "").trim() !== (before ?? "").trim();
const longIn = (values, before, max) => CMS_LOCALES.filter((l) => changed(values[l], before[l]) && values[l].trim().length > max);
const pad = (n) => String(n).padStart(2, "0");
/** Today as yyyy-mm-dd in local time (date inputs and "not in the future"). */
export const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// ── Metrics (Figma 245:52558) ──────────────────────────────────────────────

export const PLACEMENT_LABEL = { Home: "Əsas səhifə", About: "Haqqımızda" };

const metricForm = (m) => ({
    id: m.id,
    key: m.key,
    label: texts(m, "label"),
    value: m.value ?? "",
    source: m.sourceDocumentId ?? "",
    date: m.verifiedDate ? String(m.verifiedDate).slice(0, 10) : "",
    // "Saytda göstər": the site shows a metric that is published and visible.
    show: m.status === STATUS.PUBLISHED && Boolean(m.isVisible),
    placement: m.placement ?? [],
    server: { value: m.value ?? "", counted: Boolean(m.isCounted), status: m.status, visible: Boolean(m.isVisible), sourceName: m.sourceDocumentName ?? "" },
});

/** A value the admin wrote (not the number the server counted). */
export const isManual = (m) => {
    const v = m.value.trim();
    return Boolean(v) && !(m.server.counted && v === m.server.value.trim());
};

/**
 * Value edits: the server drops the verification date when the value changes, so the field
 * empties too (unless a new date was already picked) and comes back if the value does.
 */
export const setMetricValue = (m, value, saved) => {
    m.value = value;
    if (value.trim() !== saved.value.trim()) {
        if (m.date === saved.date) m.date = "";
    } else if (!m.date) m.date = saved.date;
};

const metricErrors = (m) => {
    const e = {};
    if (!m.label.az.trim()) e.label = "Etiket məcburidir";
    else {
        const long = CMS_LOCALES.filter((l) => m.label[l].trim().length > LABEL_MAX);
        if (long.length) e.label = `Etiket ən çox ${LABEL_MAX} simvol ola bilər (${long.map((l) => LABEL[l]).join(", ")})`;
    }
    if (m.value.trim().length > VALUE_MAX) e.value = `Dəyər ən çox ${VALUE_MAX} simvol ola bilər`;
    // A written value needs its source and date to be shown, and on a published metric always.
    if (isManual(m) && (m.show || m.server.status === STATUS.PUBLISHED)) {
        if (!m.source) e.source = "Mənbə olmadan dərc edilə bilməz";
        if (!m.date) e.date = "Tarix məcburidir";
    }
    if (m.date && m.date > today()) e.date = "Yoxlama tarixi gələcəkdə ola bilməz";
    return e;
};

/** form-data for update-metric with the changed fields only, or null. */
const metricRequest = (m, s) => {
    const fd = new FormData();
    const put = (k, v) => fd.append(k, v);
    CMS_LOCALES.forEach((l) => { if (changed(m.label[l], s.label[l])) put(`label${SUFFIX[l]}`, m.label[l].trim()); });
    const manual = isManual(m);
    // A counted number is never sent (it would turn into a written one); "" counts again.
    const sendValue = changed(m.value, s.value) && (manual || !m.server.counted);
    if (sendValue) put("value", manual ? m.value.trim() : "");
    if (m.source !== s.source) put("sourceDocumentId", m.source);
    if (sendValue) {
        if (manual && m.date) put("verifiedDate", m.date);
    } else if (m.date !== s.date) {
        if (m.date) put("verifiedDate", m.date);
        else put("deleteVerifiedDate", "true");
    }
    if (m.show !== s.show) {
        if (m.show) {
            if (!m.server.visible) put("isVisible", "true");
            if (m.server.status !== STATUS.PUBLISHED) put("status", STATUS.PUBLISHED);
        } else put("isVisible", "false");
    }
    if (![...fd.keys()].length) return null;
    fd.append("id", m.id);
    return fd;
};

export const metricSub = (m, docName) => {
    const where = m.placement.length ? m.placement.map((p) => PLACEMENT_LABEL[p] ?? p).join(" · ") : "Saytda yeri seçilməyib";
    const value = `dəyər: ${m.value.trim() || "—"}`;
    const source = isManual(m) ? (docName ? `mənbə: ${docName}` : "mənbə yoxdur") : "avtomatik sayılır";
    return `${where} · ${value} · ${source}`;
};

export const metricBadge = (s) => {
    if (s.server.status !== STATUS.PUBLISHED) return { tone: "draft", label: "Qaralama" };
    return s.server.visible ? { tone: "on", label: "Dərc olunub" } : { tone: "off", label: "Deaktiv" };
};

// ── WhatsApp templates (Figma 245:52854) ───────────────────────────────────

const templateForm = (t) => ({
    id: t.id,
    key: t.key,
    name: t.name || t.key,
    scope: t.scope ?? "",
    message: texts(t, "message"),
    server: { status: t.status },
});

// The design's texts when a template comes without its scope.
const SCOPE_FALLBACK = {
    general: "Bütün səhifələr · fallback",
    germany: "/az/destinations/germany",
    turkey: "/az/destinations/turkey",
    azerbaijan: "/az/destinations/azerbaijan",
    wellness: "/az/services/wellness",
    clinic: "{klinika}",
    sanatorium: "{sanatoriya}",
    blog: "{məqalə}",
};
const scopeOf = (t) => t.scope.trim() || SCOPE_FALLBACK[t.key] || "";
export const scopeText = (t) => {
    const scope = scopeOf(t);
    return /^\{[^{}]+\}$/.test(scope) ? `${scope} dəyişəni ilə` : scope;
};
/** The hint's variables: the design's two, plus the one the template is about. */
export const variablesOf = (t) => {
    const own = scopeOf(t).match(/\{[^{}]+\}/)?.[0];
    return ["{səhifə}", "{ixtisas}", ...(own && WA_VARIABLES.includes(own) ? [own] : [])];
};

const unknownVariables = (text) =>
    [...new Set([...text.matchAll(/\{([^{}]*)\}/g)].map((x) => `{${x[1]}}`))].filter((v) => !WA_VARIABLES.includes(v));

const templateErrors = (t, s) => {
    const problems = CMS_LOCALES.filter((l) => changed(t.message[l], s.message[l])).flatMap((l) => {
        const text = t.message[l].trim();
        const unknown = unknownVariables(text);
        if (unknown.length) return [`Naməlum dəyişən: ${unknown.join(", ")} (${LABEL[l]}). İcazəlilər: ${WA_VARIABLES.join(", ")}`];
        return text.length > MESSAGE_MAX ? [`Mesaj ən çox ${MESSAGE_MAX} simvol ola bilər (${LABEL[l]})`] : [];
    });
    return problems.length ? { message: problems.join(" ") } : {};
};

/**
 * JSON for update-whatsapp-template. The site reads published templates only, so a text is
 * published with it; a template whose AZ text is emptied goes back to a draft.
 */
const templateRequest = (t, s) => {
    const body = {};
    CMS_LOCALES.forEach((l) => { if (changed(t.message[l], s.message[l])) body[`message${SUFFIX[l]}`] = t.message[l].trim(); });
    if (!Object.keys(body).length) return null;
    return { id: t.id, ...body, status: t.message.az.trim() ? STATUS.PUBLISHED : STATUS.DRAFT };
};

export const templateBadge = (s) => {
    if (s.server.status === STATUS.PUBLISHED) return { tone: "on", label: "Dərc olunub" };
    return s.message.az.trim() ? { tone: "draft", label: "Qaralama" } : { tone: "off", label: "Mətn yoxdur" };
};

/** The number the WhatsApp buttons open: the contact details, the site's own until they load. */
export const whatsAppNumber = (info) => formatPhone(info?.whatsAppNumber || SOCIAL_LINKS.whatsapp.replace(/\D/g, ""));

// ── SEO (Figma 245:53153) ──────────────────────────────────────────────────

const seoForm = (r) => ({
    id: r.id,
    key: r.key,
    route: r.route,
    name: r.name,
    title: texts(r, "metaTitle"),
    description: texts(r, "metaDescription"),
    canonical: r.canonicalUrl ?? "",
    og: r.ogImage ?? "",
    index: Boolean(r.isIndexed),
    server: { status: r.status, locked: Boolean(r.isLocked), urls: r.canonicalUrls ?? null },
});

/** The list's address: the route in Azerbaijani (the CMS row covers /admin and below). */
export const seoPath = (r) => (r.server.locked ? `${r.route}/*` : `/az${r.route === "/" ? "" : r.route}`);
export const isPublishedRow = (r) => r.server.status === STATUS.PUBLISHED;

const seoErrors = (r, s) => {
    if (r.server.locked) return {};
    const e = {};
    const published = isPublishedRow(r);
    const max = published ? { title: TITLE_MAX, description: DESCRIPTION_MAX } : { title: DRAFT_TITLE_MAX, description: DRAFT_DESCRIPTION_MAX };
    const longTitle = longIn(r.title, s.title, max.title);
    const longText = longIn(r.description, s.description, max.description);
    // A published row keeps its texts: a field the admin empties is refused.
    if (published && !r.title.az.trim() && s.title.az.trim()) e.title = "Meta başlıq məcburidir";
    else if (longTitle.length) e.title = `Meta başlıq ən çox ${max.title} simvol ola bilər (${longTitle.map((l) => LABEL[l]).join(", ")})`;
    if (published && !r.description.az.trim() && s.description.az.trim()) e.description = "Meta təsvir məcburidir";
    else if (longText.length) e.description = `Meta təsvir ən çox ${max.description} simvol ola bilər (${longText.map((l) => LABEL[l]).join(", ")})`;
    const canonical = r.canonical.trim();
    if (changed(r.canonical, s.canonical)) {
        if (!canonical) { if (published) e.canonical = "Canonical URL məcburidir"; }
        else if (!/^(\/|https:\/\/)/.test(canonical)) e.canonical = "Canonical «/» ilə başlayan yol və ya https:// ünvanı olmalıdır";
        else if (canonical.length > CANONICAL_MAX) e.canonical = `Canonical ən çox ${CANONICAL_MAX} simvol ola bilər`;
    }
    return e;
};

/** form-data for update-seo-setting with the changed fields (and a new OG image), or null. */
const seoRequest = (r, s, file) => {
    const fd = new FormData();
    CMS_LOCALES.forEach((l) => {
        if (changed(r.title[l], s.title[l])) fd.append(`metaTitle${SUFFIX[l]}`, r.title[l].trim());
        if (changed(r.description[l], s.description[l])) fd.append(`metaDescription${SUFFIX[l]}`, r.description[l].trim());
    });
    if (changed(r.canonical, s.canonical)) fd.append("canonicalUrl", r.canonical.trim());
    if (file) fd.append("ogImage", file);
    if (r.index !== s.index) fd.append("isIndexed", String(r.index));
    if (![...fd.keys()].length) return null;
    fd.append("id", r.id);
    return fd;
};

export const seoBadge = (s) => {
    if (!isPublishedRow(s)) return { tone: "draft", label: "Qaralama" };
    return s.index ? { tone: "on", label: "İndekslənir" } : { tone: "off", label: "İndeksləmə bağlı" };
};

// ── Languages (Figma 245:53440) ────────────────────────────────────────────

const languageForm = (l) => ({
    id: l.id,
    code: l.code,
    name: l.name,
    // The API answers Ltr / Rtl.
    dir: String(l.direction ?? "").toLowerCase() === "rtl" ? "rtl" : "ltr",
    active: Boolean(l.isActive),
    switcher: Boolean(l.showInSwitcher),
    fallback: l.fallbackCode ?? "",
    base: Boolean(l.isDefault),
});

export const languageLabel = (l) => `${l.name} (${l.code.toUpperCase()})`;

const languageErrors = (l, s, list) => {
    const e = {};
    if (!l.active && s.active) {
        const users = list.filter((x) => x.id !== l.id && x.fallback === l.code);
        if (users.length) e.active = `Bu dil ${users.map((x) => x.code.toUpperCase()).join(", ")} üçün ehtiyat dildir, əvvəlcə onu dəyişin`;
    }
    if (l.fallback) {
        const target = list.find((x) => x.code === l.fallback);
        if (l.fallback === l.code) e.fallback = "Dil özünün ehtiyat dili ola bilməz";
        else if (!target?.active) e.fallback = "Ehtiyat dil mövcud və aktiv olmalıdır";
    }
    return e;
};

/** JSON for update-language with the changed fields, or null. */
const languageRequest = (l, s) => {
    const body = {};
    if (l.dir !== s.dir) body.direction = l.dir === "rtl" ? "Rtl" : "Ltr";
    if (l.active !== s.active) body.isActive = l.active;
    if (l.switcher !== s.switcher) body.showInSwitcher = l.switcher;
    if (l.fallback !== s.fallback) body.fallbackCode = l.fallback;
    return Object.keys(body).length ? { id: l.id, ...body } : null;
};

// ── Per tab ────────────────────────────────────────────────────────────────

const each = (field) => Object.fromEntries(CMS_LOCALES.map((l) => [`${field}${SUFFIX[l]}`, field]));

/**
 * toForm: the API record as the editor's item. errors(item, saved, list): the client checks
 * of a changed item. request(item, saved, file): the update body, null when nothing changed.
 * fields: the API's error fields → the editor's fields. name: the item in messages.
 */
export const TAB_API = {
    metrics: {
        toForm: metricForm,
        errors: metricErrors,
        request: metricRequest,
        fields: { ...each("label"), value: "value", sourceDocumentId: "source", verifiedDate: "date", deleteVerifiedDate: "date", isVisible: "show", status: "show" },
        name: (m) => m.label.az.trim() || m.key,
    },
    whatsapp: {
        toForm: templateForm,
        errors: templateErrors,
        request: templateRequest,
        fields: { ...each("message"), status: "message" },
        name: (t) => t.name,
    },
    seo: {
        toForm: seoForm,
        errors: seoErrors,
        request: seoRequest,
        fields: {
            ...Object.fromEntries(CMS_LOCALES.map((l) => [`metaTitle${SUFFIX[l]}`, "title"])),
            ...Object.fromEntries(CMS_LOCALES.map((l) => [`metaDescription${SUFFIX[l]}`, "description"])),
            canonicalUrl: "canonical", ogImage: "og", deleteOgImage: "og", isIndexed: "index",
        },
        name: (r) => `${seoPath(r)} · ${r.name}`,
    },
    translations: {
        toForm: languageForm,
        errors: languageErrors,
        request: languageRequest,
        fields: { isActive: "active", showInSwitcher: "switcher", fallbackCode: "fallback", direction: "dir" },
        name: languageLabel,
    },
};

/** The editor items of a list, in the API's order. */
export const formsOf = (tab, list) => byOrder(list).map(TAB_API[tab].toForm);

/**
 * The order the requests go in: tab by tab; a language that is switched on goes first and one
 * that is switched off last, so a fallback can move to it or away from it in the same save.
 */
export const orderPlans = (plans) => {
    const rank = (p) => (p.tab !== "translations" ? 1 : p.request.isActive === true ? 0 : p.request.isActive === false ? 2 : 1);
    return [...plans].sort((a, b) => TAB_ORDER.indexOf(a.tab) - TAB_ORDER.indexOf(b.tab) || rank(a) - rank(b));
};
