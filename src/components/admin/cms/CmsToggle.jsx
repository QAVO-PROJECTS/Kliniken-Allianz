import { useId } from "react";

/**
 * Figma "Toggle" (48×28, role=switch). `label` is the visible text next to it;
 * it names the switch unless `srLabel` gives a fuller name.
 */
function CmsToggle({ checked, onChange, label, srLabel, disabled = false, id }) {
    const labelId = useId();
    return (
        <span className="cms-toggle">
            <button
                id={id}
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={srLabel}
                aria-labelledby={!srLabel && label ? labelId : undefined}
                className="cms-toggle__switch"
                onClick={() => onChange(!checked)}
                disabled={disabled}
            >
                <span className="cms-toggle__knob" aria-hidden="true" />
            </button>
            {label && <span className="cms-toggle__label" id={labelId} aria-hidden={srLabel ? true : undefined}>{label}</span>}
        </span>
    );
}

export default CmsToggle;
