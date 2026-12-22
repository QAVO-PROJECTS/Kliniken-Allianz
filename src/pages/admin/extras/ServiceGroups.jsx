import { useId, useState } from "react";
import { useGetAllOtelsQuery } from "../../../api/userApi.js";
import CmsDrawer from "../../../components/admin/cms/CmsDrawer.jsx";
import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { moveItem, useSortable } from "../../../components/admin/cms/useSortable.js";
import { AlertIcon, ChevronDownSmIcon, ChevronUpIcon, PenIcon, ReorderIcon } from "../../../components/admin/CmsIcons.jsx";
import { breakable, pad2 } from "../countries/catalogModel.js";
import ExtrasTabs from "./ExtrasTabs.jsx";
import { BLOCKED_REASON, GROUPS_API_READY, groups, useGroups } from "./servicesModel.js";
import "../countries/countries.scss";
import "./extras.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

/** Figma "CMS — Əlavə xidmətlər · Xidmət qrupları" (237:44277 · edit 237:45181 · tablet 237:45995 · mobile 237:46421). */
function ServiceGroups() {
    const { draft, ready, dirty, change } = useGroups();
    const { data: hotelsData } = useGetAllOtelsQuery();
    const hotelCount = Array.isArray(hotelsData?.data) ? hotelsData.data.length : null;
    const [editing, setEditing] = useState(null);

    const move = (from, to) => {
        if (to < 0 || to >= draft.length) return;
        groups.update((d) => moveItem(d, from, to), `${draft[from].titles.az} → sıra ${pad2(to + 1)}.`);
    };
    const { dragging, handleProps } = useSortable(move);
    const note = (key) => (key === "transfer" ? "Avtomobil detalı yox" : key === "hotel" && hotelCount !== null ? `${hotelCount} otel` : "");

    return (
        <div className="cms-page">
            <title>Əlavə xidmətlər | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Əlavə xidmətlər</h1>
                    <p>{ready ? `${draft.length} xidmət qrupu · ` : ""}sıra ictimai /az/services/additional səhifəsini idarə edir</p>
                </div>
            </div>
            <ExtrasTabs />

            <div className="cms-alert cms-alert--warning">
                <AlertIcon size={18} />
                <div>
                    <strong>Yalnız önizləmə</strong>
                    <p>Xidmət qruplarının API-si backend-də hələ yoxdur. Siyahı saytın hazırkı məzmunundandır; dəyişikliklər yadda saxlanmır. Otellər tabı real məlumatla işləyir.</p>
                </div>
            </div>

            {!ready ? <div className="cms-sort-skeleton" aria-busy="true" /> : (
                <div className="cms-sort" data-sort-list role="table" aria-label="Xidmət qrupları">
                    <div className="cms-sort__head" role="row">
                        <span role="columnheader" className="cms-sort__c-handle"><span className="visually-hidden">Tutacaq</span></span>
                        <span role="columnheader" className="cms-sort__c-order">Sıra</span>
                        <span role="columnheader" className="cms-sort__c-name">Xidmət qrupu</span>
                        <span role="columnheader" className="cms-sort__c-slug">Açar</span>
                        <span role="columnheader" className="cms-sort__c-info">Qeyd</span>
                        <span role="columnheader" className="cms-sort__c-locales">Tərcümələr</span>
                        <span role="columnheader" className="cms-sort__c-active">Aktiv</span>
                        <span role="columnheader" className="cms-sort__c-actions">Əməliyyatlar</span>
                    </div>
                    {draft.map((g, i) => (
                        <div key={g.key} role="row" data-sort-item className={`cms-sort__row${dragging === i ? " is-dragging" : ""}${g.active ? "" : " is-off"}`}>
                            <span role="cell" className="cms-sort__c-handle">
                                <button type="button" className="cms-handle" aria-label={`${g.titles.az}: sürüşdürərək və ya ↑ / ↓ ilə sıranı dəyiş`} {...handleProps(i)}><ReorderIcon size={20} /></button>
                            </span>
                            <span role="cell" className="cms-sort__c-order">{pad2(i + 1)}</span>
                            <span role="cell" className="cms-sort__c-name">{g.titles.az}</span>
                            <span role="cell" className="cms-sort__c-slug">{g.key}</span>
                            <span role="cell" className="cms-sort__c-info">{note(g.key) || <span className="cms-missing">—</span>}</span>
                            <span role="cell" className="cms-sort__c-locales"><LocaleBadges values={g.titles} /></span>
                            <span role="cell" className="cms-sort__c-meta">{[note(g.key), missingLocales(g.titles)].filter(Boolean).map(breakable).join(" · ") || g.key}</span>
                            <span role="cell" className="cms-sort__c-active">
                                <CmsToggle checked={g.active} label={g.active ? "Aktiv" : "Deaktiv"} srLabel={`${g.titles.az} saytda göstərilir`}
                                    onChange={(v) => groups.update((d) => { d[i].active = v; return d; }, `${g.titles.az} ${v ? "aktiv edildi — saytda göstəriləcək" : "deaktiv edildi — saytda göstərilməyəcək"}.`)} />
                            </span>
                            <span role="cell" className="cms-sort__c-actions">
                                <button type="button" className="cms-icon-btn cms-only-wide" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`${g.titles.az}: yuxarı köçür`}><ChevronUpIcon /></button>
                                <button type="button" className="cms-icon-btn cms-only-wide" onClick={() => move(i, i + 1)} disabled={i === draft.length - 1} aria-label={`${g.titles.az}: aşağı köçür`}><ChevronDownSmIcon /></button>
                                <button type="button" className="cms-icon-btn" onClick={() => setEditing(i)} aria-label={`${g.titles.az}: redaktə et`}><PenIcon /></button>
                            </span>
                        </div>
                    ))}
                </div>
            )}

            {dirty && (
                <UnsavedBar message={change || "Yadda saxlanmamış dəyişikliklər var."} onCancel={() => groups.reset()} onSave={() => {}}
                    canSave={GROUPS_API_READY} blockedReason={BLOCKED_REASON} />
            )}
            {editing !== null && (
                <GroupDrawer
                    group={draft[editing]}
                    index={editing}
                    onSave={(value) => {
                        groups.update((d) => { d[editing] = { ...d[editing], ...value }; return d; }, `${value.titles.az} yeniləndi.`);
                        setEditing(null);
                    }}
                    onClose={() => setEditing(null)}
                />
            )}
        </div>
    );
}

