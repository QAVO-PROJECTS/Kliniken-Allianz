import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    useDeleteCustomerViewMutation, useGetAllCountriesQuery, useGetAllToursQuery, useGetCustomerViewByIdQuery,
    usePostCustomerViewMutation, usePutCustomerViewMutation,
} from "../../../api/userApi.js";
import { VIEW_CARD_IMAGES, VIEW_POSTERS, VIEW_VIDEOS } from "../../../config/mediaUrls.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import { PublishBadge, PublishFields, STATUS } from "../../../components/admin/cms/Publish.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import VideoField from "../../../components/admin/cms/VideoField.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { serverErrors } from "../../../components/admin/cms/serverErrors.js";
import { AlertIcon, ArrowLeftIcon, ChevronDownIcon } from "../../../components/admin/CmsIcons.jsx";
import {
    NAME_MAX, SERVER_FIELDS, TEXT_MAX, TITLE_MAX, TOUR_COUNTRY, TYPE, TYPE_LABEL, VIDEO_EXTENSIONS, VIDEO_HINT, VIDEO_LINK_MAX, VIDEO_MAX_MB,
    createForm, initialValues, isLink, orderedSpecialties, playableLink, splitDirection, updateForm, validateReview,
} from "./reviewModel.js";
import "../clinics/clinics.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };
const RATINGS = ["5", "4", "3", "2", "1"];
const bySortOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);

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
    const start = useMemo(() => initialValues(review), [review]);
    const [values, setValues] = useState(start);
    const [lng, setLng] = useState("az");
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(null); // "publish" | "draft" once a save was tried
    const [failure, setFailure] = useState("");
    const [busyButton, setBusyButton] = useState(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const saving = creating || updating;
    // A saved video FILE; a saved link lives in values.link.
    const hasVideo = Boolean(review?.videoUrl) && !isLink(review.videoUrl);
    const dirty = JSON.stringify({ ...values, photo: null, poster: null, video: null }) !== JSON.stringify(start)
        || Boolean(values.photo || values.poster || values.video);

    // Treatment countries with their active specialties; tours for Azerbaijan.
    const countriesQuery = useGetAllCountriesQuery({ includeSpecialties: true });
    const countries = useMemo(() => [...(countriesQuery.data?.data ?? [])].sort(bySortOrder), [countriesQuery.data]);
    const toursQuery = useGetAllToursQuery({ status: STATUS.PUBLISHED }, { skip: values.country !== TOUR_COUNTRY });
    const tours = values.country === TOUR_COUNTRY ? (toursQuery.currentData?.data ?? []) : [];
    const country = countries.find((c) => c.key === values.country);
    const specialties = useMemo(() => orderedSpecialties(country), [country]);
    // The saved direction stays selectable while its country is chosen, even when the list
    // no longer has it (a specialty switched off, a tour of another country).
    const listed = (value) => specialties.some((s) => `s:${s.id}` === value) || tours.some((t) => `t:${t.id}` === value);
    const savedDirection = start.direction && values.country === start.country && !listed(start.direction)
        ? { value: start.direction, label: review?.directionName || "Saxlanmış istiqamət" } : null;

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const modeOf = (status) => (status === STATUS.PUBLISHED ? "publish" : "draft");
    const set = (patch) => setValues((v) => {
        const next = { ...v, ...(typeof patch === "function" ? patch(v) : patch) };
        if (submitted) setErrors(validateReview(next, { mode: submitted, hasVideo }));
        return next;
    });
    const setText = (field, value) => set((v) => ({ [field]: { ...v[field], [lng]: value } }));
    // A new country keeps the specialty when it has one with the same key (the API looks
    // the key up the same way); a tour stays with Azerbaijan only.
    const pickCountry = (key) => set((v) => {
        const { specialtyId, tourId } = splitDirection(v.direction);
        let direction = "";
        if (specialtyId) {
            const was = countries.find((c) => c.key === v.country)?.specialties?.find((s) => s.id === specialtyId)?.key
                ?? (specialtyId === splitDirection(start.direction).specialtyId ? review?.specialty : null);
            const same = was && countries.find((c) => c.key === key)?.specialties?.find((s) => s.key === was);
            if (same) direction = `s:${same.id}`;
        } else if (tourId && key === TOUR_COUNTRY) direction = v.direction;
        if (!direction && key === start.country) direction = start.direction;
        return { country: key, direction };
    });

    const name = values.name.trim() || review?.customerName || "Yeni rəy";
    const err = (k) => errors[k] && <p className="cms-field-error" id={`${id}-${k}-err`}><AlertIcon size={16} />{errors[k]}</p>;
    const desc = (k, hint) => (errors[k] ? `${id}-${k}-err` : hint);

    const submit = async (e, as, button = "primary") => {
        e?.preventDefault?.();
        if (saving) return;
        const status = as ?? values.status;
        const mode = modeOf(status);
        setSubmitted(mode);
        setFailure("");
        const found = validateReview(values, { mode, hasVideo });
        setErrors(found);
        if (Object.keys(found).length) {
            if (found.text || found.transcript) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
            return;
        }
        setBusyButton(button);
        try {
            if (isNew) await createReview(createForm(values, status)).unwrap();
            else await updateReview(updateForm(values, review, status)).unwrap();
            setValues(start); // no unload prompt on the way out
            const flash = status === start.status && !isNew
                ? `${name}: rəy yadda saxlanıldı.`
                : status === STATUS.PUBLISHED ? `${name}: rəy ${isNew ? "əlavə edildi və " : ""}saytda dərc olundu.`
                    : status === STATUS.DRAFT ? `${name}: rəy ${isNew ? "qaralama kimi saxlanıldı" : "qaralamaya keçirildi: saytda görünmür"}.`
                        : `${name}: rəy ${isNew ? "deaktiv kimi saxlanıldı" : "deaktiv edildi: saytda görünmür"}.`;
            navigate("/admin/reviews", { state: { flash } });
        } catch (error) {
            const { fields, failure: text } = serverErrors(error, SERVER_FIELDS);
            setErrors(fields);
            setFailure(text);
            if (fields.text || fields.title || fields.transcript) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
        } finally {
            setBusyButton(null);
        }
    };

    const video = values.type === TYPE.VIDEO;
    const mainTexts = video ? values.transcripts : values.texts;
    const errorList = Object.values(errors);
    const draftButton = isNew ? "Qaralama kimi saxla" : start.status === STATUS.PUBLISHED ? "Qaralamaya keçir" : "";
    const draftBusy = saving && busyButton === "draft";
    const primaryBusy = saving && !draftBusy;
    const dir = lng === "ar" ? "rtl" : undefined;
    // The frame shows a playable link from the field, else the saved file.
    const savedVideo = playableLink(values.link) || (hasVideo ? VIEW_VIDEOS + review.videoUrl : "");
    const subtitle = isNew
        ? `${TYPE_LABEL[values.type]} · məcburi sahələr * ilə işarələnib`
        : [TYPE_LABEL[start.type], review.countryName, review.directionName].filter(Boolean).join(" · ");

    return (
        <form className="cms-page cms-clinic-form" onSubmit={(e) => submit(e, isNew ? STATUS.PUBLISHED : undefined)} noValidate>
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
                        <PublishBadge status={start.status} />
                    </div>
                    <p>{subtitle}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/reviews" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
                    {draftButton && (
                        <button type="button" className="cms-btn cms-btn--outline cms-btn--md" onClick={() => submit(null, STATUS.DRAFT, "draft")}
                            aria-busy={draftBusy || undefined}>
                            {draftBusy ? "Yadda saxlanılır…" : draftButton}
                        </button>
                    )}
                    <button type="submit" className="cms-btn cms-btn--primary cms-btn--md" aria-busy={primaryBusy || undefined}>
                        {primaryBusy ? "Yadda saxlanılır…" : isNew ? "Dərc et" : "Yadda saxla"}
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
                        <strong>{failure ? "Yadda saxlamaq alınmadı" : `${submitted === "publish" ? "Dərc etmək" : "Yadda saxlamaq"} mümkün olmadı — ${errorList.length} xəta`}</strong>
                        <p>{failure || `${errorList.join(", ")}. Daxil etdiyiniz məlumat silinməyib.`}</p>
                    </div>
                </div>
            )}

            <div className="cms-detail">
                <div className="cms-detail__main">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-type`}>
                        <h2 id={`${id}-type`}>Rəy növü</h2>
                        <fieldset className="cms-type-pick">
                            <legend className="visually-hidden">Rəy növü</legend>
                            {[TYPE.TEXT, TYPE.VIDEO].map((t) => (
                                <label key={t} className={`cms-radio${values.type === t ? " is-checked" : ""}`}>
                                    <input type="radio" name={`${id}-kind`} value={t} checked={values.type === t} onChange={() => set({ type: t })} />
                                    <span className="cms-radio__dot" aria-hidden="true" />{TYPE_LABEL[t]}
                                </label>
                            ))}
                        </fieldset>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-content`}>
                        <h2 id={`${id}-content`}>Məzmun</h2>
                        <div className="cms-form">
                            <div className="cms-form__row">
                                <div className="cms-input">
                                    <label htmlFor={`${id}-tc`}>Ölkə <span className="cms-req" aria-hidden="true">*</span></label>
                                    <span className="cms-select">
                                        <select id={`${id}-tc`} value={values.country} onChange={(e) => pickCountry(e.target.value)}
                                            aria-invalid={errors.country ? true : undefined} aria-describedby={desc("country", `${id}-tc-hint`)}>
                                            <option value="" disabled={Boolean(start.country)}>{countriesQuery.isLoading ? "Yüklənir…" : "Ölkə seçin"}</option>
                                            {countries.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
                                            {values.country && !country && <option value={values.country}>{review?.countryName || values.country}</option>}
                                        </select>
                                        <ChevronDownIcon size={16} />
                                    </span>
                                    {err("country")}
                                    <p className="cms-input__hint" id={`${id}-tc-hint`}>{countries.map((c) => c.name).join(" · ") || "Müalicə ölkəsi"}</p>
                                </div>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-dir`}>İstiqamət <span className="cms-req" aria-hidden="true">*</span></label>
                                    <span className="cms-select">
                                        <select id={`${id}-dir`} value={values.direction} onChange={(e) => set({ direction: e.target.value })} disabled={!values.country}
                                            aria-invalid={errors.direction ? true : undefined} aria-describedby={desc("direction", `${id}-dir-hint`)}>
                                            <option value="" disabled={Boolean(start.direction) && values.country === start.country}>
                                                {values.country ? "İxtisas və ya tur seçin" : "Əvvəlcə ölkəni seçin"}
                                            </option>
                                            {savedDirection && <option value={savedDirection.value}>{savedDirection.label}</option>}
                                            {specialties.length > 0 && (
                                                <optgroup label="İxtisaslar">
                                                    {specialties.map((s) => <option key={s.id} value={`s:${s.id}`}>{s.name}</option>)}
                                                </optgroup>
                                            )}
                                            {tours.length > 0 && (
                                                <optgroup label="Turlar">
                                                    {tours.map((t) => <option key={t.id} value={`t:${t.id}`}>{t.name}</option>)}
                                                </optgroup>
                                            )}
                                        </select>
                                        <ChevronDownIcon size={16} />
                                    </span>
                                    {err("direction")}
                                    <p className="cms-input__hint" id={`${id}-dir-hint`}>
                                        {values.country === TOUR_COUNTRY ? "Seçilmiş ölkənin aktiv ixtisasları və turlar" : "Seçilmiş ölkənin aktiv ixtisasları"}
                                    </p>
                                </div>
                            </div>
                            <div className="cms-input">
                                <label htmlFor={`${id}-name`}>Göstərilən ad (inisial) <span className="cms-req" aria-hidden="true">*</span></label>
                                <input id={`${id}-name`} value={values.name} onChange={(e) => set({ name: e.target.value })} placeholder="məs. A. M." maxLength={NAME_MAX}
                                    aria-required aria-invalid={errors.name ? true : undefined} aria-describedby={desc("name", `${id}-name-hint`)} />
                                {err("name")}
                                <p className="cms-input__hint" id={`${id}-name-hint`}>Tam ad və şəxsi məlumat yazılmır</p>
                            </div>

                            {!video && (
                                <>
                                    <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(values.texts[l].trim())}>
                                        <div className="cms-input">
                                            <label htmlFor={`${id}-t-${lng}`}>Rəy mətni ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                            <textarea id={`${id}-t-${lng}`} rows={6} value={values.texts[lng]} dir={dir} maxLength={lng === "az" ? TEXT_MAX : undefined}
                                                onChange={(e) => setText("texts", e.target.value)}
                                                placeholder="Pasiyentin təsdiqlənmiş sözləri — redaktə edilmir"
                                                aria-required={lng === "az" || undefined} aria-invalid={lng === "az" && errors.text ? true : undefined}
                                                aria-describedby={lng === "az" ? desc("text", `${id}-t-hint`) : `${id}-t-hint`} />
                                            {lng === "az" && err("text")}
                                            <p className="cms-input__hint" id={`${id}-t-hint`}>
                                                Tibbi nəticə vədi yazılmır. Tərcümə orijinal mənanı dəyişmir.{lng === "az" ? ` Ən çox ${TEXT_MAX} simvol.` : ""}
                                            </p>
                                        </div>
                                    </LangTabs>
                                    <div className="cms-input">
                                        <span className="cms-input__label">Şəkil · istəyə bağlı</span>
                                        <MediaField single mainUrl={review?.profilImage ? VIEW_CARD_IMAGES + review.profilImage : ""} mainFile={values.photo} onMain={(file) => set({ photo: file })} />
                                        {err("photo")}
                                    </div>
                                </>
                            )}

                            {video && (
                                <>
                                    <VideoField url={savedVideo} file={values.video} onFile={(file) => set({ video: file, link: "" })}
                                        extensions={VIDEO_EXTENSIONS} maxMb={VIDEO_MAX_MB} hint={VIDEO_HINT} error={errors.video} errorId={`${id}-video-err`}
                                        link={values.link} onLink={(link) => set({ link, video: null })} linkError={errors.link} linkMax={VIDEO_LINK_MAX} />
                                    <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(values.transcripts[l].trim())}>
                                        <div className="cms-form">
                                            {/* Not in the admin frame 241:49290: the site's video card (139:17823) shows this title. */}
                                            <div className="cms-input">
                                                <label htmlFor={`${id}-vt-${lng}`}>Başlıq ({LABEL[lng]}) · istəyə bağlı</label>
                                                <input id={`${id}-vt-${lng}`} value={values.titles[lng]} dir={dir} maxLength={TITLE_MAX}
                                                    onChange={(e) => setText("titles", e.target.value)} placeholder="məs. Səfərim necə keçdi"
                                                    aria-invalid={lng === "az" && errors.title ? true : undefined}
                                                    aria-describedby={lng === "az" ? desc("title", `${id}-vt-hint`) : `${id}-vt-hint`} />
                                                {lng === "az" && err("title")}
                                                <p className="cms-input__hint" id={`${id}-vt-hint`}>Saytda video kartının başlığı</p>
                                            </div>
                                            <div className="cms-input">
                                                <label htmlFor={`${id}-tr-${lng}`}>Video transkripti / altyazı ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                                <textarea id={`${id}-tr-${lng}`} rows={5} value={values.transcripts[lng]} dir={dir}
                                                    onChange={(e) => setText("transcripts", e.target.value)}
                                                    placeholder="Videoda deyilənlər, sözbəsöz"
                                                    aria-required={lng === "az" || undefined} aria-invalid={lng === "az" && errors.transcript ? true : undefined}
                                                    aria-describedby={lng === "az" ? desc("transcript", `${id}-tr-hint`) : `${id}-tr-hint`} />
                                                {lng === "az" && err("transcript")}
                                                <p className="cms-input__hint" id={`${id}-tr-hint`}>Əlçatanlıq üçün məcburi</p>
                                            </div>
                                        </div>
                                    </LangTabs>
                                    {/* Not in the admin frame either: the site's video card shows a 4:5 poster. Without one the
                                        site shows the video's first frame. */}
                                    <div className="cms-input cms-poster">
                                        <span className="cms-input__label">Poster · istəyə bağlı</span>
                                        <MediaField single mainLabel="Poster" mainRatio="4 / 5" mainUrl={review?.posterImage ? VIEW_POSTERS + review.posterImage : ""}
                                            mainFile={values.poster} onMain={(file) => set({ poster: file })} />
                                        {err("poster")}
                                    </div>
                                </>
                            )}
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
                                <input type="checkbox" checked={values.source} onChange={(e) => set({ source: e.target.checked })} aria-describedby={errors.source ? `${id}-source-err` : undefined} />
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
                        <PublishFields id={id} status={values.status} onStatus={(s) => set({ status: s })} withDeactivated>
                            <div className="cms-input">
                                <label htmlFor={`${id}-rating`}>Təsdiqli reytinq (varsa)</label>
                                <span className="cms-select">
                                    <select id={`${id}-rating`} value={values.rating} onChange={(e) => set({ rating: e.target.value })}
                                        aria-invalid={errors.rating ? true : undefined} aria-describedby={desc("rating", `${id}-rating-hint`)}>
                                        <option value="">Yoxdur</option>
                                        {RATINGS.map((r) => <option key={r} value={r}>{r} / 5</option>)}
                                    </select>
                                    <ChevronDownIcon size={16} />
                                </span>
                                {err("rating")}
                                <p className="cms-input__hint" id={`${id}-rating-hint`}>Yalnız təsdiqlənmiş mənbədən; uydurma ulduz qoyulmur. Saytda reytinq göstərilmir.</p>
                            </div>
                        </PublishFields>
                    </section>
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-tr`}>
                        <h2 id={`${id}-tr`}>Tərcümələr</h2>
                        <LocaleBadges values={mainTexts} />
                        <p className="cms-panel__hint">{missingLocales(mainTexts) ? `${missingLocales(mainTexts)}: tərcümə orijinal mənanı dəyişmir; boş dildə saytda ingiliscə (o da yoxdursa AZ) mətn göstərilir.` : "Bütün dillər doldurulub."}</p>
                    </section>
                    {!isNew && (
                        <section className="cms-card cms-panel cms-danger-zone" aria-labelledby={`${id}-danger`}>
                            <h2 id={`${id}-danger`}>Rəyi sil</h2>
                            <p className="cms-panel__hint">Rəy saytdan və CMS-dən birdəfəlik silinir. Saytdan yalnız müvəqqəti çıxarmaq üçün statusu «Deaktiv» edin.</p>
                            <button type="button" className="cms-btn cms-btn--danger" onClick={() => setConfirmDelete(true)}>Rəyi sil</button>
                        </section>
                    )}
                </aside>
            </div>

            {dirty && <UnsavedBar message="Yadda saxlanmamış dəyişikliklər var." onCancel={() => { setValues(start); setErrors({}); setSubmitted(null); setFailure(""); }} onSave={() => submit()} saving={saving} />}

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
