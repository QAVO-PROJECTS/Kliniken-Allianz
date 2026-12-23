import { useState } from "react";
import { useGetAllNewspaperQuery } from "../../../api/userApi.js";
import { BLOG_CATEGORIES, categoryPath } from "../../../config/blog.js";
import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { createDraftStore, localeTexts } from "../../../components/admin/cms/draftStore.js";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { moveItem, useSortable } from "../../../components/admin/cms/useSortable.js";
import { AlertIcon, ChevronDownSmIcon, ChevronUpIcon, PenIcon, ReorderIcon } from "../../../components/admin/CmsIcons.jsx";
import { breakable, pad2 } from "../countries/catalogModel.js";
import TextDrawer from "../sanatoriums/TextDrawer.jsx";
import BlogTabs from "./BlogTabs.jsx";
import "../countries/countries.scss";

/**
 * The two blog categories (config/blog.js). The API has no category field:
 * every post counts as "Xəbərlər" and edits stay a draft until it does.
 */
const BLOCKED_REASON = "Yadda saxlama backend-də kateqoriya API-si əlavə olunandan sonra aktiv olacaq.";
const { store, useStore } = createDraftStore(() => BLOG_CATEGORIES.map((c) => ({
    key: c.key,
    slug: c.slug,
    names: localeTexts(`blogV2.categories.${c.key}`),
    active: true,
})));

/** Figma "CMS — Bloq · Kateqoriyalar" (238:46679 · mobile 238:48482). */
function BlogCategories() {
    const { draft, ready, dirty, change } = useStore();
    const { data } = useGetAllNewspaperQuery();
    const total = Array.isArray(data?.data) ? data.data.length : null;
    const [editing, setEditing] = useState(null);

    // All posts are "Xəbərlər" until the API has a category per post.
    const count = (key) => (key === "news" ? total : 0);
    const move = (from, to) => {
        if (!draft || to < 0 || to >= draft.length) return;
        store.update((d) => moveItem(d, from, to), `${draft[from].names.az} → sıra ${pad2(to + 1)}.`);
    };
    const { dragging, handleProps } = useSortable(move);

    return (
        <div className="cms-page">
            <title>Bloq kateqoriyaları | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Bloq</h1>
                    <p>{BLOG_CATEGORIES.length} kateqoriya qeydi (IA) · sıra bloq naviqasiyasını idarə edir</p>
                </div>
            </div>
            <BlogTabs count={total} />

            <div className="cms-alert cms-alert--warning">
                <AlertIcon size={18} />
                <div>
                    <strong>Yalnız önizləmə</strong>
                    <p>Kateqoriyalar hələ API-də yoxdur: bütün məqalələr «Xəbərlər»də göstərilir, dəyişikliklər yadda saxlanmır.</p>
                </div>
            </div>

            {!ready ? <div className="cms-sort-skeleton" aria-busy="true" /> : (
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
                        const n = count(c.key);
                        const articles = n === null ? "…" : `${n} məqalə`;
                        return (
                            <div key={c.key} role="row" data-sort-item className={`cms-sort__row${dragging === i ? " is-dragging" : ""}${c.active ? "" : " is-off"}`}>
                                <span role="cell" className="cms-sort__c-handle">
                                    <button type="button" className="cms-handle" aria-label={`${c.names.az}: sürüşdürərək və ya ↑ / ↓ ilə sıranı dəyiş`} {...handleProps(i)}><ReorderIcon size={20} /></button>
                                </span>
                                <span role="cell" className="cms-sort__c-order">{pad2(i + 1)}</span>
                                <span role="cell" className="cms-sort__c-name">{c.names.az}</span>
                                <span role="cell" className="cms-sort__c-slug">/az{categoryPath(c.slug)}</span>
                                <span role="cell" className="cms-sort__c-info">{articles}</span>
                                <span role="cell" className="cms-sort__c-locales"><LocaleBadges values={c.names} /></span>
                                <span role="cell" className="cms-sort__c-meta">{[`/az${categoryPath(c.slug)}`, articles, missingLocales(c.names)].filter(Boolean).map(breakable).join(" · ")}</span>
                                <span role="cell" className="cms-sort__c-active">
                                    <CmsToggle checked={c.active} label={c.active ? "Aktiv" : "Deaktiv"} srLabel={`${c.names.az} saytda göstərilir`}
                                        onChange={(v) => store.update((d) => { d[i].active = v; return d; }, `${c.names.az} ${v ? "aktiv edildi — bloq menyusunda göstəriləcək" : "deaktiv edildi — bloq menyusunda göstərilməyəcək"}.`)} />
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
            <p className="cms-panel__hint">Yeni kateqoriya IA-da nəzərdə tutulmayıb — yalnız ad, slug, sıra və tərcümələr redaktə olunur.</p>

            {dirty && <UnsavedBar message={change || "Yadda saxlanmamış dəyişikliklər var."} onCancel={() => store.reset()} onSave={() => {}} canSave={false} blockedReason={BLOCKED_REASON} />}
            {editing !== null && (
                <TextDrawer
                    title="Kateqoriyanı redaktə et"
                    subtitle={`Bloq · sıra ${pad2(editing + 1)} · /az${categoryPath(draft[editing].slug)}`}
                    fieldLabel="Kateqoriya adı"
                    initial={draft[editing].names}
                    onSave={(names) => { store.update((d) => { d[editing].names = names; return d; }, `${names.az} yeniləndi.`); setEditing(null); }}
                    onClose={() => setEditing(null)}
                />
            )}
        </div>
    );
}

export default BlogCategories;