function GroupDrawer({ group, index, onSave, onClose }) {
    const [value, setValue] = useState({ titles: { ...group.titles }, descriptions: { ...group.descriptions } });
    const [lng, setLng] = useState("az");
    const [error, setError] = useState("");
    const id = useId();
    const setText = (field, v) => setValue((s) => ({ ...s, [field]: { ...s[field], [lng]: v } }));

    return (
        <CmsDrawer
            title="Xidmət qrupunu redaktə et"
            subtitle={`Əlavə xidmətlər · sıra ${pad2(index + 1)}`}
            onClose={onClose}
            footer={(
                <>
                    <button type="button" className="cms-text-btn cms-drawer__cancel" onClick={onClose}>Ləğv et</button>
                    <button type="submit" form={`${id}-form`} className="cms-btn cms-btn--primary cms-btn--lg">Yadda saxla</button>
                </>
            )}
        >
            <form id={`${id}-form`} className="cms-form" noValidate onSubmit={(e) => {
                e.preventDefault();
                if (!value.titles.az.trim()) { setLng("az"); setError("Qrup adını daxil edin"); return; }
                onSave(value);
            }}>
                <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(value.titles[l].trim())}>
                    <div className="cms-form">
                        <div className="cms-input">
                            <label htmlFor={`${id}-t-${lng}`}>Qrup adı ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                            <input id={`${id}-t-${lng}`} value={value.titles[lng]} dir={lng === "ar" ? "rtl" : undefined}
                                onChange={(e) => { setText("titles", e.target.value); setError(""); }}
                                aria-invalid={lng === "az" && error ? true : undefined} aria-describedby={lng === "az" && error ? `${id}-err` : undefined} />
                            {lng === "az" && error && <p className="cms-field-error" id={`${id}-err`}><AlertIcon size={16} />{error}</p>}
                        </div>
                        <div className="cms-input">
                            <label htmlFor={`${id}-d-${lng}`}>Qısa mətn ({LABEL[lng]})</label>
                            <textarea id={`${id}-d-${lng}`} rows={4} value={value.descriptions[lng]} dir={lng === "ar" ? "rtl" : undefined}
                                onChange={(e) => setText("descriptions", e.target.value)} />
                            <p className="cms-input__hint">Kartda başlığın altında göstərilir. Yalnız təsdiqlənmiş mətn.</p>
                        </div>
                    </div>
                </LangTabs>
            </form>
        </CmsDrawer>
    );
}

export default ServiceGroups;
