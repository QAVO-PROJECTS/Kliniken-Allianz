import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useParams } from "react-router-dom";
import {
    useGetAllLanguagesQuery, useGetAllMetricsQuery, useGetAllSeoSettingsQuery, useGetAllSourceDocumentsQuery, useGetAllWhatsAppTemplatesQuery,
    useGetContactInfoQuery, usePutLanguageMutation, usePutMetricMutation, usePutSeoSettingMutation, usePutWhatsAppTemplateMutation,
} from "../../../api/userApi.js";
import { SEO_IMAGES } from "../../../config/mediaUrls.js";
import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { serverErrors } from "../../../components/admin/cms/serverErrors.js";
import { AlertIcon, EyeIcon, PenIcon } from "../../../components/admin/CmsIcons.jsx";
import { pad2 } from "../countries/catalogModel.js";
import {
    CANONICAL_MAX, DESCRIPTION_MAX, LABEL, SETTINGS_API_READY, TABS, TAB_API, TAB_LABEL, TAB_ORDER, TITLE_MAX, VALUE_MAX,
    formsOf, isManual, isPublishedRow, languageLabel, metricBadge, metricSub, orderPlans, scopeText, seoBadge, seoPath,
    setMetricValue, stores, templateBadge, today, variablesOf, whatsAppNumber,
} from "./settingsModel.js";
import "../../../components/ds/ds.scss";
import "../extras/extras.scss";
import "../processes/processes.scss";
import "../clinics/clinics.scss";

