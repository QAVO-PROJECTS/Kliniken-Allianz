import { InfoIcon } from "../CmsIcons.jsx";

/**
 * Figma "Unsaved Changes Bar": sticks to the bottom of the viewport while there
 * are unsaved edits. `canSave` false keeps the button visible but inactive, with
 * `blockedReason` read out next to it.
 */
function UnsavedBar({ message, onCancel, onSave, canSave = true, saving = false, blockedReason }) {
    return (
        <div className="cms-unsaved" role="status">
            <InfoIcon size={20} />
            <p className="cms-unsaved__text">
                {message}
                {!canSave && blockedReason && <span className="cms-unsaved__note">{blockedReason}</span>}
            </p>
            <div className="cms-unsaved__actions">
                <button type="button" className="cms-text-btn" onClick={onCancel}>Ləğv et</button>
                <button
                    type="button"
                    className="cms-btn cms-btn--primary"
                    onClick={() => canSave && !saving && onSave()}
                    aria-disabled={!canSave || saving || undefined}
                    aria-busy={saving || undefined}
                >
                    {saving ? "Yadda saxlanılır…" : "Yadda saxla"}
                </button>
            </div>
        </div>
    );
}

export default UnsavedBar;
