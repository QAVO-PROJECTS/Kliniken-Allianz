import { useEffect, useState } from "react";
import { useGetAllNewspaperCategoriesQuery, useGetAllNewspaperQuery, usePutNewspaperCategoryMutation } from "../../../api/userApi.js";
import { categoryPath } from "../../../config/blog.js";
import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { createDraftStore } from "../../../components/admin/cms/draftStore.js";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { serverErrors } from "../../../components/admin/cms/serverErrors.js";
import { moveItem, useSortable } from "../../../components/admin/cms/useSortable.js";
import { ChevronDownSmIcon, ChevronUpIcon, PenIcon, ReorderIcon } from "../../../components/admin/CmsIcons.jsx";
import { breakable, pad2 } from "../countries/catalogModel.js";
import TextDrawer from "../sanatoriums/TextDrawer.jsx";
import BlogTabs from "./BlogTabs.jsx";
import { CATEGORY_SERVER_FIELDS, categoryDraft, categorySavePlan } from "./blogModel.js";
import "../countries/countries.scss";

/**
 * Blog categories from /NewspaperCategory (doc Bölmə 5, task 4): name, order and "Aktiv"
 * (the blog menu tab). The slug is not edited: news and patient-guide are the site's
 * fixed addresses (router.jsx, config/blog.js). New or deleted categories are not in the
 * design (the API's create and delete are kept in reserve).
 * No seed: the table waits for the API. The draft is module-level, so unsaved edits
 * survive a visit to the "Məqalələr" tab.
 */
const { store, useStore } = createDraftStore(() => null);

