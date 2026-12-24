import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    useDeleteClinicMutation, useGetAllServiceQuery, useGetClinicByIdQuery, usePostClinicMutation, usePutClinicMutation,
} from "../../../api/userApi.js";
import i18n from "../../../i18n/index.js";
import { CLINIC_CARD_IMAGES, CLINIC_IMAGES } from "../../../config/mediaUrls.js";
import { clinicCountry, clinicPath } from "../../../config/countries.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import CitySelect from "../../../components/admin/cms/CitySelect.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import { CMS_LOCALES, missingLocales } from "../../../components/admin/cms/locales.js";
import { AlertIcon, ArrowLeftIcon, ChevronDownIcon } from "../../../components/admin/CmsIcons.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import { PublishBadge, PublishFields, STATUS } from "../../../components/admin/cms/Publish.jsx";
import { serverErrors } from "../../../components/admin/cms/serverErrors.js";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { moveItem } from "../../../components/admin/cms/useSortable.js";
import { altFieldErrors, altPatch } from "../../../components/admin/cms/apiForm.js";
import {
    COUNTRY_KEYS, GALLERY_MAX, SERVER_FIELDS, clinicGallery, countryName, createForm, texts, updateForm, validateClinic,
} from "./clinicModel.js";
import "./clinics.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };
const empty = () => Object.fromEntries(CMS_LOCALES.map((l) => [l, ""]));

/** Route element: /admin/clinics/new and /admin/clinics/:id. */
function ClinicFormPage() {
    const { id } = useParams();
    const isNew = !id;
    const { data, isLoading, isError } = useGetClinicByIdQuery(id, { skip: isNew, refetchOnMountOrArgChange: true });
    const clinic = data?.data;

    if (!isNew && isLoading) return <div className="cms-page"><div className="cms-card cms-sort-skeleton" aria-busy="true" /></div>;
    if (!isNew && (isError || !clinic)) {
        return (
            <div className="cms-page">
                <div className="cms-card cms-empty">
                    <h1>Klinika tapılmadı</h1>
                    <p>Bu klinika silinib və ya ünvan səhvdir.</p>
                    <Link to="/admin/clinics" className="cms-btn cms-btn--outline">Siyahıya qayıt</Link>
                </div>
            </div>
        );
    }
    return <ClinicForm key={clinic?.id ?? "new"} clinic={clinic} />;
}

