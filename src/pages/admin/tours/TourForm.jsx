import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    useDeleteToursMutation, useGetAllOtelsQuery, useGetToursByIdQuery, usePostToursMutation, usePutToursMutation,
} from "../../../api/userApi.js";
import { TOUR_CARD_IMG, TOUR_IMAGES } from "../../../config/mediaUrls.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import RepeaterList from "../../../components/admin/cms/RepeaterList.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { AlertIcon, ArrowLeftIcon, ChevronDownIcon } from "../../../components/admin/CmsIcons.jsx";
import TextDrawer from "../sanatoriums/TextDrawer.jsx";
import {
    createForm, emptyTexts, imageFile, imageKey, readHotels, readServices, texts, updateForm, validateTour,
} from "./tourModel.js";
import "../clinics/clinics.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

function TourFormPage() {
    const { id } = useParams();
    const isNew = !id;
    const { data, isLoading, isError } = useGetToursByIdQuery(id, { skip: isNew, refetchOnMountOrArgChange: true });
    const tour = data?.data;

    if (!isNew && isLoading) return <div className="cms-page"><div className="cms-card cms-sort-skeleton" aria-busy="true" /></div>;
    if (!isNew && (isError || !tour)) {
        return (
            <div className="cms-page">
                <div className="cms-card cms-empty">
                    <h1>Tur tapılmadı</h1>
                    <p>Bu tur silinib və ya ünvan səhvdir.</p>
                    <Link to="/admin/wellness" className="cms-btn cms-btn--outline">Siyahıya qayıt</Link>
                </div>
            </div>
        );
    }
    return <TourForm key={tour?.id ?? "new"} tour={tour} />;
}

const initialValues = (tour) => ({
    names: tour ? texts(tour, "name") : emptyTexts(),
    descriptions: tour ? texts(tour, "description") : emptyTexts(),
    services: readServices(tour),
    hotels: readHotels(tour),
    mainFile: null,
    newImages: [],
    removedImages: [],
});