/** Figma "CMS — Bloq · Kateqoriyalar" (238:46679 · mobile 238:48482). */
function BlogCategories() {
    const { draft, saved: savedList, ready, dirty, change } = useStore();
    const { data, isError, isFetching, refetch } = useGetAllNewspaperCategoriesQuery();
    // "Məqalələr · 8": the count of all posts (one-row page, totalCount).
    const { data: postsData } = useGetAllNewspaperQuery({ page: 1, pageSize: 1 });
    const [putCategory] = usePutNewspaperCategoryMutation();
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [saved, setSaved] = useState("");
    const list = data?.data;

    // A fresh answer replaces the table, unless there are unsaved edits (they are kept).
    useEffect(() => {
        if (Array.isArray(list) && !(store.fromApi && dirty)) store.replace(categoryDraft(list));
    }, [list]); // eslint-disable-line react-hooks/exhaustive-deps

    // Warn before a reload or tab close throws the draft away.
    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const edit = (fn, text) => { setSaved(""); setError(""); store.update(fn, text); };
    const move = (from, to) => {
        if (!draft || to < 0 || to >= draft.length) return;
        edit((d) => moveItem(d, from, to), `${draft[from].names.az} → sıra ${pad2(to + 1)}. Bloq menyusu bu sıraya görə dəyişəcək.`);
    };
    const { dragging, handleProps } = useSortable(move);

    // One PUT per changed category, one after another in the new order (doc: not in parallel).
    const save = async () => {
        if (saving) return;
        setError("");
        setSaved("");
        if (draft.some((c) => !c.names.az.trim())) { setError("Kateqoriya adı (AZ) boş ola bilməz."); return; }
        setSaving(true);
        try {
            for (const form of categorySavePlan(savedList, draft)) {
                await putCategory(form).unwrap();
            }
            // The draft is what the server has now; the refetch that follows brings its own copy.
            store.replace(structuredClone(draft));
            setSaved("Kateqoriyalar yadda saxlanıldı. Saytda bloq menyusu yeniləndi.");
        } catch (e) {
            const { fields, failure } = serverErrors(e, CATEGORY_SERVER_FIELDS);
            setError(failure || `${Object.values(fields).join(" ")} Dəyişikliklər silinməyib.`);
        } finally {
            setSaving(false);
        }
    };

    const total = postsData?.totalCount ?? null;

    return (
        <div className="cms-page">
            <title>Bloq kateqoriyaları | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Bloq</h1>
                    <p>{ready ? `${draft.length} kateqoriya qeydi (IA) · ` : ""}sıra bloq naviqasiyasını idarə edir</p>
                </div>
            </div>
            <BlogTabs count={total} categoryCount={ready ? draft.length : null} />
            <SavedAlert text={saved} />

            {!ready ? (
                isError ? (
                    <div className="cms-card cms-empty" role="alert">
                        <h2>Kateqoriyaları yükləmək alınmadı</h2>
                        <p>Server cavab vermədi. Bir az sonra yenidən cəhd edin.</p>
                        <button type="button" className="cms-btn cms-btn--outline" onClick={() => refetch()} disabled={isFetching}>Yenidən yüklə</button>
                    </div>
                ) : <div className="cms-sort-skeleton" aria-busy="true" />
            ) : (
                <div className="cms-sort cms-sort--blogcats" data-sort-list role="table" aria-label="Bloq kateqoriyaları">
                    <div className="cms-sort__head" role="row">
                        <span role="columnheader" className="cms-sort__c-handle"><span className="visually-hidden">Tutacaq</span></span>
                        <span role="columnheader" className="cms-sort__c-order">Sıra</span>
                        <span role="columnheader" className="cms-sort__c-name">Kateqoriya</span>
                        <span role="columnheader" className="cms-sort__c-slug">Slug</span>
                        <span role="columnheader" className="cms-sort__c-info">Məqalələr</span>
                        <span role="columnheader" className="cms-sort__c-locales">Tərcümələr</span>
                        <span role="columnheader" className="cms-sort__c-active">Aktiv</span>
                        <span role="columnheader" className="cms-sort__c-actions">Əməliyyatlar</span>
                    </div>
                    {draft.map((c, i) => {
                        const articles = `${c.articles} məqalə`;
                        const path = `/az${categoryPath(c.slug)}`;
                        return (
                            <div key={c.id} role="row" data-sort-item className={`cms-sort__row${dragging === i ? " is-dragging" : ""}${c.active ? "" : " is-off"}`}>
                                <span role="cell" className="cms-sort__c-handle">
                                    <button type="button" className="cms-handle" aria-label={`${c.names.az}: sürüşdürərək və ya ↑ / ↓ ilə sıranı dəyiş`} {...handleProps(i)}><ReorderIcon size={20} /></button>
                                </span>
                                <span role="cell" className="cms-sort__c-order">{pad2(i + 1)}</span>
                                <span role="cell" className="cms-sort__c-name">{c.names.az}</span>
                                <span role="cell" className="cms-sort__c-slug">{path}</span>
                                <span role="cell" className="cms-sort__c-info">{articles}</span>
                                <span role="cell" className="cms-sort__c-locales"><LocaleBadges values={c.names} /></span>
                                <span role="cell" className="cms-sort__c-meta">{[path, articles, missingLocales(c.names)].filter(Boolean).map(breakable).join(" · ")}</span>
                                <span role="cell" className="cms-sort__c-active">
                                    <CmsToggle checked={c.active} label={c.active ? "Aktiv" : "Deaktiv"} srLabel={`${c.names.az} saytda göstərilir`}
                                        onChange={(v) => edit((d) => { d[i].active = v; return d; },
                                            `${c.names.az} ${v ? "aktiv edildi — yadda saxladıqdan sonra bloq menyusunda göstəriləcək" : "deaktiv edildi — yadda saxladıqdan sonra bloq menyusunda göstərilməyəcək (məqalələri ümumi siyahıda qalır)"}.`)} />
                                </span>
                                <span role="cell" className="cms-sort__c-actions">
                                    <button type="button" className="cms-icon-btn cms-only-wide" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`${c.names.az}: yuxarı köçür`}><ChevronUpIcon /></button>
                                    <button type="button" className="cms-icon-btn cms-only-wide" onClick={() => move(i, i + 1)} disabled={i === draft.length - 1} aria-label={`${c.names.az}: aşağı köçür`}><ChevronDownSmIcon /></button>
                                    <button type="button" className="cms-icon-btn" onClick={() => setEditing(i)} aria-label={`${c.names.az}: redaktə et`}><PenIcon /></button>
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}
            <p className="cms-panel__hint">Yeni kateqoriya IA-da nəzərdə tutulmayıb — yalnız ad, sıra, aktivlik və tərcümələr redaktə olunur. Slug saytın ünvanlarında sabitdir.</p>

            {dirty && (
                <UnsavedBar
                    message={error || change || "Yadda saxlanmamış dəyişikliklər var."}
                    onCancel={() => { setError(""); store.reset(); }}
                    onSave={save}
                    saving={saving}
                />
            )}
            {editing !== null && (
                <TextDrawer
                    title="Kateqoriyanı redaktə et"
                    subtitle={`Bloq · sıra ${pad2(editing + 1)} · /az${categoryPath(draft[editing].slug)}`}
                    fieldLabel="Kateqoriya adı"
                    initial={draft[editing].names}
                    onSave={(names) => { edit((d) => { d[editing].names = names; return d; }, `${names.az} yeniləndi.`); setEditing(null); }}
                    onClose={() => setEditing(null)}
                />
            )}
        </div>
    );
}

export default BlogCategories;
