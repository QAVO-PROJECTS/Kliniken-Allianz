import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    useDeleteToursMutation, useGetAllOtelsQuery, useGetAllSanatoriumQuery, useGetToursByIdQuery, usePostToursMutation, usePutToursMutation,
} from "../../../api/userApi.js";
import { TOUR_CARD_IMG, TOUR_IMAGES } from "../../../config/mediaUrls.js";
import { tourPath } from "../../../config/tours.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import { PublishBadge, PublishFields, STATUS } from "../../../components/admin/cms/Publish.jsx";
import RepeaterList from "../../../components/admin/cms/RepeaterList.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { altFieldErrors, altPatch } from "../../../components/admin/cms/apiForm.js";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { serverErrors } from "../../../components/admin/cms/serverErrors.js";
import { moveItem } from "../../../components/admin/cms/useSortable.js";
import { AlertIcon, ArrowLeftIcon, ChevronDownIcon } from "../../../components/admin/CmsIcons.jsx";
import TextDrawer from "../sanatoriums/TextDrawer.jsx";
import {
    DESCRIPTION_MAX, DURATION_MAX, GALLERY_MAX, NAME_MAX, SERVER_FIELDS, TOUR_TYPES, cardImageOf, createForm, emptyTexts, linkOf,
    readServices, texts, tourGallery, typeLabel, updateForm, validateTour,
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
    durations: tour ? texts(tour, "duration") : emptyTexts(),
    type: tour?.type ?? "",
    // The site's URLs use the English slug (recordSlug); older tours may only have the AZ one.
    slug: tour ? tour.slugEng || tour.slug || "" : "",
    link: linkOf(tour),
    status: tour ? tour.status || STATUS.PUBLISHED : STATUS.DRAFT,
    order: tour?.sortOrder ? String(tour.sortOrder) : "",
    services: readServices(tour),
    mainAlt: tour ? texts(tour, "cardImageAlt") : emptyTexts(),
    mainFile: null,
    gallery: tourGallery(tour),
    newImages: [],
    newAlts: [],
    removedImages: [],
});

const recordName = (r) => r.name || r.nameEng || "—";
const linkLabel = (r) => `${recordName(r)}${r.status === STATUS.DRAFT ? " · qaralama" : ""}`;

