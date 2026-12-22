import { useId, useState } from "react";
import CmsDrawer from "../../../components/admin/cms/CmsDrawer.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import { AlertIcon, ChevronDownIcon } from "../../../components/admin/CmsIcons.jsx";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

/**
 * Panel for one repeater item: a text per language (room description or service
 * name), plus an optional type select (room type). AZ is required.
 */
function TextDrawer({ title, subtitle, fieldLabel, multiline = false, initial, types, initialType, onSave, onClose }) {
    const [value, setValue] = useState(initial);
    const [type, setType] = useState(initialType ?? types?.[0]?.value ?? "");
    const [lng, setLng] = useState("az");
    const [error, setError] = useState("");
    const id = useId();

    const submit = (e) => {
        e.preventDefault();
        // React bubbles events through the portal: keep this submit out of the page form.
        e.stopPropagation();
        if (!value.az.trim()) {
            setLng("az");
            setError(`${fieldLabel} (AZ) boş ola bilməz`);
            requestAnimationFrame(() => document.getElementById(`${id}-az`)?.focus());
            return;
        }
        onSave(value, type);
    };
    const Field = multiline ? "textarea" : "input";

    return (
        <CmsDrawer
            title={title}
            subtitle={subtitle}
            onClose={onClose}
            footer={(
                <>
                    <button type="button" className="cms-text-btn cms-drawer__cancel" onClick={onClose}>Ləğv et</button>
                    <button type="submit" form={`${id}-form`} className="cms-btn cms-btn--primary cms-btn--lg">Yadda saxla</button>
                </>
            )}
        >
            <form id={`${id}-form`} className="cms-form" onSubmit={submit} noValidate>
                {types && (
                    <div className="cms-input">
                        <label htmlFor={`${id}-type`}>Otaq tipi</label>
                        <span className="cms-select">
                            <select id={`${id}-type`} value={type} onChange={(e) => setType(e.target.value)} disabled={types.length < 2}>
                                {types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                            </select>
                            <ChevronDownIcon size={16} />
                        </span>
                        <p className="cms-input__hint">API üç sabit otaq tipi saxlayır: Standart, Comfort, VIP.</p>
                    </div>
                )}
                <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(value[l].trim())}>
                    <div className="cms-input">
                        <label htmlFor={`${id}-${lng}`}>{fieldLabel} ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                        <Field
                            id={`${id}-${lng}`}
                            rows={multiline ? 6 : undefined}
                            value={value[lng]}
                            dir={lng === "ar" ? "rtl" : undefined}
                            onChange={(e) => { setValue((v) => ({ ...v, [lng]: e.target.value })); if (lng === "az") setError(""); }}
                            aria-invalid={lng === "az" && error ? true : undefined}
                            aria-describedby={lng === "az" && error ? `${id}-err` : undefined}
                        />
                        {lng === "az" && error && <p className="cms-field-error" id={`${id}-err`}><AlertIcon size={16} />{error}</p>}
                    </div>
                </LangTabs>
            </form>
        </CmsDrawer>
    );
}

export default TextDrawer;
