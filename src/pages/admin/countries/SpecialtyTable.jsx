import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { useSortable } from "../../../components/admin/cms/useSortable.js";
import { ChevronDownSmIcon, ChevronUpIcon, PenIcon, PlusIcon, RestoreIcon, ReorderIcon } from "../../../components/admin/CmsIcons.jsx";
import { breakable, pad2 } from "./catalogModel.js";

/**
 * Figma "İxtisaslar" card: sortable rows with toggle, ↑/↓ and edit. `tail` is a
 * fixed last row (Azerbaijan's "Digər" group) that never moves.
 */
function SpecialtyTable({
    id, title, hint, items, slugPrefix = "", showNote = false, tail,
    onMove, onToggle, onEdit, onAdd, addLabel = "İxtisas əlavə et", onRestore,
}) {
    const { dragging, handleProps } = useSortable(onMove);
    const rows = [...items.map((item, i) => ({ item, i })), ...(tail ? [{ item: tail, i: items.length, fixed: true }] : [])];

    return (
        <section className="cms-card cms-panel" aria-labelledby={id}>
            <div className="cms-panel__head cms-panel__head--wrap">
                <div className="cms-panel__titles">
                    <h2 id={id}>{title}</h2>
                    <p className="cms-panel__hint">{hint}</p>
                </div>
                <div className="cms-panel__tools">
                    {onRestore && (
                        <button type="button" className="cms-text-btn cms-text-btn--icon" onClick={onRestore}>
                            <RestoreIcon size={20} />İlkin sıranı bərpa et
                        </button>
                    )}
                    <button type="button" className="cms-btn cms-btn--outline" onClick={onAdd}>
                        <PlusIcon size={20} />{addLabel}
                    </button>
                </div>
            </div>

            <div className={`cms-sort cms-sort--specialties${showNote ? " has-note" : ""}`} data-sort-list role="table" aria-label={title}>
                <div className="cms-sort__head" role="row">
                    <span role="columnheader" className="cms-sort__c-handle"><span className="visually-hidden">Tutacaq</span></span>
                    <span role="columnheader" className="cms-sort__c-order">Sıra</span>
                    <span role="columnheader" className="cms-sort__c-name">İxtisas</span>
                    <span role="columnheader" className="cms-sort__c-slug">Slug</span>
                    {showNote && <span role="columnheader" className="cms-sort__c-info">Qeyd</span>}
                    <span role="columnheader" className="cms-sort__c-locales">Tərcümələr</span>
                    <span role="columnheader" className="cms-sort__c-active">Aktiv</span>
                    <span role="columnheader" className="cms-sort__c-actions">Əməliyyatlar</span>
                </div>
                {rows.map(({ item, i, fixed }) => {
                    const name = item.names.az;
                    return (
                        <div
                            key={item.id}
                            role="row"
                            data-sort-item={fixed ? undefined : ""}
                            className={`cms-sort__row${dragging === i ? " is-dragging" : ""}${item.active ? "" : " is-off"}${fixed ? " is-fixed" : ""}`}
                        >
                            <span role="cell" className="cms-sort__c-handle">
                                {fixed ? (
                                    <span className="cms-handle is-locked" title="Həmişə sonuncu"><ReorderIcon size={20} /></span>
                                ) : (
                                    <button type="button" className="cms-handle" aria-label={`${name}: sürüşdürərək və ya ↑ / ↓ ilə sıranı dəyiş`} {...handleProps(i)}>
                                        <ReorderIcon size={20} />
                                    </button>
                                )}
                            </span>
                            <span role="cell" className="cms-sort__c-order">{pad2(i + 1)}</span>
                            <span role="cell" className="cms-sort__c-name">{name}</span>
                            <span role="cell" className="cms-sort__c-slug">{slugPrefix}{item.slug}</span>
                            {showNote && <span role="cell" className="cms-sort__c-info">{item.note || <span className="cms-missing">—</span>}</span>}
                            <span role="cell" className="cms-sort__c-locales"><LocaleBadges values={item.names} /></span>
                            <span role="cell" className="cms-sort__c-meta">
                                {[`${slugPrefix}${item.slug}`, showNote ? item.note : "", missingLocales(item.names)].filter(Boolean).map(breakable).join(" · ")}
                            </span>
                            <span role="cell" className="cms-sort__c-active">
                                <CmsToggle checked={item.active} onChange={(v) => onToggle(i, v, fixed)} label={item.active ? "Aktiv" : "Deaktiv"} srLabel={`${name} aktivdir`} />
                            </span>
                            <span role="cell" className="cms-sort__c-actions">
                                <button type="button" className="cms-icon-btn cms-only-wide" onClick={() => onMove(i, i - 1)} disabled={fixed || i === 0} aria-label={`${name}: yuxarı köçür`}>
                                    <ChevronUpIcon />
                                </button>
                                <button type="button" className="cms-icon-btn cms-only-wide" onClick={() => onMove(i, i + 1)} disabled={fixed || i === items.length - 1} aria-label={`${name}: aşağı köçür`}>
                                    <ChevronDownSmIcon />
                                </button>
                                <button type="button" className="cms-icon-btn" onClick={() => onEdit(i, fixed)} aria-label={`${name}: redaktə et`}>
                                    <PenIcon />
                                </button>
                            </span>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

export default SpecialtyTable;