// The item each tab opens with (the design shows Arabic on the languages tab).
const DEFAULT_INDEX = { metrics: 0, whatsapp: 0, seo: 0, translations: 3 };
const keyOf = (tab, id) => `${tab}:${id}`;
const splitKey = (key) => [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
const noEnd = (text) => String(text).replace(/[.!]+$/, "");
const pick = (list, id, fallback = 0) => {
    const i = list.findIndex((x) => x.id === id);
    return i >= 0 ? i : Math.min(fallback, list.length - 1);
};
// Figma 245:52558: the summary of a metric that cannot be shown without its source and date.
const METRIC_PUBLISH = ["Mənbə olmadan dərc edilə bilməz", "Tarix məcburidir"];

/** The changed items of every loaded tab, each with its request. */
const planAll = (snaps, ogFiles) => TAB_ORDER.flatMap((tab) => {
    const { saved, draft } = snaps[tab];
    if (!saved || !draft) return [];
    return draft.flatMap((item) => {
        const before = saved.find((x) => x.id === item.id);
        const request = before ? TAB_API[tab].request(item, before, tab === "seo" ? ogFiles[item.id] : undefined) : null;
        return request ? [{ tab, item, before, list: draft, request }] : [];
    });
});
const checkAll = (plans) => Object.fromEntries(plans.flatMap((p) => {
    const e = TAB_API[p.tab].errors(p.item, p.before, p.list);
    return Object.keys(e).length ? [[keyOf(p.tab, p.item.id), e]] : [];
}));

const summaryOf = (entries, partial) => {
    const tail = partial ? " Digər dəyişikliklər yadda saxlanıldı." : " Saytdakı dəyərlər dəyişməyib.";
    if (entries.length === 1) {
        const [{ tab, name, errors }] = entries;
        if (tab === "metrics" && Object.values(errors).every((m) => METRIC_PUBLISH.includes(m))) {
            return { title: `${name} dərc edilə bilməz`, text: `Mənbə sənədi və yoxlanma tarixi olmadan göstərici saytda göstərilmir.${partial ? tail : ""}` };
        }
        return { title: `${name}: yadda saxlamaq mümkün olmadı`, text: `${Object.values(errors).map(noEnd).join(" · ")}.${tail}` };
    }
    return {
        title: `Yadda saxlamaq mümkün olmadı — ${entries.length} element yoxlanmalıdır`,
        text: `${entries.map((e) => `${TAB_LABEL[e.tab]} › ${e.name}: ${Object.values(e.errors).map(noEnd).join(" · ")}`).join("; ")}.${tail}`,
    };
};

/** Figma "CMS — Ayarlar" (245:52558 metrics · 245:52854 WhatsApp · 245:53153 SEO · 245:53440 translations · tablet/mobile 245:53751…). */
function SettingsPage() {
    const { tab = "metrics" } = useParams();
    const current = TABS.find((t) => t.key === tab) ?? TABS[0];
    const snaps = {
        metrics: stores.metrics.useStore(),
        whatsapp: stores.whatsapp.useStore(),
        seo: stores.seo.useStore(),
        translations: stores.translations.useStore(),
    };
    // New OG images by SEO row id (files stay out of the drafts).
    const [ogFiles, setOgFiles] = useState({});
    const [selected, setSelected] = useState({});
    // After a refused save the client checks follow the edits.
    const [checked, setChecked] = useState(false);
    const [serverErrs, setServerErrs] = useState({});
    const [partial, setPartial] = useState(false);
    const [savedText, setSavedText] = useState("");
    // What is saving: "head" (Yadda saxla in the header) or "bar" (the unsaved bar).
    const [busy, setBusy] = useState(null);
    const summaryRef = useRef(null);
    const [putMetric] = usePutMetricMutation();
    const [putTemplate] = usePutWhatsAppTemplateMutation();
    const [putSeo] = usePutSeoSettingMutation();
    const [putLanguage] = usePutLanguageMutation();

    const filesPending = Object.keys(ogFiles).length > 0;
    const dirtyTabs = TAB_ORDER.filter((t) => snaps[t].dirty || (t === "seo" && filesPending));
    const dirty = dirtyTabs.length > 0;

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const plans = planAll(snaps, ogFiles);
    const errors = { ...serverErrs };
    if (checked) Object.entries(checkAll(plans)).forEach(([key, e]) => { errors[key] = { ...errors[key], ...e }; });
    const entries = Object.entries(errors).filter(([, e]) => Object.keys(e).length).map(([key, e]) => {
        const [t, id] = splitKey(key);
        const item = snaps[t].draft?.find((x) => x.id === id);
        return { tab: t, name: item ? TAB_API[t].name(item) : id, errors: e };
    });
    const summary = entries.length ? summaryOf(entries, partial) : null;

    const focusSummary = () => requestAnimationFrame(() => summaryRef.current?.focus());
    const dropServerError = (key) => setServerErrs((all) => {
        if (!all[key]) return all;
        const next = { ...all };
        delete next[key];
        return next;
    });
    const edit = (t, id, fn, msg) => {
        setSavedText("");
        dropServerError(keyOf(t, id));
        stores[t].store.update((list) => { const item = list.find((x) => x.id === id); if (item) fn(item); return list; }, msg);
    };
    const onOgFile = (id, file) => {
        setSavedText("");
        dropServerError(keyOf("seo", id));
        setOgFiles((files) => ({ ...files, [id]: file }));
    };
    const select = (t, id) => setSelected((s) => ({ ...s, [t]: id }));
    // Each tab opens on its first item with a problem.
    const selectFailed = (errs) => setSelected((s) => {
        const next = { ...s };
        const seen = new Set();
        Object.keys(errs).forEach((key) => {
            const [t, id] = splitKey(key);
            if (!seen.has(t)) { seen.add(t); next[t] = id; }
        });
        return next;
    });

    const save = async (button) => {
        if (busy) return;
        setSavedText("");
        setPartial(false);
        const bad = checkAll(plans);
        if (Object.keys(bad).length) {
            setChecked(true);
            setServerErrs({});
            selectFailed(bad);
            focusSummary();
            return;
        }
        setChecked(false);
        setServerErrs({});
        if (!plans.length) {
            // Edits that send nothing (spaces, a cleared counted number) go back to the saved copy.
            TAB_ORDER.forEach((t) => { if (snaps[t].dirty) stores[t].store.reset(); });
            setOgFiles({});
            setSavedText("Dəyişiklik yoxdur: ayarlar artıq yadda saxlanıb.");
            return;
        }
        setBusy(button);
        const mutate = { metrics: putMetric, whatsapp: putTemplate, seo: putSeo, translations: putLanguage };
        const done = Object.fromEntries(TAB_ORDER.map((t) => [t, new Map()]));
        const failed = {};
        for (const p of orderPlans(plans)) {
            try {
                const res = await mutate[p.tab](p.request).unwrap();
                done[p.tab].set(p.item.id, res?.data ? TAB_API[p.tab].toForm(res.data) : p.item);
            } catch (error) {
                const { fields, failure } = serverErrors(error, TAB_API[p.tab].fields);
                failed[keyOf(p.tab, p.item.id)] = failure ? { ...fields, server: failure } : fields;
            }
        }
        // Saved items take the response, refused ones keep their edits, and edits that send
        // nothing go back to the saved copy. (The editors are inert while saving.)
        TAB_ORDER.forEach((t) => {
            const { saved, draft, change, dirty: tabDirty } = snaps[t];
            if (!saved || !draft || (!done[t].size && !tabDirty)) return;
            const savedById = new Map(saved.map((x) => [x.id, x]));
            const nextSaved = saved.map((x) => done[t].get(x.id) ?? x);
            const nextDraft = draft.map((x) => done[t].get(x.id) ?? (failed[keyOf(t, x.id)] ? x : savedById.get(x.id) ?? x));
            stores[t].store.replace(nextSaved);
            if (JSON.stringify(nextDraft) !== JSON.stringify(nextSaved)) stores[t].store.update(() => nextDraft, change);
        });
        setOgFiles((files) => Object.fromEntries(Object.entries(files).filter(([id]) => failed[keyOf("seo", id)])));
        setBusy(null);
        const failedCount = Object.keys(failed).length;
        if (failedCount) {
            setServerErrs(failed);
            setPartial(failedCount < plans.length);
            selectFailed(failed);
            focusSummary();
        } else {
            setSavedText(`Yeniləndi: ${TAB_ORDER.filter((t) => done[t].size).map((t) => `${TAB_LABEL[t]} (${done[t].size})`).join(", ")}.`);
        }
    };

    const cancel = () => {
        if (busy) return;
        TAB_ORDER.forEach((t) => { if (snaps[t].dirty) stores[t].store.reset(); });
        setOgFiles({});
        setChecked(false);
        setServerErrs({});
        setPartial(false);
    };

    const langs = snaps.translations.draft;
    const previewLang = langs?.length ? langs[pick(langs, selected.translations, DEFAULT_INDEX.translations)] : null;
    const others = dirtyTabs.filter((t) => t !== current.key);
    const change = snaps[current.key].dirty && snaps[current.key].change
        || dirtyTabs.map((t) => snaps[t].dirty && snaps[t].change).find(Boolean)
        || (filesPending ? "Yeni OG şəkli seçildi." : "Yadda saxlanmamış dəyişikliklər var.");
    const common = { edit, errors, selectedId: selected[current.key], onSelect: (id) => select(current.key, id) };

    return (
        <div className="cms-page cms-clinic-form">
            <title>{`${current.label} | Ayarlar | Kliniken Allianz CMS`}</title>
            <div className="cms-head cms-head--top">
                <div className="cms-head__text">
                    <h1>Ayarlar</h1>
                    <p>{current.lead}</p>
                </div>
                <div className="cms-head__tools">
                    {current.key === "translations" && previewLang && (
                        <a href={`/${previewLang.code}`} target="_blank" rel="noopener noreferrer" className="cms-btn cms-btn--outline cms-btn--md">
                            <EyeIcon size={16} />Önizlə<span className="visually-hidden"> (saytın {previewLang.name} versiyası, yeni pəncərədə)</span>
                        </a>
                    )}
                    <button type="button" className="cms-btn cms-btn--primary cms-btn--md" onClick={() => save("head")} aria-busy={busy === "head" || undefined}>
                        {busy === "head" ? "Yadda saxlanılır…" : "Yadda saxla"}
                    </button>
                </div>
            </div>
            <nav className="ds-tabs cms-extras-tabs" aria-label="Ayarlar bölmələri">
                {TABS.map((t) => <NavLink key={t.key} to={`/admin/settings/${t.key}`} className="ds-tabs__tab">{t.label}</NavLink>)}
            </nav>

            {summary && (
                <div className="cms-alert cms-alert--danger" role="alert" tabIndex={-1} ref={summaryRef}>
                    <AlertIcon size={18} />
                    <div>
                        <strong>{summary.title}</strong>
                        <p>{summary.text}</p>
                    </div>
                </div>
            )}
            <SavedAlert text={savedText} />

            <div inert={busy ? true : undefined}>
                {current.key === "metrics" && <MetricsTab state={snaps.metrics} {...common} />}
                {current.key === "whatsapp" && <WhatsAppTab state={snaps.whatsapp} {...common} />}
                {current.key === "seo" && <SeoTab state={snaps.seo} ogFiles={ogFiles} onOgFile={onOgFile} {...common} />}
                {current.key === "translations" && <LanguagesTab state={snaps.translations} {...common} />}
            </div>

            {dirty && (
                <UnsavedBar
                    message={`${change}${others.length ? ` Digər tablarda da dəyişiklik var: ${others.map((t) => TAB_LABEL[t]).join(", ")}.` : ""}`}
                    onCancel={cancel}
                    onSave={() => save("bar")}
                    saving={busy === "bar"}
                    canSave={SETTINGS_API_READY}
                />
            )}
        </div>
    );
}

/** A fresh list fills the tab's draft, unless the tab holds unsaved edits (they are kept). */
const useListSync = (tab, query, dirty) => {
    const { store } = stores[tab];
    useEffect(() => {
        if (query.data && !query.isFetching && !(store.fromApi && dirty)) store.replace(formsOf(tab, query.data.data));
    }, [query.data, query.isFetching]); // eslint-disable-line react-hooks/exhaustive-deps
};

/** The tab before its list arrives: a skeleton, or the error with "Yenidən yüklə". */
function TabState({ query, label }) {
    if (!query.isError) return <div className="cms-card cms-sort-skeleton" aria-busy="true" />;
    return (
        <div className="cms-card cms-empty">
            <h2>{label}: yükləmək alınmadı</h2>
            <p>Bağlantını yoxlayın və yenidən cəhd edin.</p>
            <button type="button" className="cms-btn cms-btn--outline" onClick={() => query.refetch()}>Yenidən yüklə</button>
        </div>
    );
}

/**
 * Opening an item brings its editor into view: on narrow screens it sits below the list, on
 * wide ones the list can be longer than the screen (24 SEO rows). Focus moves to its heading.
 */
const useReveal = () => {
    const ref = useRef(null);
    const reveal = () => requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        if (window.matchMedia("(max-width: 991.98px)").matches || el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: "smooth", block: "start" });
        el.querySelector("h2")?.focus({ preventScroll: true });
    });
    return [ref, reveal];
};

