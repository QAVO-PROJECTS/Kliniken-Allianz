import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    useGetAllAdditionalServicesQuery, useGetAllOtelsQuery, usePutAdditionalServiceMutation, useReorderAdditionalServicesMutation,
} from "../../../api/userApi.js";
// The edit drawer was replaced by the full-page editor (ServiceForm.jsx, Figma 237:45181).
// import CmsDrawer from "../../../components/admin/cms/CmsDrawer.jsx";
import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
// import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import { STATUS } from "../../../components/admin/cms/Publish.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { serverErrors } from "../../../components/admin/cms/serverErrors.js";
import { moveItem, useSortable } from "../../../components/admin/cms/useSortable.js";
import { ChevronDownSmIcon, ChevronUpIcon, PenIcon, ReorderIcon } from "../../../components/admin/CmsIcons.jsx";
import { breakable, pad2 } from "../countries/catalogModel.js";
import ExtrasTabs from "./ExtrasTabs.jsx";
import { LIST_ARGS, reorderBody, serviceRows, statusForm } from "./servicesModel.js";
import "../countries/countries.scss";
import "./extras.scss";

// const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

/**
 * The list's unsaved order and switches ({ items: [{ id, active }], change }). Kept outside the
 * component so they are still there when the admin comes back from a service's editor.
 */
let kept = null;

/** What the list save stored, for the "Yadda saxlanıldı" alert. */
const savedMessage = (toggled, reordered) => {
    if (!reordered && toggled.length === 1) {
        const [r] = toggled;
        return `${r.name} ${r.active ? "aktivdir — saytda göstərilir" : "deaktivdir — saytda göstərilmir"}.`;
    }
    if (!reordered) return `${toggled.length} xidmətin aktivliyi yadda saxlanıldı.`;
    return toggled.length ? "Sıra və aktivlik yadda saxlanıldı." : "Yeni sıra yadda saxlanıldı: sayt xidmətləri bu sıra ilə göstərir.";
};

