import { useEffect, useId, useRef, useState } from "react";
import { ChevronDownIcon } from "../CmsIcons.jsx";

/**
 * Figma "Filter Select" + its dropdown (206:27131): label, current value, chevron.
 * The choice is a draft until "Tətbiq et"; "Sıfırla" clears it. `multiple` uses
 * checkboxes, otherwise radios.
 */
function FilterSelect({ label, options, value, onChange, multiple = true, defaultValue = [] }) {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState(value);
    const rootRef = useRef(null);
    const buttonRef = useRef(null);
    const id = useId();

    const isDefault = value.length === defaultValue.length && value.every((v) => defaultValue.includes(v));
    const shown = value.length === 0
        ? "Hamısı"
        : value.length === 1
            ? options.find((o) => o.value === value[0])?.label ?? value[0]
            : `${value.length} seçilib`;

    const close = (restore) => {
        setOpen(false);
        if (restore) buttonRef.current?.focus();
    };

    useEffect(() => {
        if (!open) return undefined;
        rootRef.current.querySelector("input:not(:disabled)")?.focus();
        const onDown = (e) => { if (!rootRef.current.contains(e.target)) setOpen(false); };
        const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(true); } };
        document.addEventListener("pointerdown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const toggle = (optionValue, checked) => {
        if (!multiple) { setDraft([optionValue]); return; }
        setDraft((d) => (checked ? [...d, optionValue] : d.filter((v) => v !== optionValue)));
    };

    return (
        <div className="cms-filter" ref={rootRef}>
            <button
                ref={buttonRef}
                type="button"
                className={`cms-filter__button${isDefault ? "" : " is-active"}`}
                aria-expanded={open}
                aria-controls={`${id}-panel`}
                onClick={() => { setDraft(value); setOpen((o) => !o); }}
            >
                <span className="cms-filter__label">{label}</span>
                <span className="cms-filter__value">{shown}</span>
                <ChevronDownIcon size={16} className="cms-filter__chevron" />
            </button>

            {open && (
                <div className="cms-filter__panel" id={`${id}-panel`} role="group" aria-label={label}>
                    {options.length === 0 ? (
                        <p className="cms-filter__empty">Hələ seçim yoxdur</p>
                    ) : (
                        <ul className="cms-filter__options">
                            {options.map((option) => (
                                <li key={option.value}>
                                    <label className="cms-check">
                                        <input
                                            type={multiple ? "checkbox" : "radio"}
                                            name={`${id}-option`}
                                            checked={draft.includes(option.value)}
                                            onChange={(e) => toggle(option.value, e.target.checked)}
                                        />
                                        <span className="cms-check__box" aria-hidden="true" />
                                        <span className="cms-check__text">{option.label}</span>
                                    </label>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="cms-filter__actions">
                        <button type="button" className="cms-text-btn" onClick={() => { onChange(defaultValue); close(true); }}>Sıfırla</button>
                        <button type="button" className="cms-btn cms-btn--primary cms-btn--sm" onClick={() => { onChange(draft); close(true); }}>Tətbiq et</button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default FilterSelect;