const EmptyTab = ({ text }) => <div className="cms-card cms-empty"><p>{text}</p></div>;

/** A field's error line (with the icon), or nothing. */
const FieldError = ({ id, text }) => (text ? <p className="cms-field-error" id={id}><AlertIcon size={16} />{text}</p> : null);
const describedBy = (...ids) => ids.filter(Boolean).join(" ") || undefined;

const Chevron = () => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M12.67 6 8 10 3.33 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** Left column of cards (Figma master list). */
function MasterList({ title, items, selected, onSelect, footnote }) {
    const id = useId();
    return (
        <section className="cms-card cms-panel" aria-labelledby={id}>
            <h2 id={id}>{title}</h2>
            <ul className="cms-steps">
                {items.map((it, i) => (
                    <li key={it.key} className={`cms-step${i === selected ? " is-selected" : ""}`}>
                        <span className="cms-step__text">
                            <strong>{it.title}</strong>
                            <span>{it.sub}</span>
                            {it.badge}
                        </span>
                        {it.toggle}
                        <button type="button" className="cms-icon-btn" onClick={() => onSelect(i)} aria-pressed={i === selected} aria-label={`${it.title}: redaktə et`}><PenIcon /></button>
                    </li>
                ))}
            </ul>
            {footnote && <p className="cms-panel__hint">{footnote}</p>}
        </section>
    );
}