/** Figma "CMS — Əlavə xidmətlər · Xidmət qrupları" (237:44277 · edit 237:45181 · tablet 237:45995 · mobile 237:46421). */
function ServiceGroups() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const { data, isLoading, isError, isFetching, refetch } = useGetAllAdditionalServicesQuery(LIST_ARGS);
    const [putService] = usePutAdditionalServiceMutation();
    const [reorderServices] = useReorderAdditionalServicesMutation();
    const { data: hotelsData } = useGetAllOtelsQuery();
    const hotelCount = Array.isArray(hotelsData?.data) ? hotelsData.data.length : null;
    const [pending, setPendingState] = useState(() => kept);
    const setPending = (next) => { kept = next; setPendingState(next); };
    const [saving, setSaving] = useState(false);
    const [failure, setFailure] = useState("");
    const [savedText, setSavedText] = useState("");

    const saved = useMemo(() => serviceRows(data), [data]);
    // The saved list with the unsaved order and switches on top (a service the API no longer has drops out).
    const rows = useMemo(() => {
        if (!pending) return saved;
        const byId = new Map(saved.map((r) => [r.id, r]));
        const list = pending.items.filter((p) => byId.has(p.id)).map((p) => ({ ...byId.get(p.id), active: p.active }));
        saved.forEach((r) => { if (!pending.items.some((p) => p.id === r.id)) list.push(r); });
        return list;
    }, [pending, saved]);
    const toggled = rows.filter((r) => r.active !== (r.status === STATUS.PUBLISHED));
    const reordered = rows.map((r) => r.id).join("|") !== saved.map((r) => r.id).join("|");
    const dirty = toggled.length > 0 || reordered;

    // Warn before a reload or tab close throws the unsaved order away.
    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const update = (items, change) => {
        setFailure("");
        setSavedText("");
        setPending({ items: items.map((r) => ({ id: r.id, active: r.active })), change });
    };
    const move = (from, to) => {
        if (saving || to < 0 || to >= rows.length) return;
        update(moveItem(rows, from, to), `${rows[from].name} → sıra ${pad2(to + 1)}.`);
    };
    const { dragging, handleProps } = useSortable(move, { disabled: saving });
    const toggle = (i, active) => update(rows.map((r, j) => (j === i ? { ...r, active } : r)),
        `${rows[i].name} ${active ? "aktiv edildi — saytda göstəriləcək" : "deaktiv edildi — saytda göstərilməyəcək"}.`);
    const note = (key) => (key === "transfer" ? "Avtomobil detalı yox" : key === "hotel" && hotelCount !== null ? `${hotelCount} otel` : "");

    // The switches are saved one by one (PUT with id + status), then the order with every service (reorder).
    const save = async () => {
        if (saving || !dirty) return;
        setSaving(true);
        setFailure("");
        let current = null;
        try {
            for (const r of toggled) {
                current = r;
                await putService(statusForm(r.id, r.active ? STATUS.PUBLISHED : STATUS.DRAFT)).unwrap();
            }
            current = null;
            if (reordered) await reorderServices(reorderBody(rows)).unwrap();
            await refetch();
            setSavedText(savedMessage(toggled, reordered));
            setPending(null);
        } catch (error) {
            const { fields, failure: text } = serverErrors(error, {});
            const message = Object.values(fields).join(" ") || text;
            setFailure(current ? `${current.name}: ${message}` : message);
            refetch();
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="cms-page">
            <title>Əlavə xidmətlər | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Əlavə xidmətlər</h1>
                    <p aria-live="polite">{data ? `${rows.length} xidmət qrupu · ` : ""}sıra ictimai /az/services/additional səhifəsini idarə edir</p>
                </div>
            </div>
            <ExtrasTabs />
            <SavedAlert text={savedText || state?.flash || ""} />

            {/* The preview warning went away with the API (GET / PUT / reorder on /AdditionalService/*).
            <div className="cms-alert cms-alert--warning">
                <AlertIcon size={18} />
                <div>
                    <strong>Yalnız önizləmə</strong>
                    <p>Xidmət qruplarının API-si backend-də hələ yoxdur. Siyahı saytın hazırkı məzmunundandır; dəyişikliklər yadda saxlanmır. Otellər tabı real məlumatla işləyir.</p>
                </div>
            </div>
            */}

            {isLoading ? <div className="cms-sort-skeleton" aria-busy="true" /> : isError && !data ? (
                <div className="cms-card cms-empty" role="alert">
                    <h2>Xidmətləri yükləmək alınmadı</h2>
                    <p>Server cavab vermədi. Bir az sonra yenidən cəhd edin.</p>
                    <button type="button" className="cms-btn cms-btn--outline" onClick={() => refetch()} disabled={isFetching}>Yenidən yüklə</button>
                </div>
            ) : rows.length === 0 ? (
                <div className="cms-card cms-empty">
                    <h2>Xidmət yoxdur</h2>
                    <p>Backend-də əlavə xidmət tapılmadı.</p>
                </div>
            ) : (
                <div className="cms-sort" data-sort-list role="table" aria-label="Xidmət qrupları" aria-busy={saving || undefined}>
                    <div className="cms-sort__head" role="row">
                        <span role="columnheader" className="cms-sort__c-handle"><span className="visually-hidden">Tutacaq</span></span>
                        <span role="columnheader" className="cms-sort__c-order">Sıra</span>
                        <span role="columnheader" className="cms-sort__c-name">Xidmət qrupu</span>
                        <span role="columnheader" className="cms-sort__c-slug">Slug</span>
                        <span role="columnheader" className="cms-sort__c-info">Qeyd</span>
                        <span role="columnheader" className="cms-sort__c-locales">Tərcümələr</span>
                        <span role="columnheader" className="cms-sort__c-active">Aktiv</span>
                        <span role="columnheader" className="cms-sort__c-actions">Əməliyyatlar</span>
                    </div>
                    {rows.map((g, i) => (
                        <div key={g.id} role="row" data-sort-item className={`cms-sort__row${dragging === i ? " is-dragging" : ""}${g.active ? "" : " is-off"}`}>
                            <span role="cell" className="cms-sort__c-handle">
                                <button type="button" className="cms-handle" aria-label={`${g.name}: sürüşdürərək və ya ↑ / ↓ ilə sıranı dəyiş`} {...handleProps(i)}><ReorderIcon size={20} /></button>
                            </span>
                            <span role="cell" className="cms-sort__c-order">{pad2(i + 1)}</span>
                            <span role="cell" className="cms-sort__c-name">{g.name}</span>
                            <span role="cell" className="cms-sort__c-slug">{g.slug || <span className="cms-missing">—</span>}</span>
                            <span role="cell" className="cms-sort__c-info">{note(g.key) || <span className="cms-missing">—</span>}</span>
                            <span role="cell" className="cms-sort__c-locales"><LocaleBadges values={g.names} /></span>
                            {/* Figma mobile (237:46421): "slug · note" under the name. */}
                            <span role="cell" className="cms-sort__c-meta">{[g.slug, note(g.key), missingLocales(g.names)].filter(Boolean).map(breakable).join(" · ")}</span>
                            <span role="cell" className="cms-sort__c-active">
                                <CmsToggle checked={g.active} label={g.active ? "Aktiv" : "Deaktiv"} srLabel={`${g.name} saytda göstərilir`}
                                    disabled={saving} onChange={(v) => toggle(i, v)} />
                            </span>
                            <span role="cell" className="cms-sort__c-actions">
                                <button type="button" className="cms-icon-btn cms-only-wide" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`${g.name}: yuxarı köçür`}><ChevronUpIcon /></button>
                                <button type="button" className="cms-icon-btn cms-only-wide" onClick={() => move(i, i + 1)} disabled={i === rows.length - 1} aria-label={`${g.name}: aşağı köçür`}><ChevronDownSmIcon /></button>
                                <button type="button" className="cms-icon-btn" onClick={() => navigate(`/admin/additional-services/${g.id}`)} aria-label={`${g.name}: redaktə et`}><PenIcon /></button>
                            </span>
                        </div>
                    ))}
                </div>
            )}

            {dirty && (
                <UnsavedBar message={failure || pending?.change || "Yadda saxlanmamış dəyişikliklər var."}
                    onCancel={() => { setFailure(""); setPending(null); }} onSave={save} saving={saving} />
            )}
        </div>
    );
}

/* Replaced by the full-page editor (ServiceForm.jsx, Figma 237:45181), which saves to the API.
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
*/

export default ServiceGroups;
