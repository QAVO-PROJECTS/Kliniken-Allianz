import { PenIcon, PlusIcon } from "../CmsIcons.jsx";

const TrashIcon = () => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M13.667 4H2.333M12.556 5.667l-.307 4.6c-.118 1.77-.177 2.655-.754 3.194-.576.54-1.463.54-3.237.54h-.516c-1.774 0-2.66 0-3.237-.54-.577-.54-.636-1.424-.754-3.194l-.307-4.6M6.333 7.333l.334 3.334M9.667 7.333l-.334 3.334" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M4.333 4h.073a1.333 1.333 0 0 0 1.226-.882l.023-.067.064-.194c.055-.165.083-.248.12-.318a1 1 0 0 1 .73-.526C6.646 2 6.733 2 6.907 2h2.186c.174 0 .261 0 .34.013a1 1 0 0 1 .728.526c.037.07.065.153.12.318l.065.194.022.067c.162.47.6.874 1.227.882h.072" stroke="currentColor" strokeWidth="1.5" />
    </svg>
);

/**
 * Figma "Repeater Item" list: number, title, subtitle, edit and delete, then an
 * add button. Items marked `isNew` get the brand outline ("yadda saxlanmayıb").
 */
function RepeaterList({ items, onEdit, onRemove, onAdd, addLabel, addDisabled, addHint, emptyText }) {
    return (
        <div className="cms-repeater">
            {items.length === 0 && emptyText && <p className="cms-panel__hint">{emptyText}</p>}
            {items.length > 0 && (
                <ol className="cms-repeater__list">
                    {items.map((item, i) => (
                        <li key={item.key} className={`cms-repeater__item${item.isNew ? " is-new" : ""}`}>
                            <span className="cms-repeater__num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                            <span className="cms-repeater__text">
                                <strong>{item.title}</strong>
                                {item.subtitle && <span>{item.subtitle}</span>}
                            </span>
                            <button type="button" className="cms-icon-btn" onClick={() => onEdit(i)} aria-label={`${item.title}: redaktə et`}><PenIcon /></button>
                            <button type="button" className="cms-icon-btn" onClick={() => onRemove(i)} aria-label={`${item.title}: sil`}><TrashIcon /></button>
                        </li>
                    ))}
                </ol>
            )}
            <div className="cms-repeater__add">
                <button type="button" className="cms-btn cms-btn--outline" onClick={onAdd} disabled={addDisabled}>
                    <PlusIcon size={20} />{addLabel}
                </button>
                {addDisabled && addHint && <span className="cms-panel__hint">{addHint}</span>}
            </div>
        </div>
    );
}

export default RepeaterList;