const TONE = { on: "cms-publish", draft: "cms-publish cms-publish--draft", off: "cms-delivery cms-delivery--off" };
const Status = ({ tone, label }) => (
    <span className={TONE[tone]} style={{ alignSelf: "flex-start", marginTop: 6 }}>{label}</span>
);

function MetricsTab({ state, ...rest }) {
    const query = useGetAllMetricsQuery(undefined, { refetchOnMountOrArgChange: true });
    const docs = useGetAllSourceDocumentsQuery(undefined, { refetchOnMountOrArgChange: true });
    useListSync("metrics", query, state.dirty);
    if (!state.ready) return <TabState query={query} label="Göstəricilər" />;
    return <Metrics state={state} docs={docs.data?.data ?? []} docsFailed={docs.isError} {...rest} />;
}

function Metrics({ state, docs, docsFailed, edit, errors, selectedId, onSelect }) {
    const [lng, setLng] = useState("az");
    const id = useId();
    const [panelRef, reveal] = useReveal();
    const list = state.draft;
    if (!list.length) return <EmptyTab text="Göstərici yoxdur." />;
    const index = pick(list, selectedId);
    const m = list[index];
    const savedOf = (x) => state.saved.find((y) => y.id === x.id) ?? x;
    const saved = savedOf(m);
    const e = errors[keyOf("metrics", m.id)] ?? {};
    const set = (fn, msg) => edit("metrics", m.id, fn, msg);
    const docName = (x) => docs.find((d) => d.id === x.source)?.name ?? (x.source && x.source === savedOf(x).source ? x.server.sourceName : "");
    const manual = isManual(m);
    const req = manual ? <span className="cms-req" aria-hidden="true">*</span> : null;
    const sourceHint = docsFailed ? "Sənədlərin siyahısını yükləmək alınmadı"
        : !docs.length ? "Mənbə sənədi hələ yüklənməyib: əl ilə yazılan rəqəm dərc oluna bilməz"
            : !manual ? "Avtomatik rəqəm üçün tələb olunmur" : "";
    const dateHint = manual && m.value.trim() !== saved.value.trim() && !m.date ? "Yeni dəyərin yoxlanma tarixini yazın" : "";

    return (
        <div className="cms-process">
            <MasterList
                title={`Göstəricilər · ${list.length}`}
                items={list.map((x) => ({ key: x.id, title: TAB_API.metrics.name(x), sub: metricSub(x, docName(x)), badge: <Status {...metricBadge(savedOf(x))} /> }))}
                selected={index}
                onSelect={(i) => { onSelect(list[i].id); reveal(); }}
                footnote={state.saved.some((x) => x.show)
                    ? "Avtomatik rəqəmi server saytda açıq olan yazılardan sayır. Əl ilə yazılan rəqəm mənbə sənədi və yoxlanma tarixi ilə dərc olunur."
                    : "Heç bir göstərici dərc olunmayıb."}
            />
            <section className="cms-card cms-panel" aria-labelledby={`${id}-ed`} ref={panelRef}>
                <h2 id={`${id}-ed`} tabIndex={-1}>{TAB_API.metrics.name(m)}</h2>
                <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(m.label[l].trim())}>
                    <div className="cms-input">
                        <label htmlFor={`${id}-l-${lng}`}>Etiket ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                        <input id={`${id}-l-${lng}`} value={m.label[lng]} dir={lng === "ar" ? "rtl" : undefined}
                            aria-invalid={e.label ? true : undefined} aria-describedby={describedBy(e.label && `${id}-l-err`)}
                            onChange={(ev) => set((x) => { x.label[lng] = ev.target.value; }, "Göstərici etiketi dəyişdirildi.")} />
                        <FieldError id={`${id}-l-err`} text={e.label} />
                    </div>
                </LangTabs>
                <div className="cms-form">
                    <div className="cms-input">
                        <label htmlFor={`${id}-v`}>Dəyər</label>
                        <input id={`${id}-v`} value={m.value} maxLength={VALUE_MAX} placeholder={m.server.counted ? m.server.value : "—"}
                            aria-invalid={e.value ? true : undefined} aria-describedby={describedBy(e.value && `${id}-v-err`, `${id}-v-hint`)}
                            onChange={(ev) => set((x) => setMetricValue(x, ev.target.value, saved), "Göstəricinin dəyəri dəyişdirildi.")} />
                        <FieldError id={`${id}-v-err`} text={e.value} />
                        <p className="cms-input__hint" id={`${id}-v-hint`}>
                            {manual
                                ? "Yalnız sənədlə təsdiqlənmiş rəqəm · boş qoysanız, rəqəm yenidən avtomatik sayılır"
                                : "Avtomatik: server saytda açıq olan yazılardan sayır · rəqəm yazsanız, əl ilə yazılmış kimi qəbul olunur"}
                        </p>
                    </div>
                    <div className="cms-input">
                        <label htmlFor={`${id}-s`}>Mənbə sənədi {req}</label>
                        <span className="cms-select">
                            <select id={`${id}-s`} value={m.source} aria-invalid={e.source ? true : undefined}
                                aria-describedby={describedBy(e.source && `${id}-s-err`, sourceHint && `${id}-s-hint`)}
                                onChange={(ev) => set((x) => { x.source = ev.target.value; }, "Mənbə sənədi dəyişdirildi.")}>
                                <option value="">Mənbə seçin</option>
                                {docs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                {m.source && !docs.some((d) => d.id === m.source) && <option value={m.source}>{docName(m) || "Seçilmiş sənəd"}</option>}
                            </select>
                            <Chevron />
                        </span>
                        <FieldError id={`${id}-s-err`} text={e.source} />
                        {sourceHint && <p className="cms-input__hint" id={`${id}-s-hint`}>{sourceHint}</p>}
                    </div>
                    <div className="cms-input">
                        <label htmlFor={`${id}-d`}>Yoxlanma tarixi {req}</label>
                        <input id={`${id}-d`} type="date" value={m.date} max={today()} aria-invalid={e.date ? true : undefined}
                            aria-describedby={describedBy(e.date && `${id}-d-err`, dateHint && `${id}-d-hint`)}
                            onChange={(ev) => set((x) => { x.date = ev.target.value; }, "Yoxlanma tarixi dəyişdirildi.")} />
                        <FieldError id={`${id}-d-err`} text={e.date} />
                        {dateHint && <p className="cms-input__hint" id={`${id}-d-hint`}>{dateHint}</p>}
                    </div>
                    <div className="cms-toggle-row">
                        <span>Saytda göstər</span>
                        <CmsToggle checked={m.show} srLabel="Saytda göstər"
                            onChange={(v) => set((x) => { x.show = v; }, `${TAB_API.metrics.name(m)} ${v ? "saytda göstəriləcək" : "gizlədiləcək"}.`)} />
                    </div>
                    <FieldError text={e.show} />
                    <FieldError text={e.server} />
                </div>
            </section>
        </div>
    );
}