/** Figma "CMS — Sağlamlıq turizmi · Yeni / Redaktə et" (234:41036 · 234:41338 · link open 234:41678 · tablet 234:42264 · mobile 234:42686). */
function TourForm({ tour }) {
    const isNew = !tour;
    const navigate = useNavigate();
    const id = useId();
    const summaryRef = useRef(null);
    // "Əlaqəli sanatoriya": the admin lists (drafts included) of sanatoriums and hotels.
    const { data: sanatoriumData, isLoading: sanatoriumsLoading } = useGetAllSanatoriumQuery();
    const { data: hotelsData, isLoading: hotelsLoading } = useGetAllOtelsQuery();
    const [postTour, { isLoading: creating }] = usePostToursMutation();
    const [putTour, { isLoading: updating }] = usePutToursMutation();
    const [deleteTour, { isLoading: deleting }] = useDeleteToursMutation();

    const start = useMemo(() => initialValues(tour), [tour]);
    const [values, setValues] = useState(start);
    const [lng, setLng] = useState("az");
    const [errors, setErrors] = useState({});
    // The rules of the last save attempt ("draft" | "publish" | "keep"); fields re-check with them.
    const [submitted, setSubmitted] = useState(null);
    const [failure, setFailure] = useState("");
    // Which header button saves: "draft" (Qaralama kimi saxla / Qaralamaya keçir) or "primary".
    const [busyButton, setBusyButton] = useState(null);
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

    const mainImage = cardImageOf(tour);
    const hasMainOf = (v) => Boolean(v.mainFile || mainImage);
    const set = (patch) => setValues((v) => {
        const next = { ...v, ...patch };
        if (submitted) setErrors(validateTour(next, { isNew, mode: submitted, hasMain: hasMainOf(next) }));
        return next;
    });
    const setText = (field, value) => set({ [field]: { ...values[field], [lng]: value } });

    const sanatoriums = useMemo(() => (Array.isArray(sanatoriumData?.data) ? sanatoriumData.data : []), [sanatoriumData]);
    const hotels = useMemo(() => (Array.isArray(hotelsData?.data) ? hotelsData.data : []), [hotelsData]);
    const linksLoading = sanatoriumsLoading || hotelsLoading;
    const linkListed = !values.link
        || sanatoriums.some((s) => `sanatorium:${s.id}` === values.link)
        || hotels.some((h) => `otel:${h.id}` === values.link);
    const savedLink = values.link === start.link ? tour?.linkedSanatorium ?? tour?.linkedOtel : null;

    const name = values.names.az.trim() || tour?.name || "Yeni tur";
    const gallery = values.gallery.map((g) => ({ file: g.name, url: TOUR_IMAGES + g.name, alt: g.alt }));
    const savedPath = tour ? `/az${tourPath(tour)}` : "";
    const slugPath = `/az/services/wellness/${values.slug.trim() || "{slug}"}`;

    /**
     * `as`: the status of the button pressed (new tour, or "Qaralamaya keçir"), else
     * the radio's. `button` says which header button shows the busy label.
     */
    const submit = async (e, as, button = "primary") => {
        e?.preventDefault?.();
        if (saving) return;
        const status = as ?? values.status;
        const statusToSend = isNew || status !== start.status ? status : null;
        const mode = status === STATUS.DRAFT ? "draft" : statusToSend ? "publish" : "keep";
        setSubmitted(mode);
        setFailure("");
        const found = validateTour(values, { isNew, mode, hasMain: hasMainOf(values) });
        setErrors(found);
        if (Object.keys(found).length) {
            if (found.name) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
            return;
        }
        setBusyButton(button);
        try {
            if (isNew) await postTour(createForm(values, status)).unwrap();
            else await putTour(updateForm(values, tour, statusToSend)).unwrap();
            setValues(start); // no unload prompt on the way out
            const flash = isNew
                ? status === STATUS.PUBLISHED ? `${name} əlavə edildi və saytda dərc olundu.` : `${name} qaralama kimi saxlanıldı.`
                : statusToSend === STATUS.DRAFT ? `${name} qaralamaya keçirildi: saytda görünmür.`
                    : statusToSend === STATUS.PUBLISHED ? `${name} saytda dərc olundu.` : `${name} yadda saxlanıldı.`;
            navigate("/admin/wellness", { state: { flash } });
        } catch (error) {
            const { fields, failure: text } = serverErrors(error, SERVER_FIELDS);
            setErrors(fields);
            setFailure(text);
            if (fields.name) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
        } finally {
            setBusyButton(null);
        }
    };

    const saveService = (text) => {
        if (drawer.index === null) set({ services: [...values.services, { id: null, key: `new-${Date.now()}`, names: text }] });
        else set({ services: values.services.map((s, i) => (i === drawer.index ? { ...s, names: text } : s)) });
        setDrawer(null);
    };

    const summary = (() => {
        const added = values.services.filter((s) => !s.id).length;
        const removed = start.services.filter((o) => !values.services.some((s) => s.id === o.id)).length;
        const parts = [
            added && `${added} element əlavə edildi`,
            removed && `${removed} element silindi`,
            values.link !== start.link && "əlaqə dəyişdi",
            (values.newImages.length || values.mainFile) && "yeni şəkil",
            values.removedImages.length && `${values.removedImages.length} şəkil silindi`,
        ].filter(Boolean);
        return parts.length ? `${parts.join(", ")} — yadda saxlanmayıb.` : "Yadda saxlanmamış dəyişikliklər var.";
    })();
    const errorList = Object.values(errors);
    const err = (key) => errors[key] && <p className="cms-field-error" id={`${id}-${key}-err`}><AlertIcon size={16} />{errors[key]}</p>;
    const desc = (key, hint) => (errors[key] ? `${id}-${key}-err` : hint);
    const publishing = submitted === "publish";
    const draftButton = isNew ? "Qaralama kimi saxla" : start.status === STATUS.PUBLISHED ? "Qaralamaya keçir" : "";
    const draftBusy = saving && busyButton === "draft";
    const primaryBusy = saving && !draftBusy;
    const savedType = typeLabel(start.type);

    return (
        <form className="cms-page cms-clinic-form" onSubmit={(e) => submit(e, isNew ? STATUS.PUBLISHED : undefined)} noValidate>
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
                        {!isNew && <PublishBadge status={start.status} />}
                    </div>
                    <p>{isNew ? "Yeni tur · məcburi sahələr * ilə işarələnib" : `Redaktə et · ${savedPath}${savedType ? ` · ${savedType}` : ""}`}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/wellness" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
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
                            <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(values.names[l].trim())}>
                                <div className="cms-form">
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-name-${lng}`}>Başlıq ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                        <input id={`${id}-name-${lng}`} value={values.names[lng]} onChange={(e) => setText("names", e.target.value)}
                                            maxLength={lng === "az" ? NAME_MAX : undefined}
                                            dir={lng === "ar" ? "rtl" : undefined} aria-required={lng === "az" || undefined}
                                            aria-invalid={lng === "az" && errors.name ? true : undefined}
                                            aria-describedby={lng === "az" ? desc("name") : undefined} />
                                        {lng === "az" && err("name")}
                                    </div>
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-desc-${lng}`}>Təsvir ({LABEL[lng]})</label>
                                        <textarea id={`${id}-desc-${lng}`} rows={5} value={values.descriptions[lng]} onChange={(e) => setText("descriptions", e.target.value)}
                                            maxLength={lng === "az" ? DESCRIPTION_MAX : undefined}
                                            dir={lng === "ar" ? "rtl" : undefined} aria-invalid={errors.description ? true : undefined}
                                            aria-describedby={desc("description", `${id}-desc-hint`)} />
                                        {err("description")}
                                        <p className="cms-input__hint" id={`${id}-desc-hint`}>Yalnız təsdiqlənmiş mətn. Kartda ilk abzas göstərilir.</p>
                                    </div>
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-duration-${lng}`}>Müddət ({LABEL[lng]})</label>
                                        <input id={`${id}-duration-${lng}`} value={values.durations[lng]} onChange={(e) => setText("durations", e.target.value)}
                                            maxLength={DURATION_MAX} placeholder="Təsdiqlənmiş müddət" dir={lng === "ar" ? "rtl" : undefined}
                                            aria-invalid={errors.duration ? true : undefined} aria-describedby={desc("duration", `${id}-duration-hint`)} />
                                        {err("duration")}
                                        <p className="cms-input__hint" id={`${id}-duration-hint`}>Yalnız təsdiqlənmiş müddət (məs. Naftalan turu: 1–3 gün)</p>
                                    </div>
                                </div>
                            </LangTabs>
                            <div className="cms-input">
                                <label htmlFor={`${id}-type`}>Tip <span className="cms-req" aria-hidden="true">*</span></label>
                                <span className="cms-select">
                                    <select id={`${id}-type`} value={values.type} onChange={(e) => set({ type: e.target.value })}
                                        aria-invalid={errors.type ? true : undefined} aria-describedby={desc("type", `${id}-type-hint`)}>
                                        {/* A saved type can be changed, not cleared (the API ignores ""). */}
                                        <option value="" disabled={Boolean(start.type)}>Tip seçin</option>
                                        {TOUR_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                                    </select>
                                    <ChevronDownIcon size={16} />
                                </span>
                                {err("type")}
                                <p className="cms-input__hint" id={`${id}-type-hint`}>{TOUR_TYPES.map((t) => t.label).join(" · ")}</p>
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
                        {err("services")}
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-photo`}>
                        <h2 id={`${id}-photo`}>Foto</h2>
                        <p className="cms-panel__hint">Əsas foto turun kartında və səhifəsinin başında göstərilir; qalereya ({GALLERY_MAX}). Alt mətn məcburidir.</p>
                        <MediaField
                            mainUrl={mainImage ? TOUR_CARD_IMG + mainImage : ""}
                            mainFile={values.mainFile}
                            onMain={(file) => set({ mainFile: file })}
                            gallery={gallery}
                            newImages={values.newImages}
                            onAdd={(files) => set({ newImages: [...values.newImages, ...files], newAlts: [...values.newAlts, ...files.map(emptyTexts)] })}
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
                                errors: altFieldErrors(errors, values),
                            }}
                        />
                        {err("gallery")}
                    </section>
                </div>

                <aside className="cms-detail__side" aria-label="Dərc, əlaqə və tərcümələr">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-publish`}>
                        <h2 id={`${id}-publish`}>Dərc vəziyyəti</h2>
                        <PublishFields id={id} status={values.status} onStatus={(status) => set({ status })}
                            order={values.order} onOrder={(order) => set({ order })}
                            orderHint="Siyahıdakı mövqe" orderError={errors.sortOrder} />
                    </section>

                    {/* Figma "Əlaqəli sanatoriya" (234:41678): one sanatorium or one hotel (linkedSanatoriumId / linkedOtelId). */}
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-linked`}>
                        <h2 id={`${id}-linked`}>Əlaqəli sanatoriya</h2>
                        <p className="cms-panel__hint">İstəyə bağlı əlaqə — sanatoriya və ya otel (yalnız biri).</p>
                        <div className="cms-input">
                            <label htmlFor={`${id}-link`}>Sanatoriya və ya otel</label>
                            <span className="cms-select">
                                <select id={`${id}-link`} value={values.link} onChange={(e) => set({ link: e.target.value })}
                                    aria-invalid={errors.link ? true : undefined} aria-describedby={desc("link", `${id}-link-hint`)}
                                    aria-busy={linksLoading || undefined}>
                                    <option value="">{linksLoading ? "Yüklənir…" : "Seçilməyib (istəyə bağlı)"}</option>
                                    {!linkListed && <option value={values.link}>{savedLink ? recordName(savedLink) : "Seçilmiş qeyd"}</option>}
                                    {sanatoriums.length > 0 && (
                                        <optgroup label="Sanatoriyalar">
                                            {sanatoriums.map((s) => <option key={s.id} value={`sanatorium:${s.id}`}>{linkLabel(s)}</option>)}
                                        </optgroup>
                                    )}
                                    {hotels.length > 0 && (
                                        <optgroup label="Otellər">
                                            {hotels.map((h) => <option key={h.id} value={`otel:${h.id}`}>{linkLabel(h)}</option>)}
                                        </optgroup>
                                    )}
                                </select>
                                <ChevronDownIcon size={16} />
                            </span>
                            {err("link")}
                            <p className="cms-input__hint" id={`${id}-link-hint`}>İstəyə bağlı</p>
                        </div>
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
                    onCancel={() => { setValues(start); setErrors({}); setSubmitted(null); setFailure(""); }}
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
