import { useId, useState } from "react";
import CmsDrawer from "../../../components/admin/cms/CmsDrawer.jsx";
import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import { AlertIcon, ChevronDownSmIcon, ChevronUpIcon } from "../../../components/admin/CmsIcons.jsx";
import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { pad2, slugify, validateSpecialty } from "./catalogModel.js";

const LANG_NAMES = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

/**
 * Figma "İxtisası redaktə et" / "Yeni ixtisas" panel (224:33427, 224:33554;
 * mobile bottom sheet 226:36026). `item` null = new. `group` labels the list.
 * The "Digər" group row edits its name and active flag only.
 */
function SpecialtyDrawer({ country, listKey, item, index, count, groupLabel, groupOnly = false, onSave, onClose }) {
    const isNew = !item;
    const [value, setValue] = useState(() => ({
        names: { ...Object.fromEntries(CMS_LOCALES.map((l) => [l, ""])), ...(item?.names ?? {}) },
        slug: item?.slug ?? "",
        active: item?.active ?? true,
    }));
    const [position, setPosition] = useState(isNew ? count + 1 : index + 1);
    const [lng, setLng] = useState("az");
    const [slugTouched, setSlugTouched] = useState(!isNew);
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const id = useId();
    const max = isNew ? count + 1 : count;

    const check = (next) => (groupOnly
        ? (next.names.az.trim() ? {} : { name: "Qrup adını daxil edin." })
        : validateSpecialty({ ...country, [listKey]: country[listKey] }, next, item?.id));

    const change = (patch) => {
        setValue((v) => {
            const next = { ...v, ...patch, names: { ...v.names, ...(patch.names ?? {}) } };
            if (patch.names?.az !== undefined && !slugTouched) next.slug = slugify(patch.names.az);
            if (submitted) setErrors(check(next));
            return next;
        });
    };

    const submit = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setSubmitted(true);
        const found = check(value);
        setErrors(found);
        if (Object.keys(found).length) {
            setLng("az");
            requestAnimationFrame(() => document.querySelector(`#${CSS.escape(id)}-${found.name ? "name" : "slug"}`)?.focus());
            return;
        }
        onSave({ ...value, slug: value.slug.trim() }, Math.min(max, Math.max(1, Number(position) || 1)) - 1);
    };

    const fieldError = (key) => errors[key] && (
        <p className="cms-field-error" id={`${id}-${key}-error`}><AlertIcon size={16} />{errors[key]}</p>
    );
    const title = groupOnly ? "Digər qrupu" : isNew ? `Yeni ixtisas${listKey === "other" ? " — Digər qrupu" : ""}` : "İxtisası redaktə et";
    const subtitle = `${country.names.az} · ${groupLabel} · sıra ${pad2(position)}${isNew ? " (sonuncu)" : ""}`;
    const blocking = submitted && Object.keys(errors).length > 0;

    return (
        <CmsDrawer
            title={title}
            subtitle={subtitle}
            onClose={onClose}
            footer={(
                <>
                    <button type="button" className="cms-text-btn cms-drawer__cancel" onClick={onClose}>Ləğv et</button>
                    <button type="submit" form={`${id}-form`} className="cms-btn cms-btn--primary cms-btn--lg" aria-disabled={blocking || undefined}>Yadda saxla</button>
                </>
            )}
        >
            <form id={`${id}-form`} className="cms-form" onSubmit={submit} noValidate>
                <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(value.names[l].trim())}>
                    <div className="cms-input">
                        <label htmlFor={lng === "az" ? `${id}-name` : `${id}-name-${lng}`}>
                            {groupOnly ? "Qrup adı" : "İxtisas adı"} ({LANG_NAMES[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}
                        </label>
                        <input
                            id={lng === "az" ? `${id}-name` : `${id}-name-${lng}`}
                            value={value.names[lng]}
                            onChange={(e) => change({ names: { [lng]: e.target.value } })}
                            dir={lng === "ar" ? "rtl" : undefined}
                            aria-required={lng === "az" || undefined}
                            aria-invalid={(lng === "az" && errors.name) ? true : undefined}
                            aria-describedby={lng === "az" && errors.name ? `${id}-name-error` : `${id}-name-hint`}
                        />
                        {lng === "az" ? fieldError("name") || <p className="cms-input__hint" id={`${id}-name-hint`}>Saytda göstərilən ad</p>
                            : <p className="cms-input__hint" id={`${id}-name-hint`}>Boş qalsa, bu dildə AZ adı göstərilmir: tərcüməni doldurun.</p>}
                    </div>
                </LangTabs>

                {!groupOnly && (
                    <div className="cms-input">
                        <label htmlFor={`${id}-slug`}>Slug <span className="cms-req" aria-hidden="true">*</span></label>
                        <input
                            id={`${id}-slug`}
                            value={value.slug}
                            onChange={(e) => { setSlugTouched(true); change({ slug: e.target.value.toLowerCase() }); }}
                            spellCheck={false}
                            autoCapitalize="none"
                            aria-required
                            aria-invalid={errors.slug ? true : undefined}
                            aria-describedby={errors.slug ? `${id}-slug-error` : `${id}-slug-hint`}
                        />
                        {fieldError("slug") || <p className="cms-input__hint" id={`${id}-slug-hint`}>Ölkə daxilində unikal · təkrarlanan kateqoriya yaradıla bilməz</p>}
                    </div>
                )}

                {!groupOnly && (
                    <div className="cms-order">
                        <div className="cms-input cms-order__field">
                        <label htmlFor={`${id}-order`}>Sıra</label>
                        <input
                            id={`${id}-order`}
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={max}
                            value={position}
                            onChange={(e) => setPosition(e.target.value)}
                            aria-describedby={`${id}-order-hint`}
                        />
                        <p className="cms-input__hint" id={`${id}-order-hint`}>1–{max} · siyahıda sürüşdürərək də dəyişə bilərsiniz</p>
                        </div>
                        <div className="cms-order__steps">
                            <span aria-live="polite">Sıra: {pad2(position)} / {pad2(max)}</span>
                            <button type="button" className="cms-btn cms-btn--outline" onClick={() => setPosition((p) => Math.max(1, Number(p) - 1))} disabled={Number(position) <= 1}>
                                <ChevronUpIcon />Yuxarı
                            </button>
                            <button type="button" className="cms-btn cms-btn--outline" onClick={() => setPosition((p) => Math.min(max, Number(p) + 1))} disabled={Number(position) >= max}>
                                <ChevronDownSmIcon />Aşağı
                            </button>
                        </div>
                    </div>
                )}

                <CmsToggle checked={value.active} onChange={(v) => change({ active: v })} label="Aktiv — saytda göstərilir" />
            </form>
        </CmsDrawer>
    );
}

export default SpecialtyDrawer;
