import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDeleteOtelsMutation, useGetOtelsByIdQuery, usePostOtelsMutation, usePutOtelsMutation } from "../../../api/userApi.js";
import { OTEL_CARD_IMAGES, OTEL_IMAGES } from "../../../config/mediaUrls.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import CitySelect from "../../../components/admin/cms/CitySelect.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import { PublishBadge, PublishFields, STATUS } from "../../../components/admin/cms/Publish.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { altFieldErrors, altPatch } from "../../../components/admin/cms/apiForm.js";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { serverErrors } from "../../../components/admin/cms/serverErrors.js";
import { moveItem } from "../../../components/admin/cms/useSortable.js";
import { AlertIcon, ArrowLeftIcon } from "../../../components/admin/CmsIcons.jsx";
import {
    GALLERY_MAX, LINK_MAX, NAME_MAX, SERVER_FIELDS, createForm, emptyTexts, hotelGallery, linkError, texts, updateForm, validateHotel,
} from "./hotelModel.js";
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

const initialValues = (hotel) => ({
    names: hotel ? texts(hotel, "name") : emptyTexts(),
    descriptions: hotel ? texts(hotel, "description") : emptyTexts(),
    city: hotel?.cityId ?? "",
    slug: hotel ? hotel.slugEng || hotel.slug || "" : "",
    link: hotel?.otelLink ?? "",
    // The saved «Keçid yoxlanılıb» (older hotels: false); editing the link clears it.
    linkChecked: Boolean(hotel?.otelLink && hotel?.linkVerified),
    status: hotel ? hotel.status || STATUS.PUBLISHED : STATUS.DRAFT,
    order: hotel?.sortOrder ? String(hotel.sortOrder) : "",
    mainAlt: hotel ? texts(hotel, "cardImageAlt") : emptyTexts(),
    mainFile: null,
    gallery: hotelGallery(hotel),
    newImages: [],
    newAlts: [],
    removedImages: [],
});