function WhatsAppTab({ state, ...rest }) {
    const query = useGetAllWhatsAppTemplatesQuery(undefined, { refetchOnMountOrArgChange: true });
    const info = useGetContactInfoQuery(undefined, { refetchOnMountOrArgChange: true });
    useListSync("whatsapp", query, state.dirty);
    if (!state.ready) return <TabState query={query} label="WhatsApp mesajları" />;
    return <WhatsApp state={state} number={whatsAppNumber(info.data?.data)} {...rest} />;
}

function WhatsApp({ state, number, edit, errors, selectedId, onSelect }) {
    const [lng, setLng] = useState("az");
    const id = useId();
    const [panelRef, reveal] = useReveal();
    const list = state.draft;
    if (!list.length) return <EmptyTab text="Şablon yoxdur." />;
    const index = pick(list, selectedId);
    const t = list[index];
    const savedOf = (x) => state.saved.find((y) => y.id === x.id) ?? x;
    const e = errors[keyOf("whatsapp", t.id)] ?? {};
    const preview = (t.message[lng] || "").replace(/\{səhifə\}/g, t.name).replace(/\{(klinika|sanatoriya|məqalə|ixtisas)\}/g, "…");

    return (
        <div className="cms-process">
            <MasterList
                title={`Şablonlar · ${list.length}`}
                items={list.map((x) => ({ key: x.id, title: x.name, sub: scopeText(x), badge: <Status {...templateBadge(savedOf(x))} /> }))}
                selected={index}
                onSelect={(i) => { onSelect(list[i].id); reveal(); }}
                footnote="Yadda saxlananda AZ mətni olan şablon saytda dərc olunur. Şablonu olmayan səhifədə «Ümumi» şablon, o da yoxdursa mətnsiz söhbət açılır."
            />
            <section className="cms-card cms-panel" aria-labelledby={`${id}-ed`} ref={panelRef}>
                <h2 id={`${id}-ed`} tabIndex={-1}>{t.name}</h2>
                <div className="cms-input">
                    <label htmlFor={`${id}-n`}>WhatsApp nömrəsi</label>
                    <input id={`${id}-n`} value={number} readOnly aria-describedby={`${id}-n-hint`} />
                    <p className="cms-input__hint" id={`${id}-n-hint`}>Yalnız oxunur · <Link to="/admin/pages/contact">Əlaqə səhifəsindən</Link> gəlir</p>
                </div>
                <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(t.message[l].trim())}>
                    <div className="cms-input">
                        <label htmlFor={`${id}-m-${lng}`}>Mesaj şablonu ({LABEL[lng]})</label>
                        <textarea id={`${id}-m-${lng}`} rows={4} value={t.message[lng]} dir={lng === "ar" ? "rtl" : undefined}
                            placeholder="Salam! Saytda «{səhifə}» səhifəsinə baxıram, ətraflı məlumat almaq istəyirəm."
                            aria-invalid={e.message ? true : undefined} aria-describedby={describedBy(e.message && `${id}-m-err`, `${id}-m-hint`)}
                            onChange={(ev) => edit("whatsapp", t.id, (x) => { x.message[lng] = ev.target.value; }, `${t.name} şablonu dəyişdirildi.`)} />
                        <FieldError id={`${id}-m-err`} text={e.message} />
                        <p className="cms-input__hint" id={`${id}-m-hint`}>Dəyişənlər: {variablesOf(t).join(", ")} · şəxsi məlumat daxil edilmir</p>
                    </div>
                </LangTabs>
                {preview && (
                    <div className="cms-wa-preview" dir={lng === "ar" ? "rtl" : undefined}>
                        <p className="cms-post-card__eyebrow">Önizləmə</p>
                        <p>{preview}</p>
                    </div>
                )}
                <LocaleBadges values={t.message} />
                <FieldError text={e.server} />
            </section>
        </div>
    );
}

