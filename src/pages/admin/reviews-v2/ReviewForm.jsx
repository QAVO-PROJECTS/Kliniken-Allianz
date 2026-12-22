import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    useDeleteCustomerViewMutation, useGetCustomerViewByIdQuery, usePostCustomerViewMutation, usePutCustomerViewMutation,
} from "../../../api/userApi.js";
import { VIEW_CARD_IMAGES } from "../../../config/mediaUrls.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { AlertIcon, ArrowLeftIcon, ChevronDownIcon } from "../../../components/admin/CmsIcons.jsx";
import { emptyTexts, reviewForm, texts, validateReview } from "./reviewModel.js";
import "../clinics/clinics.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

function ReviewFormPage() {
    const { id } = useParams();
    const isNew = !id;
    const { data, isLoading, isError } = useGetCustomerViewByIdQuery(id, { skip: isNew, refetchOnMountOrArgChange: true });
    const review = data?.data;
    if (!isNew && isLoading) return <div className="cms-page"><div className="cms-card cms-sort-skeleton" aria-busy="true" /></div>;
    if (!isNew && (isError || !review)) {
        return (
            <div className="cms-page">
                <div className="cms-card cms-empty">
                    <h1>Rəy tapılmadı</h1>
                    <p>Bu rəy silinib və ya ünvan səhvdir.</p>
                    <Link to="/admin/reviews" className="cms-btn cms-btn--outline">Siyahıya qayıt</Link>
                </div>
            </div>
        );
    }
    return <ReviewForm key={review?.id ?? "new"} review={review} />;
}

