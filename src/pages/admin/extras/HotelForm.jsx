import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDeleteOtelsMutation, useGetOtelsByIdQuery, usePostOtelsMutation, usePutOtelsMutation } from "../../../api/userApi.js";
import { OTEL_CARD_IMAGES } from "../../../config/mediaUrls.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { AlertIcon, ArrowLeftIcon, ChevronDownIcon } from "../../../components/admin/CmsIcons.jsx";
import { emptyTexts, hotelForm, linkError, texts, validateHotel } from "./hotelModel.js";
import "../clinics/clinics.scss";
import "./extras.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

function HotelFormPage() {
    const { id } = useParams();
    const isNew = !id;
    const { data, isLoading, isError } = useGetOtelsByIdQuery(id, { skip: isNew, refetchOnMountOrArgChange: true });
    const hotel = data?.data;
    if (!isNew && isLoading) return <div className="cms-page"><div className="cms-card cms-sort-skeleton" aria-busy="true" /></div>;
    if (!isNew && (isError || !hotel)) {
        return (
            <div className="cms-page">
                <div className="cms-card cms-empty">
                    <h1>Otel tapılmadı</h1>
                    <p>Bu otel silinib və ya ünvan səhvdir.</p>
                    <Link to="/admin/hotels" className="cms-btn cms-btn--outline">Siyahıya qayıt</Link>
                </div>
            </div>
        );
    }
    return <HotelForm key={hotel?.id ?? "new"} hotel={hotel} />;
}

