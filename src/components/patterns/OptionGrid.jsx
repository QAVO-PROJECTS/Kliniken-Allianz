import './patterns.scss';
import { useId, useState } from 'react';
import ArrowDot from '../ds/ArrowDot.jsx';

/**
 * Grid of 56px option rows (Figma "Xidmət" / "Specialty Option") that each
 * call `onPick(item)`, usually to open the inquiry modal with the item filled
 * in. Long lists show `preview` rows and a "show all" toggle.
 * `items` = [{ id, name }]; `columns` = 3 (3 / 2 / 1) or 2 (2 / 2 / 1).
 */
function OptionGrid({ items, onPick, preview = 12, columns = 3, allLabel, lessLabel }) {
    const id = useId();
    const [open, setOpen] = useState(false);
    const visible = open ? items : items.slice(0, preview);

    return (
        <div className="p-option-grid-wrap">
            <ul id={id} className={`p-option-grid p-option-grid--${columns}`}>
                {visible.map((item) => (
                    <li key={item.id}>
                        <button type="button" className="p-spec-option" onClick={() => onPick(item)}>
                            {item.name}
                            <ArrowDot />
                        </button>
                    </li>
                ))}
            </ul>
            {items.length > preview && (
                <button
                    type="button"
                    className="btn btn--secondary p-option-grid__more"
                    aria-expanded={open}
                    aria-controls={id}
                    onClick={() => setOpen((v) => !v)}
                >
                    {open ? lessLabel : allLabel}
                </button>
            )}
        </div>
    );
}

export default OptionGrid;