/** Figma "CMS — Rəylər · Yeni / Redaktə et" (241:49014 · video 241:49290 · tablet 241:49823 · mobile 241:50298). */
function ReviewForm({ review }) {
    const isNew = !review;
    const navigate = useNavigate();
    const id = useId();
    const summaryRef = useRef(null);
    const [createReview, { isLoading: creating }] = usePostCustomerViewMutation();
    const [updateReview, { isLoading: updating }] = usePutCustomerViewMutation();
    const [deleteReview, { isLoading: deleting }] = useDeleteCustomerViewMutation();
    const start = useMemo(() => ({
        name: review?.customerName ?? "",
        patientCountry: review?.country ?? "",
        texts: review ? texts(review) : emptyTexts(),
        photo: null,
        // Existing reviews were published with consent; new ones must confirm it.
        consent: !isNew,
        sourceChecked: !isNew,
    }), [review, isNew]);
    const [values, setValues] = useState(start);
    const [lng, setLng] = useState("az");
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [failure, setFailure] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const saving = creating || updating;
    const dirty = JSON.stringify({ ...values, photo: null }) !== JSON.stringify(start) || values.photo !== null;

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const set = (patch) => setValues((v) => {
        const next = { ...v, ...patch };
        if (submitted) setErrors(validateReview(next));
        return next;
    });
    const name = values.name.trim() || review?.customerName || "Yeni rəy";
    const err = (k) => errors[k] && <p className="cms-field-error" id={`${id}-${k}-err`}><AlertIcon size={16} />{errors[k]}</p>;

    const submit = async (e) => {
        e?.preventDefault();
        if (saving) return;
        setSubmitted(true);
        setFailure("");
        const found = validateReview(values);
        setErrors(found);
        if (Object.keys(found).length) { if (found.text) setLng("az"); requestAnimationFrame(() => summaryRef.current?.focus()); return; }
        try {
            if (isNew) await createReview(reviewForm(values, null)).unwrap();
            else await updateReview(reviewForm(values, review)).unwrap();
            setValues(start);
            navigate("/admin/reviews", { state: { flash: isNew ? `${name}: rəy dərc olundu.` : `${name}: rəy yadda saxlanıldı.` } });
        } catch {
            setFailure("Server dəyişikliyi qəbul etmədi. Bir az sonra yenidən cəhd edin; daxil etdiyiniz məlumat silinməyib.");
            requestAnimationFrame(() => summaryRef.current?.focus());
        }
    };
    const errorList = Object.values(errors);

    return (
        <form className="cms-page cms-clinic-form" onSubmit={submit} noValidate>
            <title>{`${isNew ? "Yeni rəy" : name} | Rəylər | Kliniken Allianz CMS`}</title>
            <nav className="cms-crumbs" aria-label="Breadcrumb">
                <ol>
                    <li><Link to="/admin/reviews">Rəylər</Link></li>
                    <li aria-current="page">{isNew ? "Yeni rəy" : "Redaktə et"}</li>
                </ol>
            </nav>
            <div className="cms-head cms-head--top">
                <div className="cms-head__text">
                    <div className="cms-head__title">
                        <h1>{isNew ? "Yeni rəy" : name}</h1>
                        {!isNew && <span className="cms-publish">Dərc olunub</span>}
                    </div>
                    <p>{isNew ? "Mətn rəy · məcburi sahələr * ilə işarələnib" : `Mətn rəy${values.patientCountry ? ` · ${values.patientCountry}` : ""}`}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/reviews" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
                    {/* "Qaralama kimi saxla" / "Qaralamaya keçir": hidden until the API has a status. */}
                    <button type="submit" className="cms-btn cms-btn--primary cms-btn--md" aria-busy={saving || undefined}>
                        {saving ? "Yadda saxlanılır…" : isNew ? "Dərc et" : "Yadda saxla"}
                    </button>
                </div>
            </div>

            <div className="cms-alert cms-alert--warning">
                <AlertIcon size={18} />
                <div>
                    <strong>Yalnız təsdiqlənmiş qeydlər</strong>
                    <p>İctimai saytda uydurma rəy dərc olunmur. Real rəy yalnız pasiyentin yazılı razılığı və mənbə təsdiqi ilə əlavə edilir.</p>
                </div>
            </div>

            {(errorList.length > 0 || failure) && (
                <div className="cms-alert cms-alert--danger" role="alert" tabIndex={-1} ref={summaryRef}>
                    <AlertIcon size={18} />
                    <div>
                        <strong>{failure ? "Yadda saxlamaq alınmadı" : `${isNew ? "Dərc etmək" : "Yadda saxlamaq"} mümkün olmadı — ${errorList.length} xəta`}</strong>
                        <p>{failure || `${errorList.join(", ")}. Daxil etdiyiniz məlumat silinməyib.`}</p>
                    </div>
                </div>
            )}

            <div className="cms-detail">
                <div className="cms-detail__main">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-type`}>
                        <h2 id={`${id}-type`}>Rəy növü</h2>
                        <fieldset className="cms-type-pick" aria-describedby={`${id}-type-hint`}>
                            <legend className="visually-hidden">Rəy növü</legend>
                            <label className="cms-radio is-checked"><input type="radio" name={`${id}-kind`} checked readOnly /><span className="cms-radio__dot" aria-hidden="true" />Mətn rəy</label>
                            <label className="cms-radio is-disabled"><input type="radio" name={`${id}-kind`} disabled /><span className="cms-radio__dot" aria-hidden="true" />Video rəy</label>
                        </fieldset>
                        <p className="cms-panel__hint" id={`${id}-type-hint`}>Video rəy backend-də video və transkript sahələri əlavə olunanda seçiləcək.</p>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-content`}>
                        <h2 id={`${id}-content`}>Məzmun</h2>
                        <div className="cms-form">
                            <div className="cms-form__row">
                                <div className="cms-input">
                                    <label htmlFor={`${id}-tc`}>Ölkə</label>
                                    <span className="cms-select"><select id={`${id}-tc`} disabled aria-describedby={`${id}-tc-hint`}><option>Müalicə ölkəsi</option></select><ChevronDownIcon size={16} /></span>
                                    <p className="cms-input__hint" id={`${id}-tc-hint`}>Almaniya · Türkiyə · Azərbaycan — sahə backend-də əlavə olunanda</p>
                                </div>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-sp`}>İstiqamət</label>
                                    <span className="cms-select"><select id={`${id}-sp`} disabled aria-describedby={`${id}-sp-hint`}><option>İxtisas və ya tur</option></select><ChevronDownIcon size={16} /></span>
                                    <p className="cms-input__hint" id={`${id}-sp-hint`}>Seçilmiş ölkənin ixtisasları — sahə backend-də əlavə olunanda</p>
                                </div>
                            </div>
                            <div className="cms-form__row">
                                <div className="cms-input">
                                    <label htmlFor={`${id}-name`}>Göstərilən ad (inisial) <span className="cms-req" aria-hidden="true">*</span></label>
                                    <input id={`${id}-name`} value={values.name} onChange={(e) => set({ name: e.target.value })} placeholder="məs. A. M."
                                        aria-required aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? `${id}-name-err` : `${id}-name-hint`} />
                                    {err("name") || <p className="cms-input__hint" id={`${id}-name-hint`}>Tam ad və şəxsi məlumat yazılmır</p>}
                                </div>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-pc`}>Pasiyentin ölkəsi</label>
                                    <input id={`${id}-pc`} value={values.patientCountry} onChange={(e) => set({ patientCountry: e.target.value })} placeholder="məs. Gürcüstan" aria-describedby={`${id}-pc-hint`} />
                                    <p className="cms-input__hint" id={`${id}-pc-hint`}>Saytda adın yanında göstərilir</p>
                                </div>
                            </div>
                            <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(values.texts[l].trim())}>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-t-${lng}`}>Rəy mətni ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                    <textarea id={`${id}-t-${lng}`} rows={6} value={values.texts[lng]} dir={lng === "ar" ? "rtl" : undefined}
                                        onChange={(e) => set({ texts: { ...values.texts, [lng]: e.target.value } })}
                                        placeholder="Pasiyentin təsdiqlənmiş sözləri — redaktə edilmir"
                                        aria-required={lng === "az" || undefined} aria-invalid={lng === "az" && errors.text ? true : undefined}
                                        aria-describedby={lng === "az" && errors.text ? `${id}-text-err` : `${id}-t-hint`} />
                                    {(lng === "az" && err("text")) || <p className="cms-input__hint" id={`${id}-t-hint`}>Tibbi nəticə vədi yazılmır. Tərcümə orijinal mənanı dəyişmir.</p>}
                                </div>
                            </LangTabs>
                            <div className="cms-input">
                                <span className="cms-input__label">Şəkil · istəyə bağlı</span>
                                <MediaField single mainUrl={review?.profilImage ? VIEW_CARD_IMAGES + review.profilImage : ""} mainFile={values.photo} onMain={(file) => set({ photo: file })} />
                            </div>
                        </div>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-confirm`}>
                        <h2 id={`${id}-confirm`}>Təsdiq</h2>
                        <div className="cms-checks">
                            <label className={`cms-check${errors.consent ? " is-invalid" : ""}`}>
                                <input type="checkbox" checked={values.consent} onChange={(e) => set({ consent: e.target.checked })} aria-describedby={errors.consent ? `${id}-consent-err` : undefined} />
                                <span className="cms-check__box" aria-hidden="true" />
                                <span className="cms-check__text">Pasiyentin yazılı razılığı təsdiqlənib *</span>
                            </label>
                            {err("consent")}
                            <label className={`cms-check${errors.source ? " is-invalid" : ""}`}>
                                <input type="checkbox" checked={values.sourceChecked} onChange={(e) => set({ sourceChecked: e.target.checked })} aria-describedby={errors.source ? `${id}-source-err` : undefined} />
                                <span className="cms-check__box" aria-hidden="true" />
                                <span className="cms-check__text">Mənbə yoxlanılıb (müraciət qeydi ilə uyğunlaşdırılıb) *</span>
                            </label>
                            {err("source")}
                        </div>
                    </section>
                </div>

                <aside className="cms-detail__side" aria-label="Status və tərcümələr">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-status`}>
                        <h2 id={`${id}-status`}>Status</h2>
                        <fieldset disabled aria-describedby={`${id}-status-hint`}>
                            <legend className="visually-hidden">Status</legend>
                            <div className="cms-radios">
                                <label className="cms-radio"><input type="radio" name={`${id}-st`} readOnly /><span className="cms-radio__dot" aria-hidden="true" />Qaralama</label>
                                <label className="cms-radio is-checked"><input type="radio" name={`${id}-st`} checked readOnly /><span className="cms-radio__dot" aria-hidden="true" />Dərc olunub</label>
                                <label className="cms-radio"><input type="radio" name={`${id}-st`} readOnly /><span className="cms-radio__dot" aria-hidden="true" />Deaktiv</label>
                            </div>
                            <div className="cms-input">
                                <label htmlFor={`${id}-rating`}>Təsdiqli reytinq (varsa)</label>
                                <span className="cms-select"><select id={`${id}-rating`}><option>Yoxdur</option></select><ChevronDownIcon size={16} /></span>
                            </div>
                        </fieldset>
                        <p className="cms-panel__hint" id={`${id}-status-hint`}>Saxlanan rəy saytda dərhal görünür. Status və təsdiqli reytinq backend-də əlavə olunanda aktiv olacaq; saytda reytinq göstərilmir.</p>
                    </section>
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-tr`}>
                        <h2 id={`${id}-tr`}>Tərcümələr</h2>
                        <LocaleBadges values={values.texts} />
                        <p className="cms-panel__hint">{missingLocales(values.texts) ? `${missingLocales(values.texts)}: tərcümə orijinal mənanı dəyişmir; boş dildə saytda ingiliscə (o da yoxdursa AZ) mətn göstərilir.` : "Bütün dillər doldurulub."}</p>
                    </section>
                    {!isNew && (
                        <section className="cms-card cms-panel cms-danger-zone" aria-labelledby={`${id}-danger`}>
                            <h2 id={`${id}-danger`}>Rəyi sil</h2>
                            <p className="cms-panel__hint">Rəy saytdan və CMS-dən birdəfəlik silinir.</p>
                            <button type="button" className="cms-btn cms-btn--danger" onClick={() => setConfirmDelete(true)}>Rəyi sil</button>
                        </section>
                    )}
                </aside>
            </div>

            {dirty && <UnsavedBar message="Yadda saxlanmamış dəyişikliklər var." onCancel={() => { setValues(start); setErrors({}); setSubmitted(false); }} onSave={() => submit()} saving={saving} />}

            <ConfirmDialog
                open={confirmDelete}
                title="Rəyi silmək istəyirsiniz?"
                description={`${review?.customerName ?? ""}: bu əməliyyat geri qaytarılmır.`}
                cancelLabel="Ləğv et" confirmLabel="Sil" loadingLabel="Silinir…" loading={deleting}
                onCancel={() => setConfirmDelete(false)}
                onConfirm={async () => {
                    try {
                        await deleteReview(review.id).unwrap();
                        setValues(start);
                        navigate("/admin/reviews", { state: { flash: `${review.customerName}: rəy silindi.` } });
                    } catch {
                        setConfirmDelete(false);
                        setFailure("Rəyi silmək alınmadı. Yenidən cəhd edin.");
                    }
                }}
            />
        </form>
    );
}

export default ReviewFormPage;
