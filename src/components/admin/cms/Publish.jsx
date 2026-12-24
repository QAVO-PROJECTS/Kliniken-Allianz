import { AlertIcon } from "../CmsIcons.jsx";

/** API publish status values (`status` in create-* / update-*). */
export const STATUS = Object.freeze({ DRAFT: "Draft", PUBLISHED: "Published", DEACTIVATED: "Deactivated" });

const OPTIONS = [
    { value: STATUS.DRAFT, label: "Qaralama" },
    { value: STATUS.PUBLISHED, label: "Dərc olunub" },
];
/** Reviews also have "Deaktiv" (Figma 241:49014): taken off the site instead of deleted. */
const WITH_DEACTIVATED = [...OPTIONS, { value: STATUS.DEACTIVATED, label: "Deaktiv" }];

/** Figma "Publish Badge": green "Dərc olunub", amber "Qaralama", grey "Deaktiv" (reviews 241:48187). */
export function PublishBadge({ status }) {
    if (status === STATUS.DEACTIVATED) return <span className="cms-publish cms-publish--off">Deaktiv</span>;
    const draft = status === STATUS.DRAFT;
    return <span className={`cms-publish${draft ? " cms-publish--draft" : ""}`}>{draft ? "Qaralama" : "Dərc olunub"}</span>;
}

/**
 * Figma "Card · Dərc" body: the Qaralama / Dərc olunub radios and "Sıra".
 * Render it as the direct child of the card (`.cms-panel > fieldset`).
 * `order` is a string of digits ("" = not set); the API counts from 1. Without `onOrder`
 * (the blog form has no "Sıra") only the radios are rendered; `children` follow them.
 * `withDeactivated` adds the third radio, "Deaktiv" (reviews).
 */
export function PublishFields({ id, status, onStatus, order, onOrder, orderHint, orderError, withDeactivated = false, children }) {
    return (
        <fieldset>
            <legend className="visually-hidden">Dərc vəziyyəti</legend>
            <div className="cms-radios">
                {(withDeactivated ? WITH_DEACTIVATED : OPTIONS).map((o) => (
                    <label key={o.value} className={`cms-radio${status === o.value ? " is-checked" : ""}`}>
                        <input type="radio" name={`${id}-pub`} value={o.value} checked={status === o.value} onChange={() => onStatus(o.value)} />
                        <span className="cms-radio__dot" aria-hidden="true" />{o.label}
                    </label>
                ))}
            </div>
            {onOrder && <div className="cms-input">
                <label htmlFor={`${id}-order`}>Sıra</label>
                <input id={`${id}-order`} inputMode="numeric" maxLength={4} placeholder="—" value={order}
                    onChange={(e) => onOrder(e.target.value.replace(/\D/g, ""))}
                    aria-invalid={orderError ? true : undefined}
                    aria-describedby={orderError ? `${id}-order-err` : orderHint ? `${id}-order-hint` : undefined} />
                {orderError && <p className="cms-field-error" id={`${id}-order-err`}><AlertIcon size={16} />{orderError}</p>}
                {orderHint && <p className="cms-input__hint" id={`${id}-order-hint`}>{orderHint}</p>}
            </div>}
            {children}
        </fieldset>
    );
}
