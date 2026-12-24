import { useId, useState } from "react";
import CmsDrawer from "../../../components/admin/cms/CmsDrawer.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import { AlertIcon } from "../../../components/admin/CmsIcons.jsx";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

/** Title + text per language for one page section (about / privacy). */
function SectionDrawer({ title, subtitle, section, textLabel = "Mətn", textHint, onSave, onClose }) {
    const [value, setValue] = useState({ title: { ...section.title }, text: { ...section.text } });
    const [lng, setLng] = useState("az");
    const [error, setError] = useState("");
    const id = useId();
    const set = (field, v) => setValue((s) => ({ ...s, [field]: { ...s[field], [lng]: v } }));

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
            <form id={`${id}-form`} className="cms-form" noValidate onSubmit={(e) => {
                e.preventDefault();
                if (!value.title.az.trim()) { setLng("az"); setError("Bölmə başlığını daxil edin"); return; }
                onSave(value);
            }}>
                <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(value.title[l].trim())}>
                    <div className="cms-form">
                        <div className="cms-input">
                            <label htmlFor={`${id}-t-${lng}`}>Başlıq ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                            <input id={`${id}-t-${lng}`} value={value.title[lng]} dir={lng === "ar" ? "rtl" : undefined}
                                onChange={(e) => { set("title", e.target.value); setError(""); }}
                                aria-invalid={lng === "az" && error ? true : undefined} aria-describedby={lng === "az" && error ? `${id}-err` : undefined} />
                            {lng === "az" && error && <p className="cms-field-error" id={`${id}-err`}><AlertIcon size={16} />{error}</p>}
                        </div>
                        <div className="cms-input">
                            <label htmlFor={`${id}-x-${lng}`}>{textLabel} ({LABEL[lng]})</label>
                            <textarea id={`${id}-x-${lng}`} rows={8} value={value.text[lng]} dir={lng === "ar" ? "rtl" : undefined}
                                onChange={(e) => set("text", e.target.value)} aria-describedby={textHint ? `${id}-x-hint` : undefined} />
                            {textHint && <p className="cms-input__hint" id={`${id}-x-hint`}>{textHint}</p>}
                        </div>
                    </div>
                </LangTabs>
            </form>
        </CmsDrawer>
    );
}

export default SectionDrawer;