/** Figma "CMS — Sağlamlıq turizmi · Yeni / Redaktə et" (234:41036 · 234:41338 · hotels open 234:41678 · tablet 234:42264 · mobile 234:42686). */
function TourForm({ tour }) {
    const isNew = !tour;
    const navigate = useNavigate();
    const id = useId();
    const summaryRef = useRef(null);
    const { data: hotelsData, isLoading: hotelsLoading } = useGetAllOtelsQuery();
    const [postTour, { isLoading: creating }] = usePostToursMutation();
    const [putTour, { isLoading: updating }] = usePutToursMutation();
    const [deleteTour, { isLoading: deleting }] = useDeleteToursMutation();

    const start = useMemo(() => initialValues(tour), [tour]);
    const [values, setValues] = useState(start);
    const [lng, setLng] = useState("az");
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [failure, setFailure] = useState("");
    const [drawer, setDrawer] = useState(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const saving = creating || updating;
    const dirty = JSON.stringify(values) !== JSON.stringify(start) || values.mainFile !== null || values.newImages.length > 0;

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const set = (patch) => setValues((v) => {
        const next = { ...v, ...patch };
        if (submitted) setErrors(validateTour(next, { isNew }));
        return next;
    });
    const setText = (field, value) => set({ [field]: { ...values[field], [lng]: value } });

    const hotels = useMemo(() => (Array.isArray(hotelsData?.data) ? hotelsData.data : []), [hotelsData]);
    const name = values.names.az.trim() || tour?.name || "Yeni tur";
    const gallery = (tour?.tourImages ?? [])
        .filter((img) => !values.removedImages.includes(imageKey(img)))
        .map((img) => ({ file: imageKey(img), url: TOUR_IMAGES + imageFile(img) }));
    const mainUrl = tour?.cardImage ? TOUR_CARD_IMG + String(tour.cardImage).split("/").pop() : "";

    const submit = async (e) => {
        e?.preventDefault();
        if (saving) return;
        setSubmitted(true);
        setFailure("");
        const found = validateTour(values, { isNew });
        setErrors(found);
        if (Object.keys(found).length) {
            if (found.name) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
            return;
        }
        try {
            if (isNew) await postTour(createForm(values)).unwrap();
            else await putTour(updateForm(values, tour)).unwrap();
            setValues(start);
            navigate("/admin/wellness", { state: { flash: isNew ? `${name} əlavə edildi və saytda dərc olundu.` : `${name} yadda saxlanıldı.` } });
        } catch {
            setFailure("Server dəyişikliyi qəbul etmədi. Bir az sonra yenidən cəhd edin; daxil etdiyiniz məlumat silinməyib.");
            requestAnimationFrame(() => summaryRef.current?.focus());
        }
    };

    const saveService = (text) => {
        if (drawer.index === null) set({ services: [...values.services, { id: null, key: `new-${Date.now()}`, names: text, nameAL: "" }] });
        else set({ services: values.services.map((s, i) => (i === drawer.index ? { ...s, names: text } : s)) });
        setDrawer(null);
    };

    const startServices = readServices(tour);
    const summary = (() => {
        const added = values.services.filter((s) => !s.id).length;
        const removed = startServices.filter((o) => !values.services.some((s) => s.id === o.id)).length;
        const parts = [
            added && `${added} element əlavə edildi`,
            removed && `${removed} element silindi`,
            JSON.stringify(values.hotels) !== JSON.stringify(start.hotels) && "əlaqəli otellər dəyişdi",
            (values.newImages.length || values.mainFile) && "yeni şəkil",
            values.removedImages.length && `${values.removedImages.length} şəkil silindi`,
        ].filter(Boolean);
        return parts.length ? `${parts.join(", ")} — yadda saxlanmayıb.` : "Yadda saxlanmamış dəyişikliklər var.";
    })();
    const errorList = Object.values(errors);

    return (
        <form className="cms-page cms-clinic-form" onSubmit={submit} noValidate>
            <title>{`${isNew ? "Yeni tur" : name} | Sağlamlıq turizmi | Kliniken Allianz CMS`}</title>
            <nav className="cms-crumbs" aria-label="Breadcrumb">
                <ol>
                    <li><Link to="/admin/wellness">Sağlamlıq turizmi</Link></li>
                    <li aria-current="page">{isNew ? "Yeni tur" : name}</li>
                </ol>
            </nav>

            <div className="cms-head cms-head--top">
                <div className="cms-head__text">
                    <div className="cms-head__title">
                        <h1>{isNew ? "Yeni tur" : name}</h1>
                        {!isNew && <span className="cms-publish">Dərc olunub</span>}
                    </div>
                    <p>{isNew ? "Yeni tur · məcburi sahələr * ilə işarələnib" : `Redaktə et · /az/tours/${tour.id} · Rayon turu`}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/wellness" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
                    {/* "Qaralamaya keçir": hidden until the API has a publish status. */}
                    <button type="submit" className="cms-btn cms-btn--primary cms-btn--md" aria-busy={saving || undefined}>
                        {saving ? "Yadda saxlanılır…" : isNew ? "Dərc et" : "Yadda saxla"}
                    </button>
                </div>
            </div>

            {(errorList.length > 0 || failure) && (
                <div className="cms-alert cms-alert--danger" role="alert" tabIndex={-1} ref={summaryRef}>
                    <AlertIcon size={18} />
                    <div>
                        <strong>{failure ? "Yadda saxlamaq alınmadı" : `Yadda saxlamaq mümkün olmadı — ${errorList.length} xəta`}</strong>
                        <p>{failure || `${errorList.join(", ")}. Daxil etdiyiniz məlumat silinməyib.`}</p>
                    </div>
                </div>
            )}

            <div className="cms-detail">
                <div className="cms-detail__main">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-main`}>
                        <h2 id={`${id}-main`}>Əsas məlumatlar</h2>
                        <div className="cms-form">
                            <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(values.names[l].trim())}>
                                <div className="cms-form">
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-name-${lng}`}>Başlıq ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                        <input id={`${id}-name-${lng}`} value={values.names[lng]} onChange={(e) => setText("names", e.target.value)}
                                            dir={lng === "ar" ? "rtl" : undefined} aria-required={lng === "az" || undefined}
                                            aria-invalid={lng === "az" && errors.name ? true : undefined}
                                            aria-describedby={lng === "az" && errors.name ? `${id}-name-err` : undefined} />
                                        {lng === "az" && errors.name && <p className="cms-field-error" id={`${id}-name-err`}><AlertIcon size={16} />{errors.name}</p>}
                                    </div>
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-desc-${lng}`}>Təsvir ({LABEL[lng]})</label>
                                        <textarea id={`${id}-desc-${lng}`} rows={5} value={values.descriptions[lng]} onChange={(e) => setText("descriptions", e.target.value)}
                                            dir={lng === "ar" ? "rtl" : undefined} aria-describedby={`${id}-desc-hint`} />
                                        <p className="cms-input__hint" id={`${id}-desc-hint`}>Yalnız təsdiqlənmiş mətn. Kartda ilk abzas göstərilir.</p>
                                    </div>
                                </div>
                            </LangTabs>
                            <div className="cms-form__row">
                                <div className="cms-input">
                                    <label htmlFor={`${id}-type`}>Tip</label>
                                    <span className="cms-select">
                                        <select id={`${id}-type`} disabled aria-describedby={`${id}-type-hint`}><option>Rayon turu</option></select>
                                        <ChevronDownIcon size={16} />
                                    </span>
                                    <p className="cms-input__hint" id={`${id}-type-hint`}>Digər tiplər saytda sabit bölmələrdir; tip sahəsi backend-də əlavə olunanda seçiləcək.</p>
                                </div>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-duration`}>Müddət</label>
                                    <input id={`${id}-duration`} disabled placeholder="Təsdiqlənmiş müddət" aria-describedby={`${id}-duration-hint`} />
                                    <p className="cms-input__hint" id={`${id}-duration-hint`}>Backend-də müddət sahəsi əlavə olunanda aktiv olacaq.</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-included`}>
                        <div className="cms-panel__titles">
                            <h2 id={`${id}-included`}>Daxil olanlar</h2>
                            <p className="cms-panel__hint">Tur paketinə daxil olan təsdiqlənmiş xidmətlər</p>
                        </div>
                        <RepeaterList
                            items={values.services.map((s) => ({
                                key: s.key,
                                title: s.names.az || "—",
                                subtitle: s.id ? missingLocales(s.names) || "Bütün dillər doldurulub" : "Yadda saxlanmayıb",
                                isNew: !s.id,
                            }))}
                            onEdit={(i) => setDrawer({ index: i })}
                            onRemove={(i) => set({ services: values.services.filter((_, j) => j !== i) })}
                            onAdd={() => setDrawer({ index: null })}
                            addLabel="Element əlavə et"
                            emptyText="Hələ element əlavə olunmayıb."
                        />
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-photo`}>
                        <h2 id={`${id}-photo`}>Foto</h2>
                        <p className="cms-panel__hint">Əsas foto turun kartında və səhifəsinin başında göstərilir.</p>
                        <MediaField
                            mainUrl={mainUrl}
                            mainFile={values.mainFile}
                            onMain={(file) => set({ mainFile: file })}
                            gallery={gallery}
                            newImages={values.newImages}
                            onAdd={(files) => set({ newImages: [...values.newImages, ...files] })}
                            onRemoveExisting={(key) => set({ removedImages: [...values.removedImages, key] })}
                            onRemoveNew={(i) => set({ newImages: values.newImages.filter((_, j) => j !== i) })}
                            error={errors.image}
                        />
                    </section>
                </div>

                <aside className="cms-detail__side" aria-label="Dərc, əlaqələr və tərcümələr">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-publish`}>
                        <h2 id={`${id}-publish`}>Dərc vəziyyəti</h2>
                        <fieldset disabled aria-describedby={`${id}-publish-hint`}>
                            <legend className="visually-hidden">Dərc vəziyyəti</legend>
                            <div className="cms-radios">
                                <label className="cms-radio"><input type="radio" name={`${id}-pub`} readOnly /><span className="cms-radio__dot" aria-hidden="true" />Qaralama</label>
                                <label className="cms-radio is-checked"><input type="radio" name={`${id}-pub`} checked readOnly /><span className="cms-radio__dot" aria-hidden="true" />Dərc olunub</label>
                            </div>
                            <div className="cms-input">
                                <label htmlFor={`${id}-order`}>Sıra</label>
                                <input id={`${id}-order`} placeholder="—" />
                            </div>
                        </fieldset>
                        <p className="cms-panel__hint" id={`${id}-publish-hint`}>Saxlanan tur saytda dərhal görünür. Qaralama və sıra backend-də bu sahələr əlavə olunanda aktiv olacaq.</p>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-hotels`}>
                        <h2 id={`${id}-hotels`}>Əlaqəli otellər</h2>
                        <p className="cms-panel__hint">İstəyə bağlı. Seçilən otellər tur səhifəsində göstərilir. Sanatoriya ilə əlaqə backend-də əlavə olunanda burada seçiləcək.</p>
                        <fieldset className="cms-checks">
                            <legend className="visually-hidden">Otellər</legend>
                            {hotelsLoading && <p className="cms-panel__hint">Yüklənir…</p>}
                            {!hotelsLoading && !hotels.length && <p className="cms-panel__hint">Hələ otel yoxdur.</p>}
                            {hotels.map((h) => (
                                <label key={h.id} className="cms-check">
                                    <input type="checkbox" checked={values.hotels.includes(h.id)}
                                        onChange={(e) => set({ hotels: e.target.checked ? [...values.hotels, h.id] : values.hotels.filter((x) => x !== h.id) })} />
                                    <span className="cms-check__box" aria-hidden="true" />
                                    <span className="cms-check__text">{h.name}</span>
                                </label>
                            ))}
                        </fieldset>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-tr`}>
                        <h2 id={`${id}-tr`}>Tərcümələr</h2>
                        <LocaleBadges values={values.names} />
                        <p className="cms-panel__hint">
                            {missingLocales(values.names)
                                ? `${missingLocales(values.names)}: boş dildə saytda ingiliscə (o da yoxdursa AZ) mətn göstərilir.`
                                : "Bütün dillər doldurulub."}
                        </p>
                    </section>

                    {!isNew && (
                        <section className="cms-card cms-panel cms-danger-zone" aria-labelledby={`${id}-danger`}>
                            <h2 id={`${id}-danger`}>Turu sil</h2>
                            <p className="cms-panel__hint">Tur saytdan və CMS-dən birdəfəlik silinir.</p>
                            <button type="button" className="cms-btn cms-btn--danger" onClick={() => setConfirmDelete(true)}>Turu sil</button>
                        </section>
                    )}
                </aside>
            </div>

            {dirty && (
                <UnsavedBar
                    message={summary}
                    onCancel={() => { setValues(start); setErrors({}); setSubmitted(false); }}
                    onSave={() => submit()}
                    saving={saving}
                />
            )}

            {drawer && (
                <TextDrawer
                    title={drawer.index === null ? "Element əlavə et" : "Elementi redaktə et"}
                    subtitle={`${name} · daxil olan xidmət`}
                    fieldLabel="Element"
                    initial={drawer.index === null ? emptyTexts() : values.services[drawer.index].names}
                    onSave={saveService}
                    onClose={() => setDrawer(null)}
                />
            )}

            <ConfirmDialog
                open={confirmDelete}
                title="Turu silmək istəyirsiniz?"
                description={`${tour?.name ?? ""}: bu əməliyyat geri qaytarılmır.`}
                cancelLabel="Ləğv et"
                confirmLabel="Sil"
                loadingLabel="Silinir…"
                loading={deleting}
                onCancel={() => setConfirmDelete(false)}
                onConfirm={async () => {
                    try {
                        await deleteTour(tour.id).unwrap();
                        setValues(start);
                        navigate("/admin/wellness", { state: { flash: `${tour.name} silindi.` } });
                    } catch {
                        setConfirmDelete(false);
                        setFailure("Turu silmək alınmadı. Yenidən cəhd edin.");
                    }
                }}
            />
        </form>
    );
}

export default TourFormPage;
