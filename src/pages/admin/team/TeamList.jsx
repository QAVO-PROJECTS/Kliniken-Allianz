import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
    useGetAllTeamMembersQuery, usePutTeamMemberMutation, useReorderTeamMembersMutation,
} from "../../../api/userApi.js";
import { TEAM_API_READY } from "../../../features/team/teamApi.js";
import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import { STATUS } from "../../../components/admin/cms/Publish.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { serverErrors } from "../../../components/admin/cms/serverErrors.js";
import { moveItem, useSortable } from "../../../components/admin/cms/useSortable.js";
import {
    AlertIcon, ChevronDownSmIcon, ChevronUpIcon, PenIcon, PlusIcon, ReorderIcon, TeamIcon,
} from "../../../components/admin/CmsIcons.jsx";
import { breakable, pad2 } from "../countries/catalogModel.js";
import { memberRows, reorderBody, siteGap, statusForm } from "./teamModel.js";
import "../countries/countries.scss";
import "./team.scss";

/** The list's unsaved order and switches, kept while the admin opens a member and comes back. */
let kept = null;

const savedMessage = (toggled, reordered) => {
    if (!reordered && toggled.length === 1) {
        const [r] = toggled;
        return `${r.name} ${r.active ? "dərc olundu — Haqqımızda səhifəsində göstərilir" : "qaralamaya keçdi — saytda göstərilmir"}.`;
    }
    if (!reordered) return `${toggled.length} üzvün statusu yadda saxlanıldı.`;
    return toggled.length ? "Sıra və status yadda saxlanıldı." : "Yeni sıra yadda saxlanıldı: sayt komandanı bu sıra ilə göstərir.";
};

/**
 * CMS "Komandamız · Siyahı". No Figma frame: built from the sortable list of "Əlavə xidmətlər"
 * (237:44277 · tablet 237:45995 · mobile 237:46421) with a 4:5 photo column, because the site's
 * team block (About, 155:20116) shows the members in this order.
 */
