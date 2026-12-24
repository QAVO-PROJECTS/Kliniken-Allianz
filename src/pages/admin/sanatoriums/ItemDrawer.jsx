import { useId, useState } from "react";
import CmsDrawer from "../../../components/admin/cms/CmsDrawer.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import { AlertIcon } from "../../../components/admin/CmsIcons.jsx";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };
/** API: room and service names are at most 200 characters per language. */
const NAME_MAX = 200;

/**
 * Panel for one sanatorium room or treatment service (roomsJson / serviceJson item):
 * a name and a description per language. The AZ name is required, the description
 * is optional. `initial` and the saved value are { names, descriptions }.
 * Same drawer as TextDrawer, with a second field.
 */
function ItemDrawer({ title, subtitle, nameLabel, descriptionLabel, initial, onSave, onClose }) {
    const [names, setNames] = useState(initial.names);
    const [descriptions, setDescriptions] = useState(initial.descriptions);
    const [lng, setLng] = useState("az");
    const [error, setError] = useState("");
    const id = useId();

    const submit = (e) => {
        e.preventDefault();
        // React bubbles events through the portal: keep this submit out of the page form.
        e.stopPropagation();
        if (!names.az.trim()) {
            setLng("az");
            setError(`${nameLabel} (AZ) boş ola bilməz`);
            requestAnimationFrame(() => document.getElementById(`${id}-name-az`)?.focus());
            return;
        }
        onSave({ names, descriptions });
    };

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
                <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(names[l].trim())}>
                    <div className="cms-form">
                        <div className="cms-input">
                            <label htmlFor={`${id}-name-${lng}`}>{nameLabel} ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                            <input
                                id={`${id}-name-${lng}`}
                                value={names[lng]}
                                maxLength={NAME_MAX}
                                dir={lng === "ar" ? "rtl" : undefined}
                                onChange={(e) => { setNames((v) => ({ ...v, [lng]: e.target.value })); if (lng === "az") setError(""); }}
                                aria-required={lng === "az" || undefined}
                                aria-invalid={lng === "az" && error ? true : undefined}
                                aria-describedby={lng === "az" && error ? `${id}-err` : undefined}
                            />
                            {lng === "az" && error && <p className="cms-field-error" id={`${id}-err`}><AlertIcon size={16} />{error}</p>}
                        </div>
                        <div className="cms-input">
                            <label htmlFor={`${id}-desc-${lng}`}>{descriptionLabel} ({LABEL[lng]})</label>
                            <textarea
                                id={`${id}-desc-${lng}`}
                                rows={6}
                                value={descriptions[lng]}
                                dir={lng === "ar" ? "rtl" : undefined}
                                onChange={(e) => setDescriptions((v) => ({ ...v, [lng]: e.target.value }))}
                            />
                        </div>
                    </div>
                </LangTabs>
            </form>
        </CmsDrawer>
    );
}

export default ItemDrawer;