function SeoTab({ state, ...rest }) {
    const query = useGetAllSeoSettingsQuery(undefined, { refetchOnMountOrArgChange: true });
    useListSync("seo", query, state.dirty);
    if (!state.ready) return <TabState query={query} label="SEO" />;
    return <Seo state={state} {...rest} />;
}

const canonicalHint = (urls) => {
    if (!urls) return "Boş qalsa, dillərin canonical ünvanı yaranmır";
    const others = ["ru", "en", "ar"].filter((l) => urls[l]).map((l) => `${LABEL[l]} ${urls[l]}`);
    return `Digər dillərin ünvanı və hreflang bundan yaranır${others.length ? ` · ${others.join(" · ")}` : ""}`;
};

function Seo({ state, ogFiles, onOgFile, edit, errors, selectedId, onSelect }) {
    const [lng, setLng] = useState("az");
    const id = useId();
    const [panelRef, reveal] = useReveal();
    const list = state.draft;
    if (!list.length) return <EmptyTab text="SEO sətri yoxdur." />;
    const index = pick(list, selectedId);
    const r = list[index];
    const savedOf = (x) => state.saved.find((y) => y.id === x.id) ?? x;
    const e = errors[keyOf("seo", r.id)] ?? {};
    const set = (fn, msg) => edit("seo", r.id, fn, msg);
    const published = isPublishedRow(r);
    const req = published && lng === "az" ? <span className="cms-req" aria-hidden="true">*</span> : null;
    const tLen = r.title[lng].length;
    const dLen = r.description[lng].length;
    const url = r.server.urls?.[lng] ?? "";
    const serpUrl = /^https?:\/\//.test(url) ? url.replace(/^https?:\/\//, "") : `kliniken-allianz.com › ${url.replace(/^\//, "")}`;

    return (
        <div className="cms-process">
            <MasterList
                title="Route-lar"
                items={list.map((x) => ({
                    key: x.id,
                    title: `${seoPath(x)} · ${x.name}${x.index ? "" : " · noindex"}`,
                    sub: x.server.locked ? "CMS · həmişə bağlı" : `Başlıq ${x.title.az.length}/${TITLE_MAX} · Təsvir ${x.description.az.length}/${DESCRIPTION_MAX}`,
                    badge: <Status {...seoBadge(savedOf(x))} />,
                }))}
                selected={index}
                onSelect={(i) => { onSelect(list[i].id); reveal(); }}
                footnote="Klinika, sanatoriya, tur və bloq səhifələrinin meta məlumatı öz başlıq və təsvirindən avtomatik qurulur."
            />
            <section className="cms-card cms-panel" aria-labelledby={`${id}-ed`} ref={panelRef}>
                <h2 id={`${id}-ed`} tabIndex={-1}>{seoPath(r)} · {r.name}</h2>
                {r.server.locked ? (
                    <p className="cms-panel__hint">CMS səhifələri axtarış sistemlərində həmişə bağlıdır (noindex, nofollow); dəyişdirilmir.</p>
                ) : (
                    <>
                        <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(r.title[l].trim() && r.description[l].trim())}>
                            <div className="cms-form">
                                <div className="cms-input">
                                    <label htmlFor={`${id}-t-${lng}`}>Meta başlıq ({LABEL[lng]}) {req}</label>
                                    <input id={`${id}-t-${lng}`} value={r.title[lng]} dir={lng === "ar" ? "rtl" : undefined} aria-invalid={tLen > TITLE_MAX || e.title ? true : undefined}
                                        onChange={(ev) => set((x) => { x.title[lng] = ev.target.value; }, "Meta başlıq dəyişdirildi.")}
                                        aria-describedby={describedBy(e.title && `${id}-t-err`, `${id}-t-hint`)} />
                                    <FieldError id={`${id}-t-err`} text={e.title} />
                                    <p className={tLen > TITLE_MAX ? "cms-field-error" : "cms-input__hint"} id={`${id}-t-hint`}>{tLen} / {TITLE_MAX} simvol{tLen > TITLE_MAX ? " — qısaldın" : ""}</p>
                                </div>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-d-${lng}`}>Meta təsvir ({LABEL[lng]}) {req}</label>
                                    <textarea id={`${id}-d-${lng}`} rows={3} value={r.description[lng]} dir={lng === "ar" ? "rtl" : undefined} aria-invalid={dLen > DESCRIPTION_MAX || e.description ? true : undefined}
                                        onChange={(ev) => set((x) => { x.description[lng] = ev.target.value; }, "Meta təsvir dəyişdirildi.")}
                                        aria-describedby={describedBy(e.description && `${id}-d-err`, `${id}-d-hint`)} />
                                    <FieldError id={`${id}-d-err`} text={e.description} />
                                    <p className={dLen > DESCRIPTION_MAX ? "cms-field-error" : "cms-input__hint"} id={`${id}-d-hint`}>{dLen} / {DESCRIPTION_MAX} simvol{dLen > DESCRIPTION_MAX ? " — qısaldın" : ""}</p>
                                </div>
                            </div>
                        </LangTabs>
                        <div className="cms-input">
                            <label htmlFor={`${id}-c`}>Canonical URL {published && <span className="cms-req" aria-hidden="true">*</span>}</label>
                            <input id={`${id}-c`} value={r.canonical} maxLength={CANONICAL_MAX} inputMode="url" aria-invalid={e.canonical ? true : undefined}
                                onChange={(ev) => set((x) => { x.canonical = ev.target.value; }, "Canonical URL dəyişdirildi.")}
                                aria-describedby={describedBy(e.canonical && `${id}-c-err`, `${id}-c-hint`)} />
                            <FieldError id={`${id}-c-err`} text={e.canonical} />
                            <p className="cms-input__hint" id={`${id}-c-hint`}>{canonicalHint(r.server.urls)}</p>
                        </div>
                        <div className="cms-input cms-seo-og">
                            <span className="cms-input__label">OG şəkli</span>
                            <MediaField
                                single
                                mainLabel="OG şəkli"
                                mainRatio="1200 / 630"
                                replaceText="paylaşma şəklini əvəz edir"
                                mainUrl={r.og ? SEO_IMAGES + r.og : undefined}
                                mainFile={ogFiles[r.id] ?? null}
                                onMain={(file) => onOgFile(r.id, file)}
                                error={e.og}
                            />
                        </div>
                        <div className="cms-toggle-row">
                            <span>Axtarış sistemlərində indeksləmə</span>
                            <CmsToggle checked={r.index} srLabel="Axtarış sistemlərində indeksləmə" onChange={(v) => set((x) => { x.index = v; }, `${seoPath(r)}: indeksləmə ${v ? "açıldı" : "bağlandı"}.`)} />
                        </div>
                        <FieldError text={e.index} />
                        <FieldError text={e.server} />
                        <div className="cms-serp" dir={lng === "ar" ? "rtl" : undefined}>
                            <p className="cms-post-card__eyebrow">Axtarış önizləməsi</p>
                            <span className="cms-serp__url">{serpUrl}</span>
                            <span className="cms-serp__title">{r.title[lng] || "—"}</span>
                            <span className="cms-serp__desc">{r.description[lng] ? r.description[lng].slice(0, DESCRIPTION_MAX) : "Təsvir yoxdur — axtarış sistemi səhifədən mətn seçəcək."}</span>
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}

function LanguagesTab({ state, ...rest }) {
    const query = useGetAllLanguagesQuery(undefined, { refetchOnMountOrArgChange: true });
    useListSync("translations", query, state.dirty);
    if (!state.ready) return <TabState query={query} label="Tərcümələr" />;
    return <Languages state={state} {...rest} />;
}

function Languages({ state, edit, errors, selectedId, onSelect }) {
    const id = useId();
    const [panelRef, reveal] = useReveal();
    const list = state.draft;
    if (!list.length) return <EmptyTab text="Dil yoxdur." />;
    const index = pick(list, selectedId, DEFAULT_INDEX.translations);
    const l = list[index];
    const e = errors[keyOf("translations", l.id)] ?? {};
    const set = (fn, msg) => edit("translations", l.id, fn, msg);
    const target = list.find((x) => x.code === l.fallback);
    const active = list.filter((x) => x.active);

    return (
        <div className="cms-process">
            <MasterList
                title={`Dillər · ${list.length}`}
                items={list.map((x, i) => ({
                    key: x.id,
                    title: `${pad2(i + 1)} · ${languageLabel(x)}`,
                    sub: `${x.base ? "Əsas dil · " : ""}${x.dir.toUpperCase()} · /${x.code}${!x.active ? " · deaktiv" : !x.switcher ? " · seçicidə gizli" : ""}`,
                    // Switching a language back on shows it in the switcher again (the API does not).
                    toggle: <CmsToggle checked={x.active} disabled={x.base} srLabel={`${languageLabel(x)} aktivdir`}
                        onChange={(v) => edit("translations", x.id, (y) => { y.active = v; y.switcher = v; }, `${languageLabel(x)} ${v ? "aktiv ediləcək" : "deaktiv ediləcək"}.`)} />,
                }))}
                selected={index}
                onSelect={(i) => { onSelect(list[i].id); reveal(); }}
                footnote={`Deaktiv dil saytda göstərilmir; tərcüməsi tam olmayan dil dil seçicisinə əlavə edilə bilməz. ${active.length === list.length ? "Hazırda bütün dillər aktivdir." : `Aktiv: ${active.map((x) => x.code.toUpperCase()).join(", ")}.`}`}
            />
            <section className="cms-card cms-panel" aria-labelledby={`${id}-ed`} ref={panelRef}>
                <h2 id={`${id}-ed`} tabIndex={-1} dir={l.dir === "rtl" ? "rtl" : undefined}>{languageLabel(l)}</h2>
                <fieldset className="cms-type-pick">
                    <legend className="visually-hidden">Yazı istiqaməti</legend>
                    {["ltr", "rtl"].map((dir) => (
                        <label key={dir} className={`cms-radio${l.dir === dir ? " is-checked" : ""}`}>
                            <input type="radio" name={`${id}-dir`} checked={l.dir === dir} onChange={() => set((x) => { x.dir = dir; }, `${languageLabel(l)}: istiqamət ${dir.toUpperCase()}.`)} />
                            <span className="cms-radio__dot" aria-hidden="true" />{dir === "ltr" ? "LTR · soldan sağa" : "RTL · sağdan sola"}
                        </label>
                    ))}
                </fieldset>
                <FieldError text={e.dir} />
                <div className="cms-input">
                    <label htmlFor={`${id}-fb`}>Fallback dil</label>
                    <span className="cms-select">
                        <select id={`${id}-fb`} value={l.fallback} aria-invalid={e.fallback ? true : undefined}
                            aria-describedby={describedBy(e.fallback && `${id}-fb-err`, `${id}-fb-hint`)}
                            onChange={(ev) => set((x) => { x.fallback = ev.target.value; }, `${languageLabel(l)}: ehtiyat dil dəyişdirildi.`)}>
                            <option value="">Yoxdur</option>
                            {list.filter((x) => x.id !== l.id).map((x) => (
                                <option key={x.id} value={x.code} disabled={!x.active && x.code !== l.fallback}>{languageLabel(x)}{x.active ? "" : " · deaktiv"}</option>
                            ))}
                        </select>
                        <Chevron />
                    </span>
                    <FieldError id={`${id}-fb-err`} text={e.fallback} />
                    <p className="cms-input__hint" id={`${id}-fb-hint`}>{target ? `Tərcümə olmayan sahələr ${languageLabel(target)} ilə göstərilir` : "Ehtiyat dil seçilməyib"}</p>
                </div>
                <div className="cms-toggle-row">
                    <span>Dil seçicisində göstər</span>
                    <CmsToggle checked={l.switcher} disabled={l.base || !l.active} srLabel="Dil seçicisində göstər"
                        onChange={(v) => set((x) => { x.switcher = v; }, `${languageLabel(l)} ${v ? "dil seçicisində göstəriləcək" : "dil seçicisindən çıxarılacaq"}.`)} />
                </div>
                <FieldError text={e.switcher} />
                <FieldError text={e.active} />
                <FieldError text={e.server} />
                {l.dir === "rtl" && (
                    <p className="cms-panel__hint">Ox istiqaməti, ikonlar, breadcrumbs və addım nömrələri güzgülənir; telefon nömrəsi LTR qalır.</p>
                )}
            </section>
        </div>
    );
}

export default SettingsPage;