function TeamList() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const { data, isLoading, isError, isFetching, refetch } = useGetAllTeamMembersQuery();
    const [putMember] = usePutTeamMemberMutation();
    const [reorderMembers] = useReorderTeamMembersMutation();
    const [pending, setPendingState] = useState(() => kept);
    const setPending = (next) => { kept = next; setPendingState(next); };
    const [saving, setSaving] = useState(false);
    const [failure, setFailure] = useState("");
    const [savedText, setSavedText] = useState("");

    const saved = useMemo(() => memberRows(data), [data]);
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
    const shown = rows.filter((r) => r.active && r.photo).length;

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
        `${rows[i].name} ${active ? "dərc olunacaq — saytda göstəriləcək" : "qaralamaya keçəcək — saytda göstərilməyəcək"}.`);

    // Switches one by one (PUT id + status), then the whole order (reorder).
    const save = async () => {
        if (saving || !dirty) return;
        setSaving(true);
        setFailure("");
        let current = null;
        try {
            for (const r of toggled) {
                current = r;
                await putMember(statusForm(r.id, r.active ? STATUS.PUBLISHED : STATUS.DRAFT)).unwrap();
            }
            current = null;
            if (reordered) await reorderMembers(reorderBody(rows)).unwrap();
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
        <div className="cms-page cms-team">
            <title>Komandamız | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Komandamız</h1>
                    <p aria-live="polite">
                        {data ? `${rows.length} üzv · ${shown} saytda · ` : ""}sıra Haqqımızda səhifəsindəki komanda blokunu idarə edir
                    </p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/team/new" className="cms-btn cms-btn--primary cms-btn--md"><PlusIcon size={20} />Yeni üzv</Link>
                </div>
            </div>

            {!TEAM_API_READY && (
                <div className="cms-alert cms-alert--warning">
                    <AlertIcon size={18} />
                    <div>
                        <strong>Önizləmə: backend endpointi hələ hazır deyil</strong>
                        <p>Komanda üzvləri hələlik yalnız bu brauzerdə saxlanılır. Haqqımızda səhifəsində onları yalnız siz görürsünüz; endpoint qoşulandan sonra burada yenidən əlavə edin.</p>
                    </div>
                </div>
            )}
            <SavedAlert text={savedText || state?.flash || ""} />

            {isLoading ? <div className="cms-sort-skeleton" aria-busy="true" /> : isError && !data ? (
                <div className="cms-card cms-empty" role="alert">
                    <h2>Komandanı yükləmək alınmadı</h2>
                    <p>Server cavab vermədi. Bir az sonra yenidən cəhd edin.</p>
                    <button type="button" className="cms-btn cms-btn--outline" onClick={() => refetch()} disabled={isFetching}>Yenidən yüklə</button>
                </div>
            ) : rows.length === 0 ? (
                <div className="cms-card cms-empty">
                    <span className="cms-empty__icon" aria-hidden="true"><TeamIcon size={24} /></span>
                    <h2>Hələ komanda üzvü yoxdur</h2>
                    <p>İlk üzvü əlavə edin: şəkil, ad və vəzifə. Haqqımızda səhifəsindəki komanda bloku yalnız dərc olunmuş üzv olduqda görünür.</p>
                    <Link to="/admin/team/new" className="cms-btn cms-btn--primary">Yeni üzv</Link>
                </div>
            ) : (
                <div className="cms-sort cms-sort--team" data-sort-list role="table" aria-label="Komanda üzvləri" aria-busy={saving || undefined}>
                    <div className="cms-sort__head" role="row">
                        <span role="columnheader" className="cms-sort__c-handle"><span className="visually-hidden">Tutacaq</span></span>
                        <span role="columnheader" className="cms-sort__c-order">Sıra</span>
                        <span role="columnheader" className="cms-sort__c-photo"><span className="visually-hidden">Şəkil</span></span>
                        <span role="columnheader" className="cms-sort__c-name">Ad və soyad</span>
                        <span role="columnheader" className="cms-sort__c-info">Vəzifə</span>
                        <span role="columnheader" className="cms-sort__c-locales">Tərcümələr</span>
                        <span role="columnheader" className="cms-sort__c-active">Dərc</span>
                        <span role="columnheader" className="cms-sort__c-actions">Əməliyyatlar</span>
                    </div>
                    {rows.map((m, i) => {
                        const gap = siteGap(m);
                        return (
                            <div key={m.id} role="row" data-sort-item className={`cms-sort__row${dragging === i ? " is-dragging" : ""}${m.active ? "" : " is-off"}`}>
                                <span role="cell" className="cms-sort__c-handle">
                                    <button type="button" className="cms-handle" aria-label={`${m.name}: sürüşdürərək və ya ↑ / ↓ ilə sıranı dəyiş`} {...handleProps(i)}><ReorderIcon size={20} /></button>
                                </span>
                                <span role="cell" className="cms-sort__c-order">{pad2(i + 1)}</span>
                                <span role="cell" className="cms-sort__c-photo">
                                    <span className="cms-team-thumb">{m.photo && <img src={m.photo} alt="" loading="lazy" decoding="async" width="40" height="50" />}</span>
                                </span>
                                <span role="cell" className="cms-sort__c-name">
                                    <span translate="no">{m.name}</span>
                                    {m.active && gap && <span className="cms-team-gap">{gap}</span>}
                                </span>
                                <span role="cell" className="cms-sort__c-info">{m.position || <span className="cms-missing">—</span>}</span>
                                <span role="cell" className="cms-sort__c-locales"><LocaleBadges values={m.positions} /></span>
                                <span role="cell" className="cms-sort__c-meta">
                                    {[m.position, gap || missingLocales(m.positions)].filter(Boolean).map(breakable).join(" · ")}
                                </span>
                                <span role="cell" className="cms-sort__c-active">
                                    <CmsToggle checked={m.active} label={m.active ? "Dərc olunub" : "Qaralama"} srLabel={`${m.name} saytda göstərilir`}
                                        disabled={saving} onChange={(v) => toggle(i, v)} />
                                </span>
                                <span role="cell" className="cms-sort__c-actions">
                                    <button type="button" className="cms-icon-btn cms-only-wide" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`${m.name}: yuxarı köçür`}><ChevronUpIcon /></button>
                                    <button type="button" className="cms-icon-btn cms-only-wide" onClick={() => move(i, i + 1)} disabled={i === rows.length - 1} aria-label={`${m.name}: aşağı köçür`}><ChevronDownSmIcon /></button>
                                    <button type="button" className="cms-icon-btn" onClick={() => navigate(`/admin/team/${m.id}`)} aria-label={`${m.name}: redaktə et`}><PenIcon /></button>
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}
            {rows.length > 0 && <p className="cms-panel__hint">Saytda yalnız dərc olunmuş və şəkli olan üzvlər göstərilir. Sıranı dəyişmək üçün sətri sürüşdürün və ya ↑ / ↓ düymələrindən istifadə edin.</p>}

            {dirty && (
                <UnsavedBar message={failure || pending?.change || "Yadda saxlanmamış dəyişikliklər var."}
                    onCancel={() => { setFailure(""); setPending(null); }} onSave={save} saving={saving} />
            )}
        </div>
    );
}

export default TeamList;