/** Figma "CMS — Klinikalar · Yeni / Redaktə et" (230:37192 · errors 230:37494 · edit 230:37804 · tablet 230:38109 · mobile 230:38380, 230:38580). */
function ClinicForm({ clinic }) {
    const isNew = !clinic;
    const navigate = useNavigate();
    const id = useId();
    const summaryRef = useRef(null);
    const { data: servicesData, isLoading: servicesLoading } = useGetAllServiceQuery();
    const [postClinic, { isLoading: creating }] = usePostClinicMutation();
    const [putClinic, { isLoading: updating }] = usePutClinicMutation();
    const [deleteClinic, { isLoading: deleting }] = useDeleteClinicMutation();

    const start = useMemo(() => ({
        country: clinic ? clinicCountry(clinic) ?? "" : "",
        city: clinic?.cityId ?? "",
        // The site's URLs use the English slug (recordSlug); older clinics may only have the AZ one.
        slug: clinic ? clinic.slugEng || clinic.slug || "" : "",
        status: clinic ? clinic.status || STATUS.PUBLISHED : STATUS.DRAFT,
        order: clinic?.sortOrder ? String(clinic.sortOrder) : "",
        names: clinic ? texts(clinic, "name") : empty(),
        descriptions: clinic ? texts(clinic, "description") : empty(),
        mainAlt: clinic ? texts(clinic, "cardImageAlt") : empty(),
        services: (clinic?.services ?? []).map((s) => s.id),
        mainFile: null,
        gallery: clinicGallery(clinic),
        newImages: [],
        newAlts: [],
        removedImages: [],
    }), [clinic]);
    const [values, setValues] = useState(start);
    const [lng, setLng] = useState("az");
    const [errors, setErrors] = useState({});
    // The rules of the last save attempt ("draft" | "publish" | "keep"); fields re-check with them.
    const [submitted, setSubmitted] = useState(null);
    const [failure, setFailure] = useState("");
    const [touched, setTouched] = useState(false);
    const [savingAs, setSavingAs] = useState(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const saving = creating || updating;

    // Country names (the select) come from the translation files.
    useEffect(() => { i18n.loadLanguages(CMS_LOCALES); }, []);
    useEffect(() => {
        if (!touched) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [touched]);

    const hasMainOf = (v) => Boolean(v.mainFile || clinic?.clinicCardImage);
    const set = (patch) => {
        setTouched(true);
        setValues((v) => {
            const next = { ...v, ...patch };
            if (submitted) setErrors(validateClinic(next, { isNew, mode: submitted, hasMain: hasMainOf(next) }));
            return next;
        });
    };
    const setText = (field, value) => set({ [field]: { ...values[field], [lng]: value } });


    const services = useMemo(() => (Array.isArray(servicesData?.data) ? servicesData.data : []), [servicesData]);
    const legacyCountry = clinic && !clinicCountry(clinic) ? clinic.location : "";
    const gallery = values.gallery.map((g) => ({ file: g.name, url: CLINIC_IMAGES + g.name, alt: g.alt }));
    const name = values.names.az.trim() || clinic?.name || "Yeni klinika";
    const savedPath = clinic ? `/az${clinicPath(clinic)}` : "";
    const slugPath = `/az/partner-hospitals/${values.country || "{ölkə}"}/${values.slug.trim() || "{slug}"}`;


    /** `as`: the status of the button pressed (new clinic), or the radio's (edit). */
    const submit = async (e, as) => {
        e?.preventDefault?.();
        if (saving) return;
        const status = as ?? values.status;
        const statusToSend = isNew || status !== start.status ? status : null;
        const mode = status === STATUS.DRAFT ? "draft" : statusToSend ? "publish" : "keep";
        setSubmitted(mode);
        setFailure("");
        const found = validateClinic(values, { isNew, mode, hasMain: hasMainOf(values) });
        setErrors(found);
        if (Object.keys(found).length) {
            if (found.name) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
            return;
        }
        setSavingAs(status);
        try {
            if (isNew) await postClinic(createForm(values, status)).unwrap();
            else await putClinic(updateForm(values, clinic, statusToSend)).unwrap();
            setTouched(false);
            const flash = isNew
                ? status === STATUS.PUBLISHED ? `${name} əlavə edildi və saytda dərc olundu.` : `${name} qaralama kimi saxlanıldı.`
                : statusToSend === STATUS.DRAFT ? `${name} qaralamaya keçirildi: saytda görünmür.`
                    : statusToSend === STATUS.PUBLISHED ? `${name} saytda dərc olundu.` : `${name} yadda saxlanıldı.`;
            navigate("/admin/clinics", { state: { flash } });
        } catch (error) {
            const { fields, failure: text } = serverErrors(error, SERVER_FIELDS);
            setErrors(fields);
            setFailure(text);
            if (fields.name) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
        } finally {
            setSavingAs(null);
        }
    };

    const remove = async () => {
        try {
            await deleteClinic(clinic.id).unwrap();
            setTouched(false);
            navigate("/admin/clinics", { state: { flash: `${clinic.name} silindi.` } });
        } catch {
            setConfirmDelete(false);
            setFailure("Klinikanı silmək alınmadı. Yenidən cəhd edin.");
        }
    };

    const errorList = Object.values(errors);
    const err = (key) => errors[key] && <p className="cms-field-error" id={`${id}-${key}-err`}><AlertIcon size={16} />{errors[key]}</p>;
    const desc = (key, hint) => (errors[key] ? `${id}-${key}-err` : hint);
    const publishing = submitted === "publish";
    const draftBusy = isNew && saving && savingAs === STATUS.DRAFT;
    const primaryBusy = saving && !draftBusy;

    return (
        <form className="cms-page cms-clinic-form" onSubmit={(e) => submit(e, isNew ? STATUS.PUBLISHED : undefined)} noValidate>
            <title>{`${isNew ? "Yeni klinika" : name} | Klinikalar | Kliniken Allianz CMS`}</title>
            <nav className="cms-crumbs" aria-label="Breadcrumb">
                <ol>
                    <li><Link to="/admin/clinics">Klinikalar</Link></li>
                    <li aria-current="page">{isNew ? "Yeni klinika" : "Redaktə et"}</li>
                </ol>
            </nav>

            <div className="cms-head cms-head--top">
                <div className="cms-head__text">
                    <div className="cms-head__title">
                        <h1>{isNew ? "Yeni klinika" : name}</h1>
                        {!isNew && <PublishBadge status={start.status} />}
                    </div>
                    <p>{isNew ? "Yeni klinika · məcburi sahələr * ilə işarələnib" : `Redaktə et${savedPath ? ` · ${savedPath}` : ""}`}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/clinics" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
                    {isNew && (
                        <button type="button" className="cms-btn cms-btn--outline cms-btn--md" onClick={() => submit(null, STATUS.DRAFT)}
                            aria-busy={draftBusy || undefined}>
                            {draftBusy ? "Yadda saxlanılır…" : "Qaralama kimi saxla"}
                        </button>
                    )}
                    <button type="submit" className="cms-btn cms-btn--primary cms-btn--md" aria-busy={primaryBusy || undefined}>
                        {primaryBusy ? "Yadda saxlanılır…" : isNew ? "Dərc et" : "Yadda saxla"}
                    </button>
                </div>
            </div>

            {(errorList.length > 0 || failure) && (
                <div className="cms-alert cms-alert--danger" role="alert" tabIndex={-1} ref={summaryRef}>
                    <AlertIcon size={18} />
                    <div>
                        <strong>{failure ? "Yadda saxlamaq alınmadı" : `${publishing ? "Dərc etmək" : "Yadda saxlamaq"} mümkün olmadı — ${errorList.length} xəta`}</strong>
                        <p>{failure || `${errorList.join(", ")}. Daxil etdiyiniz məlumat silinməyib.`}</p>
                    </div>
                </div>
            )}

            <div className="cms-detail">
                <div className="cms-detail__main">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-main`}>
                        <h2 id={`${id}-main`}>Əsas məlumatlar</h2>
                        <div className="cms-form">
                            <div className="cms-form__row">
                                <div className="cms-input">
                                    <label htmlFor={`${id}-country`}>Ölkə <span className="cms-req" aria-hidden="true">*</span></label>
                                    <span className="cms-select">
                                        {/* A new country has other cities: the city choice starts again. */}
                                        <select id={`${id}-country`} value={values.country} onChange={(e) => set({ country: e.target.value, city: "" })}
                                            aria-required aria-invalid={errors.country ? true : undefined} aria-describedby={desc("country")}>
                                            <option value="">{legacyCountry ? `${legacyCountry} (köhnə qeyd)` : "Ölkə seçin"}</option>
                                            {COUNTRY_KEYS.map((k) => <option key={k} value={k}>{countryName(k)}</option>)}
                                        </select>
                                        <ChevronDownIcon size={16} />
                                    </span>
                                    {err("country")}
                                </div>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-city`}>Şəhər <span className="cms-req" aria-hidden="true">*</span></label>
                                    <CitySelect id={`${id}-city`} countryId={values.country} value={values.city} onChange={(city) => set({ city })}
                                        current={clinic?.cityId && clinic.cityId === values.city ? clinic.city : ""}
                                        required invalid={Boolean(errors.city)} describedBy={desc("city")} />
                                    {err("city")}
                                </div>
                            </div>

                            <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(values.names[l].trim())}>
                                <div className="cms-form">
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-name-${lng}`}>
                                            Klinika adı ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}
                                        </label>
                                        <input id={`${id}-name-${lng}`} value={values.names[lng]} onChange={(e) => setText("names", e.target.value)}
                                            dir={lng === "ar" ? "rtl" : undefined} aria-required={lng === "az" || undefined}
                                            aria-invalid={lng === "az" && errors.name ? true : undefined}
                                            aria-describedby={lng === "az" ? desc("name") : undefined} />
                                        {lng === "az" && err("name")}
                                    </div>
                                    {/* One slug for every language: the site's URLs use it under each /az|ru|en|ar/ prefix. */}
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-slug`}>Slug <span className="cms-req" aria-hidden="true">*</span></label>
                                        <input id={`${id}-slug`} value={values.slug} onChange={(e) => set({ slug: e.target.value })}
                                            placeholder="avtomatik yaradılır" dir="ltr" maxLength={200} spellCheck={false} autoCapitalize="off" autoComplete="off"
                                            aria-invalid={errors.slug ? true : undefined} aria-describedby={desc("slug", `${id}-url`)} />
                                        {err("slug")}
                                        <p className="cms-input__hint" id={`${id}-url`}>URL: {slugPath} · unikal</p>
                                    </div>
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-desc-${lng}`}>Qısa təsvir ({LABEL[lng]})</label>
                                        <textarea id={`${id}-desc-${lng}`} rows={4} value={values.descriptions[lng]} onChange={(e) => setText("descriptions", e.target.value)}
                                            dir={lng === "ar" ? "rtl" : undefined} placeholder="Təsdiqlənmiş təsviri daxil edin" aria-describedby={`${id}-desc-hint`} />
                                        <p className="cms-input__hint" id={`${id}-desc-hint`}>Yalnız təsdiqlənmiş mətn — müalicə nəticəsi, reytinq və ya «ən yaxşı» kimi iddialar yazılmır.</p>
                                    </div>
                                </div>
                            </LangTabs>
                        </div>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-media`}>
                        <h2 id={`${id}-media`}>Media</h2>
                        <p className="cms-panel__hint">Əsas foto kartda və səhifənin başında göstərilir; qalereya şəkilləri səhifədə onun ardınca gəlir. Alt mətn hər şəkil üçün məcburidir.</p>
                        <MediaField
                            mainUrl={clinic?.clinicCardImage ? CLINIC_CARD_IMAGES + clinic.clinicCardImage : ""}
                            mainFile={values.mainFile}
                            onMain={(file) => set({ mainFile: file })}
                            gallery={gallery}
                            newImages={values.newImages}
                            onAdd={(files) => set({ newImages: [...values.newImages, ...files], newAlts: [...values.newAlts, ...files.map(empty)] })}
                            onRemoveExisting={(file) => set({
                                gallery: values.gallery.filter((g) => g.name !== file),
                                removedImages: [...values.removedImages, file],
                            })}
                            onRemoveNew={(i) => set({
                                newImages: values.newImages.filter((_, j) => j !== i),
                                newAlts: values.newAlts.filter((_, j) => j !== i),
                            })}
                            error={errors.image}
                            max={GALLERY_MAX}
                            onMove={(from, to) => set({ gallery: moveItem(values.gallery, from, to) })}
                            alts={{
                                main: values.mainAlt, fresh: values.newAlts, required: true,
                                onChange: (key, altLng, value) => set(altPatch(values, key, altLng, value)),
                                // The main photo's own message, and every empty gallery alt once the summary says so.
                                errors: altFieldErrors(errors, values),
                            }}
                        />
                        {errors.gallery && <p className="cms-field-error" id={`${id}-gallery-err`}><AlertIcon size={16} />{errors.gallery}</p>}
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-services`}>
                        <h2 id={`${id}-services`}>Təsdiqlənmiş xidmətlər</h2>
                        <p className="cms-panel__hint">Yalnız təsdiqlənmiş xidmətlər seçilə bilər. Siyahıda olmayan xidmət əvvəlcə «Əlavə xidmətlər» bölməsində yaradılmalıdır.</p>
                        <fieldset className="cms-checks" aria-describedby={errors.services ? `${id}-services-err` : undefined} aria-invalid={errors.services ? true : undefined}>
                            <legend className="visually-hidden">Xidmətlər</legend>
                            {servicesLoading && <p className="cms-panel__hint">Yüklənir…</p>}
                            {!servicesLoading && !services.length && <p className="cms-panel__hint">Hələ xidmət yoxdur.</p>}
                            {services.map((s) => (
                                <label key={s.id} className={`cms-check${errors.services ? " is-invalid" : ""}`}>
                                    <input type="checkbox" checked={values.services.includes(s.id)}
                                        onChange={(e) => set({ services: e.target.checked ? [...values.services, s.id] : values.services.filter((x) => x !== s.id) })} />
                                    <span className="cms-check__box" aria-hidden="true" />
                                    <span className="cms-check__text">{s.name}</span>
                                </label>
                            ))}
                        </fieldset>
                        {err("services")}
                    </section>
                </div>

                <aside className="cms-detail__side" aria-label="Dərc və tərcümələr">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-publish`}>
                        <h2 id={`${id}-publish`}>Dərc vəziyyəti</h2>
                        <PublishFields id={id} status={values.status} onStatus={(status) => set({ status })}
                            order={values.order} onOrder={(order) => set({ order })}
                            orderHint="Ölkə daxilində siyahıdakı mövqe" orderError={errors.sortOrder} />
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-tr`}>
                        <h2 id={`${id}-tr`}>Tərcümələr</h2>
                        <LocaleBadges values={values.names} />
                        <p className="cms-panel__hint">
                            {missingLocales(values.names)
                                ? `${missingLocales(values.names)}: boş dildə saytda ingiliscə (o da yoxdursa AZ) ad göstərilir. Doldurmaq üçün «Əsas məlumatlar»dakı dil tablarından istifadə edin.`
                                : "Bütün dillər doldurulub."}
                        </p>
                    </section>

                    {!isNew && (
                        <section className="cms-card cms-panel cms-danger-zone" aria-labelledby={`${id}-danger`}>
                            <h2 id={`${id}-danger`}>Klinikanı sil</h2>
                            <p className="cms-panel__hint">Klinika saytdan və CMS-dən birdəfəlik silinir.</p>
                            <button type="button" className="cms-btn cms-btn--danger" onClick={() => setConfirmDelete(true)}>Klinikanı sil</button>
                        </section>
                    )}
                </aside>
            </div>

            {touched && (
                <UnsavedBar
                    message="Yadda saxlanmamış dəyişikliklər var."
                    onCancel={() => { setValues(start); setTouched(false); setErrors({}); setSubmitted(null); setFailure(""); }}
                    onSave={() => submit()}
                    saving={saving}
                />
            )}

            <ConfirmDialog
                open={confirmDelete}
                title="Klinikanı silmək istəyirsiniz?"
                description={`${clinic?.name ?? ""}: bu əməliyyat geri qaytarılmır.`}
                cancelLabel="Ləğv et"
                confirmLabel="Sil"
                loadingLabel="Silinir…"
                loading={deleting}
                onCancel={() => setConfirmDelete(false)}
                onConfirm={remove}
            />
        </form>
    );
}

export default ClinicFormPage;