/** Figma "CMS — Otellər · Redaktə et" (237:45448 · link error 237:45714 · tablet 237:46195 · mobile 237:46660). */
function HotelForm({ hotel }) {
    const isNew = !hotel;
    const navigate = useNavigate();
    const id = useId();
    const summaryRef = useRef(null);
    const [postHotel, { isLoading: creating }] = usePostOtelsMutation();
    const [putHotel, { isLoading: updating }] = usePutOtelsMutation();
    const [deleteHotel, { isLoading: deleting }] = useDeleteOtelsMutation();
    const start = useMemo(() => ({
        names: hotel ? texts(hotel, "name") : emptyTexts(),
        rating: Number(hotel?.raiting) || 0,
        link: hotel?.otelLink ?? "",
        // An existing link counts as checked until it is edited.
        linkChecked: Boolean(hotel?.otelLink),
        mainFile: null,
    }), [hotel]);
    const [values, setValues] = useState(start);
    const [lng, setLng] = useState("az");
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [failure, setFailure] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const saving = creating || updating;
    const dirty = JSON.stringify({ ...values, mainFile: null }) !== JSON.stringify(start) || values.mainFile !== null;

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const set = (patch) => setValues((v) => {
        const next = { ...v, ...patch };
        if (submitted) setErrors(validateHotel(next, { isNew }));
        return next;
    });
    const name = values.names.az.trim() || hotel?.name || "Yeni otel";
    const err = (k) => errors[k] && <p className="cms-field-error" id={`${id}-${k}-err`}><AlertIcon size={16} />{errors[k]}</p>;

    const submit = async (e) => {
        e?.preventDefault();
        if (saving) return;
        setSubmitted(true);
        setFailure("");
        const found = validateHotel(values, { isNew });
        setErrors(found);
        if (Object.keys(found).length) { if (found.name) setLng("az"); requestAnimationFrame(() => summaryRef.current?.focus()); return; }
        try {
            if (isNew) await postHotel(hotelForm(values, null)).unwrap();
            else await putHotel(hotelForm(values, hotel)).unwrap();
            setValues(start);
            navigate("/admin/hotels", { state: { flash: isNew ? `${name} əlavə edildi və saytda dərc olundu.` : `${name} yadda saxlanıldı.` } });
        } catch {
            setFailure("Server dəyişikliyi qəbul etmədi. Bir az sonra yenidən cəhd edin; daxil etdiyiniz məlumat silinməyib.");
            requestAnimationFrame(() => summaryRef.current?.focus());
        }
    };
    const errorList = Object.values(errors);
    const linkProblem = errors.link || errors.linkChecked;

    return (
        <form className="cms-page cms-clinic-form" onSubmit={submit} noValidate>
            <title>{`${isNew ? "Yeni otel" : name} | Otellər | Kliniken Allianz CMS`}</title>
            <nav className="cms-crumbs" aria-label="Breadcrumb">
                <ol>
                    <li><Link to="/admin/hotels">Otellər</Link></li>
                    <li aria-current="page">{isNew ? "Yeni otel" : "Redaktə et"}</li>
                </ol>
            </nav>
            <div className="cms-head cms-head--top">
                <div className="cms-head__text">
                    <div className="cms-head__title">
                        <h1>{isNew ? "Yeni otel" : name}</h1>
                        {!isNew && <span className="cms-publish">Dərc olunub</span>}
                    </div>
                    <p>{isNew ? "Yeni otel · məcburi sahələr * ilə işarələnib" : "Redaktə et · /az/services/additional · Otellər"}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/hotels" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
                    {/* "Qaralama kimi saxla": hidden until the API has a publish status. */}
                    <button type="submit" className="cms-btn cms-btn--primary cms-btn--md" aria-busy={saving || undefined}>
                        {saving ? "Yadda saxlanılır…" : isNew ? "Dərc et" : "Yadda saxla"}
                    </button>
                </div>
            </div>

            {(errorList.length > 0 || failure) && (
                <div className="cms-alert cms-alert--danger" role="alert" tabIndex={-1} ref={summaryRef}>
                    <AlertIcon size={18} />
                    <div>
                        <strong>{failure ? "Yadda saxlamaq alınmadı" : linkProblem && errorList.length === 1
                            ? `${isNew ? "Dərc etmək" : "Yadda saxlamaq"} mümkün olmadı — xarici keçid yoxlanılmayıb`
                            : `${isNew ? "Dərc etmək" : "Yadda saxlamaq"} mümkün olmadı — ${errorList.length} xəta`}</strong>
                        <p>{failure || (linkProblem
                            ? "Keçid https:// ilə başlamalı, rəsmi mənbəyə aparmalı və «Keçid yoxlanılıb» qeyd edilməlidir. Digər sahələr qorunub."
                            : `${errorList.join(", ")}. Daxil etdiyiniz məlumat silinməyib.`)}</p>
                    </div>
                </div>
            )}

            <div className="cms-detail">
                <div className="cms-detail__main">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-main`}>
                        <h2 id={`${id}-main`}>Əsas məlumatlar</h2>
                        <div className="cms-form">
                            <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(values.names[l].trim())}>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-name-${lng}`}>Otel adı ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                    <input id={`${id}-name-${lng}`} value={values.names[lng]} dir={lng === "ar" ? "rtl" : undefined}
                                        onChange={(e) => set({ names: { ...values.names, [lng]: e.target.value } })}
                                        aria-required={lng === "az" || undefined} aria-invalid={lng === "az" && errors.name ? true : undefined}
                                        aria-describedby={lng === "az" && errors.name ? `${id}-name-err` : undefined} />
                                    {lng === "az" && err("name")}
                                </div>
                            </LangTabs>
                            <div className="cms-form__row">
                                <div className="cms-input">
                                    <label htmlFor={`${id}-city`}>Şəhər</label>
                                    <span className="cms-select">
                                        <select id={`${id}-city`} disabled aria-describedby={`${id}-city-hint`}><option>Şəhər (təsdiq gözləyir)</option></select>
                                        <ChevronDownIcon size={16} />
                                    </span>
                                    <p className="cms-input__hint" id={`${id}-city-hint`}>Backend-də şəhər sahəsi əlavə olunanda seçiləcək</p>
                                </div>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-stars`}>Ulduz <span className="cms-req" aria-hidden="true">*</span></label>
                                    <span className="cms-select">
                                        <select id={`${id}-stars`} value={values.rating} onChange={(e) => set({ rating: Number(e.target.value) })}
                                            aria-required aria-invalid={errors.rating ? true : undefined} aria-describedby={errors.rating ? `${id}-rating-err` : `${id}-stars-hint`}>
                                            <option value={0}>Seçin</option>
                                            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} ulduz</option>)}
                                        </select>
                                        <ChevronDownIcon size={16} />
                                    </span>
                                    {err("rating") || <p className="cms-input__hint" id={`${id}-stars-hint`}>API üçün məcburidir</p>}
                                </div>
                            </div>
                            <div className="cms-input">
                                <label htmlFor={`${id}-desc`}>Təsvir</label>
                                <textarea id={`${id}-desc`} rows={3} disabled placeholder="Otelin təsdiqlənmiş qısa təsviri" aria-describedby={`${id}-desc-hint`} />
                                <p className="cms-input__hint" id={`${id}-desc-hint`}>Backend-də təsvir sahəsi əlavə olunanda aktiv olacaq.</p>
                            </div>
                        </div>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-link`}>
                        <h2 id={`${id}-link`}>Xarici keçid</h2>
                        <p className="cms-panel__hint">Yalnız yoxlanılmış rəsmi keçid. Saytda yeni pəncərədə açılır.</p>
                        <div className="cms-input">
                            <label htmlFor={`${id}-url`}>Xarici keçid (URL)</label>
                            <input id={`${id}-url`} type="url" inputMode="url" placeholder="https://" value={values.link}
                                onChange={(e) => set({ link: e.target.value, linkChecked: false })}
                                aria-invalid={errors.link ? true : undefined} aria-describedby={errors.link ? `${id}-link-err` : undefined} />
                            {err("link")}
                        </div>
                        <div className="cms-link-check">
                            <label className={`cms-check${errors.linkChecked ? " is-invalid" : ""}`}>
                                <input type="checkbox" checked={values.linkChecked} onChange={(e) => set({ linkChecked: e.target.checked })}
                                    disabled={!values.link.trim() || Boolean(linkError(values.link))}
                                    aria-describedby={errors.linkChecked ? `${id}-linkChecked-err` : undefined} />
                                <span className="cms-check__box" aria-hidden="true" />
                                <span className="cms-check__text">Keçid yoxlanılıb — rəsmi mənbə, HTTPS</span>
                            </label>
                            {err("linkChecked")}
                        </div>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-media`}>
                        <h2 id={`${id}-media`}>Media</h2>
                        <p className="cms-panel__hint">Kart şəkli (otel kartında göstərilir). API oteldə bir şəkil saxlayır.</p>
                        <MediaField single mainUrl={hotel?.cardImage ? OTEL_CARD_IMAGES + hotel.cardImage : ""} mainFile={values.mainFile}
                            onMain={(file) => set({ mainFile: file })} error={errors.image} />
                    </section>
                </div>

                <aside className="cms-detail__side" aria-label="Dərc və tərcümələr">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-publish`}>
                        <h2 id={`${id}-publish`}>Dərc vəziyyəti</h2>
                        <fieldset disabled aria-describedby={`${id}-publish-hint`}>
                            <legend className="visually-hidden">Dərc vəziyyəti</legend>
                            <div className="cms-radios">
                                <label className="cms-radio"><input type="radio" name={`${id}-pub`} readOnly /><span className="cms-radio__dot" aria-hidden="true" />Qaralama</label>
                                <label className="cms-radio is-checked"><input type="radio" name={`${id}-pub`} checked readOnly /><span className="cms-radio__dot" aria-hidden="true" />Dərc olunub</label>
                            </div>
                        </fieldset>
                        <p className="cms-panel__hint" id={`${id}-publish-hint`}>Saxlanan otel saytda dərhal görünür. Qaralama və sıra backend-də bu sahələr əlavə olunanda aktiv olacaq.</p>
                    </section>
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-tr`}>
                        <h2 id={`${id}-tr`}>Tərcümələr</h2>
                        <LocaleBadges values={values.names} />
                        <p className="cms-panel__hint">{missingLocales(values.names) ? `${missingLocales(values.names)}: boş dildə saytda ingiliscə (o da yoxdursa AZ) ad göstərilir.` : "Bütün dillər doldurulub."}</p>
                    </section>
                    {!isNew && (
                        <section className="cms-card cms-panel cms-danger-zone" aria-labelledby={`${id}-danger`}>
                            <h2 id={`${id}-danger`}>Oteli sil</h2>
                            <p className="cms-panel__hint">Otel saytdan və CMS-dən birdəfəlik silinir; turlardakı əlaqəsi də itir.</p>
                            <button type="button" className="cms-btn cms-btn--danger" onClick={() => setConfirmDelete(true)}>Oteli sil</button>
                        </section>
                    )}
                </aside>
            </div>

            {dirty && (
                <UnsavedBar
                    message="Yadda saxlanmamış dəyişikliklər var."
                    onCancel={() => { setValues(start); setErrors({}); setSubmitted(false); }}
                    onSave={() => submit()}
                    saving={saving}
                />
            )}

            <ConfirmDialog
                open={confirmDelete}
                title="Oteli silmək istəyirsiniz?"
                description={`${hotel?.name ?? ""}: bu əməliyyat geri qaytarılmır.`}
                cancelLabel="Ləğv et" confirmLabel="Sil" loadingLabel="Silinir…" loading={deleting}
                onCancel={() => setConfirmDelete(false)}
                onConfirm={async () => {
                    try {
                        await deleteHotel(hotel.id).unwrap();
                        setValues(start);
                        navigate("/admin/hotels", { state: { flash: `${hotel.name} silindi.` } });
                    } catch {
                        setConfirmDelete(false);
                        setFailure("Oteli silmək alınmadı. Yenidən cəhd edin.");
                    }
                }}
            />
        </form>
    );
}

export default HotelFormPage;