/** Figma "CMS — Otellər · Redaktə et" (237:45448 · link error 237:45714 · tablet 237:46195 · mobile 237:46660). */
function HotelForm({ hotel }) {
    const isNew = !hotel;
    const navigate = useNavigate();
    const id = useId();
    const summaryRef = useRef(null);
    const [postHotel, { isLoading: creating }] = usePostOtelsMutation();
    const [putHotel, { isLoading: updating }] = usePutOtelsMutation();
    const [deleteHotel, { isLoading: deleting }] = useDeleteOtelsMutation();
    const start = useMemo(() => initialValues(hotel), [hotel]);
    const [values, setValues] = useState(start);
    const [lng, setLng] = useState("az");
    const [errors, setErrors] = useState({});
    // The rules of the last save attempt ("draft" | "publish" | "keep"); fields re-check with them.
    const [submitted, setSubmitted] = useState(null);
    const [failure, setFailure] = useState("");
    // Which header button saves: "draft" (Qaralama kimi saxla) or "primary".
    const [busyButton, setBusyButton] = useState(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const saving = creating || updating;
    const dirty = JSON.stringify(values) !== JSON.stringify(start) || values.mainFile !== null || values.newImages.length > 0;

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const hasMainOf = (v) => Boolean(v.mainFile || hotel?.cardImage);
    const set = (patch) => setValues((v) => {
        const next = { ...v, ...patch };
        if (submitted) setErrors(validateHotel(next, { isNew, mode: submitted, hasMain: hasMainOf(next) }));
        return next;
    });
    const setText = (field, value) => set({ [field]: { ...values[field], [lng]: value } });
    const name = values.names.az.trim() || hotel?.name || "Yeni otel";
    const gallery = values.gallery.map((g) => ({ file: g.name, url: OTEL_IMAGES + g.name, alt: g.alt }));
    const err = (k) => errors[k] && <p className="cms-field-error" id={`${id}-${k}-err`}><AlertIcon size={16} />{errors[k]}</p>;
    const desc = (key, hint) => (errors[key] ? `${id}-${key}-err` : hint);

    // Figma: a new or draft hotel has "Qaralama kimi saxla" + "Dərc et" (237:45714),
    // a published one "Qaralama kimi saxla" + "Yadda saxla" (237:45448).
    const publishButton = isNew || start.status === STATUS.DRAFT;

    /**
     * `as`: the status of the button pressed ("Dərc et", "Qaralama kimi saxla"), else the
     * radio's. `button` says which header button shows the busy label.
     */
    const submit = async (e, as, button = "primary") => {
        e?.preventDefault?.();
        if (saving) return;
        const status = as ?? values.status;
        const statusToSend = isNew || status !== start.status ? status : null;
        const mode = status === STATUS.DRAFT ? "draft" : statusToSend ? "publish" : "keep";
        setSubmitted(mode);
        setFailure("");
        const found = validateHotel(values, { isNew, mode, hasMain: hasMainOf(values) });
        setErrors(found);
        if (Object.keys(found).length) {
            if (found.name) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
            return;
        }
        setBusyButton(button);
        try {
            if (isNew) await postHotel(createForm(values, status)).unwrap();
            else await putHotel(updateForm(values, hotel, statusToSend)).unwrap();
            setValues(start); // no unload prompt on the way out
            const flash = isNew
                ? status === STATUS.PUBLISHED ? `${name} əlavə edildi və saytda dərc olundu.` : `${name} qaralama kimi saxlanıldı.`
                : statusToSend === STATUS.DRAFT ? `${name} qaralamaya keçirildi: saytda görünmür.`
                    : statusToSend === STATUS.PUBLISHED ? `${name} saytda dərc olundu.` : `${name} yadda saxlanıldı.`;
            navigate("/admin/hotels", { state: { flash } });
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
    const errorList = Object.values(errors);
    const linkProblem = errors.link || errors.linkChecked;
    const publishing = submitted === "publish";
    const draftBusy = saving && busyButton === "draft";
    const primaryBusy = saving && !draftBusy;

    return (
        <form className="cms-page cms-clinic-form" onSubmit={(e) => submit(e, publishButton ? STATUS.PUBLISHED : undefined)} noValidate>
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
                        {!isNew && <PublishBadge status={start.status} />}
                    </div>
                    <p>{isNew ? "Yeni otel · məcburi sahələr * ilə işarələnib" : "Redaktə et · /az/services/additional · Otellər"}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/hotels" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
                    <button type="button" className="cms-btn cms-btn--outline cms-btn--md" onClick={() => submit(null, STATUS.DRAFT, "draft")}
                        aria-busy={draftBusy || undefined}>
                        {draftBusy ? "Yadda saxlanılır…" : "Qaralama kimi saxla"}
                    </button>
                    <button type="submit" className="cms-btn cms-btn--primary cms-btn--md" aria-busy={primaryBusy || undefined}>
                        {primaryBusy ? "Yadda saxlanılır…" : publishButton ? "Dərc et" : "Yadda saxla"}
                    </button>
                </div>
            </div>

            {(errorList.length > 0 || failure) && (
                <div className="cms-alert cms-alert--danger" role="alert" tabIndex={-1} ref={summaryRef}>
                    <AlertIcon size={18} />
                    <div>
                        <strong>{failure ? "Yadda saxlamaq alınmadı" : linkProblem && errorList.length === 1
                            ? `${publishing ? "Dərc etmək" : "Yadda saxlamaq"} mümkün olmadı — xarici keçid yoxlanılmayıb`
                            : `${publishing ? "Dərc etmək" : "Yadda saxlamaq"} mümkün olmadı — ${errorList.length} xəta`}</strong>
                        <p>{failure || (linkProblem && errorList.length === 1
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
                                <div className="cms-form">
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-name-${lng}`}>Otel adı ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                        <input id={`${id}-name-${lng}`} value={values.names[lng]} dir={lng === "ar" ? "rtl" : undefined}
                                            maxLength={lng === "az" ? NAME_MAX : undefined}
                                            onChange={(e) => setText("names", e.target.value)}
                                            aria-required={lng === "az" || undefined} aria-invalid={lng === "az" && errors.name ? true : undefined}
                                            aria-describedby={lng === "az" ? desc("name") : undefined} />
                                        {lng === "az" && err("name")}
                                    </div>
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-desc-${lng}`}>Təsvir ({LABEL[lng]})</label>
                                        <textarea id={`${id}-desc-${lng}`} rows={3} value={values.descriptions[lng]} dir={lng === "ar" ? "rtl" : undefined}
                                            onChange={(e) => setText("descriptions", e.target.value)} placeholder="Otelin təsdiqlənmiş qısa təsviri"
                                            aria-invalid={errors.description ? true : undefined} aria-describedby={desc("description", `${id}-desc-hint`)} />
                                        {err("description")}
                                        <p className="cms-input__hint" id={`${id}-desc-hint`}>Yalnız təsdiqlənmiş mətn</p>
                                    </div>
                                </div>
                            </LangTabs>
                            {/* Hotels are in Azerbaijan: the city comes from GET /City/get-all-cities?countryId=azerbaijan. Optional, also for publishing. */}
                            <div className="cms-input">
                                <label htmlFor={`${id}-city`}>Şəhər</label>
                                <CitySelect id={`${id}-city`} countryId="azerbaijan" value={values.city} onChange={(city) => set({ city })}
                                    current={hotel?.cityId && hotel.cityId === values.city ? hotel.city : ""}
                                    invalid={Boolean(errors.city)} describedBy={desc("city", `${id}-city-hint`)} />
                                {err("city")}
                                <p className="cms-input__hint" id={`${id}-city-hint`}>Ölkə: Azərbaycan (sabit) · istəyə bağlı</p>
                            </div>
                            {/* "Ulduz" (raiting): not in the Figma form (237:45448) and no longer required by the API, so it is hidden.
                                The API keeps a hotel's saved rating when the field is not sent.
                            <div className="cms-input">
                                <label htmlFor={`${id}-stars`}>Ulduz</label>
                                <span className="cms-select">
                                    <select id={`${id}-stars`} value={values.rating} onChange={(e) => set({ rating: Number(e.target.value) })}>
                                        <option value={0}>Seçin</option>
                                        {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} ulduz</option>)}
                                    </select>
                                    <ChevronDownIcon size={16} />
                                </span>
                            </div>
                            */}
                            <div className="cms-input">
                                <label htmlFor={`${id}-slug`}>Slug <span className="cms-req" aria-hidden="true">*</span></label>
                                <input id={`${id}-slug`} value={values.slug} onChange={(e) => set({ slug: e.target.value })}
                                    placeholder="avtomatik yaradılır" dir="ltr" maxLength={200} spellCheck={false} autoCapitalize="off" autoComplete="off"
                                    aria-invalid={errors.slug ? true : undefined} aria-describedby={desc("slug", `${id}-slug-hint`)} />
                                {err("slug")}
                                <p className="cms-input__hint" id={`${id}-slug-hint`}>Unikal · kiçik hərf, tire ilə</p>
                            </div>
                        </div>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-link`}>
                        <h2 id={`${id}-link`}>Xarici keçid</h2>
                        <p className="cms-panel__hint">Yalnız yoxlanılmış rəsmi keçid. Saytda yeni pəncərədə açılır.</p>
                        <div className="cms-input">
                            <label htmlFor={`${id}-url`}>Xarici keçid (URL) <span className="cms-req" aria-hidden="true">*</span></label>
                            <input id={`${id}-url`} type="url" inputMode="url" placeholder="https://" value={values.link} maxLength={LINK_MAX}
                                onChange={(e) => set({ link: e.target.value, linkChecked: false })}
                                aria-invalid={errors.link ? true : undefined} aria-describedby={desc("link", `${id}-url-hint`)} />
                            {err("link")}
                            <p className="cms-input__hint" id={`${id}-url-hint`}>Dərc üçün məcburidir · https:// ilə</p>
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
                        <p className="cms-panel__hint">Əsas foto (otel kartında göstərilir) və qalereya ({GALLERY_MAX}) · istəyə bağlı. Alt mətn məcburidir.</p>
                        <MediaField
                            mainUrl={hotel?.cardImage ? OTEL_CARD_IMAGES + hotel.cardImage : ""}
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

                <aside className="cms-detail__side" aria-label="Dərc və tərcümələr">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-publish`}>
                        <h2 id={`${id}-publish`}>Dərc vəziyyəti</h2>
                        <PublishFields id={id} status={values.status} onStatus={(status) => set({ status })}
                            order={values.order} onOrder={(order) => set({ order })}
                            orderHint="Siyahıdakı mövqe" orderError={errors.sortOrder} />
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
                    onCancel={() => { setValues(start); setErrors({}); setSubmitted(null); setFailure(""); }}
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
