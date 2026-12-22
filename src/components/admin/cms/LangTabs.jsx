import "../../ds/ds.scss";
import { useId, useRef } from "react";
import { CMS_LOCALES } from "./locales.js";

/**
 * Figma "Tabs · Tərcümələr": "AZ · Tam" / "RU · Boş". `filled(lng)` says whether
 * the locale has its required text. Arrow keys move between tabs (roving tabindex).
 */
function LangTabs({ value, onChange, filled, children, label = "Tərcümələr" }) {
    const id = useId();
    const listRef = useRef(null);
    const onKey = (e) => {
        const i = CMS_LOCALES.indexOf(value);
        const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? CMS_LOCALES.length - 1 : null;
        if (next === null) return;
        e.preventDefault();
        const lng = CMS_LOCALES[(next + CMS_LOCALES.length) % CMS_LOCALES.length];
        onChange(lng);
        listRef.current.querySelector(`[data-lng="${lng}"]`)?.focus();
    };
    return (
        <div className="cms-langtabs">
            <div className="ds-tabs cms-langtabs__list" role="tablist" aria-label={label} ref={listRef} onKeyDown={onKey}>
                {CMS_LOCALES.map((lng) => (
                    <button
                        key={lng}
                        type="button"
                        role="tab"
                        data-lng={lng}
                        id={`${id}-${lng}`}
                        aria-selected={value === lng}
                        aria-controls={`${id}-panel`}
                        tabIndex={value === lng ? 0 : -1}
                        className="ds-tabs__tab"
                        onClick={() => onChange(lng)}
                    >
                        {lng.toUpperCase()} · {filled(lng) ? "Tam" : "Boş"}
                    </button>
                ))}
            </div>
            <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${value}`} className="cms-langtabs__panel">
                {children}
            </div>
        </div>
    );
}

export default LangTabs;
