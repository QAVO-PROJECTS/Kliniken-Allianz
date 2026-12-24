import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    useDeleteSanatoriumMutation, useGetSanatoriumByIdQuery, usePostSanatoriumMutation, usePutSanatoriumMutation,
} from "../../../api/userApi.js";
import { SANATORIUM_CARD_IMAGES, SANATORIUM_IMAGES } from "../../../config/mediaUrls.js";
import { sanatoriumPath } from "../../../config/recordSlug.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import CitySelect from "../../../components/admin/cms/CitySelect.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import { PublishBadge, PublishFields, STATUS } from "../../../components/admin/cms/Publish.jsx";
import RepeaterList from "../../../components/admin/cms/RepeaterList.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { altFieldErrors, altPatch } from "../../../components/admin/cms/apiForm.js";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { youtubeId } from "../../../components/admin/cms/media.js";
import { serverErrors } from "../../../components/admin/cms/serverErrors.js";
import { moveItem } from "../../../components/admin/cms/useSortable.js";
import { AlertIcon, ArrowLeftIcon, CloseIcon, PlusIcon } from "../../../components/admin/CmsIcons.jsx";
import ItemDrawer from "./ItemDrawer.jsx";
import {
    GALLERY_MAX, SERVER_FIELDS, changeSummary, createForm, emptyTexts, readRooms, readServices, sanatoriumGallery, texts, updateForm, validateSanatorium,
} from "./sanatoriumModel.js";
import "../clinics/clinics.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };
/** API: a video link is at most 300 characters. */
const VIDEO_MAX = 300;
const snippet = (t) => (t.length > 90 ? `${t.slice(0, 90).trim()}…` : t);

function SanatoriumFormPage() {
    const { id } = useParams();
    const isNew = !id;
    const { data, isLoading, isError } = useGetSanatoriumByIdQuery(id, { skip: isNew, refetchOnMountOrArgChange: true });
    const item = data?.data;

    if (!isNew && isLoading) return <div className="cms-page"><div className="cms-card cms-sort-skeleton" aria-busy="true" /></div>;
    if (!isNew && (isError || !item)) {
        return (
            <div className="cms-page">
                <div className="cms-card cms-empty">
                    <h1>Sanatoriya tapılmadı</h1>
                    <p>Bu sanatoriya silinib və ya ünvan səhvdir.</p>
                    <Link to="/admin/sanatoriums" className="cms-btn cms-btn--outline">Siyahıya qayıt</Link>
                </div>
            </div>
        );
    }
    return <SanatoriumForm key={item?.id ?? "new"} item={item} />;
}

const initialValues = (item) => ({
    city: item?.cityId ?? "",
    // The site's URLs use the English slug (recordSlug); older sanatoriums may only have the AZ one.
    slug: item ? item.slugEng || item.slug || "" : "",
    status: item ? item.status || STATUS.PUBLISHED : STATUS.DRAFT,
    order: item?.sortOrder ? String(item.sortOrder) : "",
    names: item ? texts(item, "name") : emptyTexts(),
    descriptions: item ? texts(item, "description") : emptyTexts(),
    mainAlt: item ? texts(item, "cardImageAlt") : emptyTexts(),
    rooms: readRooms(item),
    services: readServices(item),
    videos: item?.videos ?? [],
    mainFile: null,
    gallery: sanatoriumGallery(item),
    newImages: [],
    newAlts: [],
    removedImages: [],
});

/** Figma "CMS — Sanatoriyalar · Yeni / Redaktə et" (232:39075 · 232:39397 · unsaved 232:39829 · tablet 232:40525 · mobile 232:41031). */
function SanatoriumForm({ item }) {
    const isNew = !item;
    const navigate = useNavigate();
    const id = useId();
    const summaryRef = useRef(null);
    const [postSanatorium, { isLoading: creating }] = usePostSanatoriumMutation();
    const [putSanatorium, { isLoading: updating }] = usePutSanatoriumMutation();
    const [deleteSanatorium, { isLoading: deleting }] = useDeleteSanatoriumMutation();

    const start = useMemo(() => initialValues(item), [item]);
    const [values, setValues] = useState(start);
    const [lng, setLng] = useState("az");
    const [errors, setErrors] = useState({});
    // The rules of the last save attempt ("draft" | "publish" | "keep"); fields re-check with them.
    const [submitted, setSubmitted] = useState(null);
    const [failure, setFailure] = useState("");
    // Which header button saves: "draft" (Qaralama kimi saxla / Qaralamaya keçir) or "primary".
    const [busyButton, setBusyButton] = useState(null);
    const [drawer, setDrawer] = useState(null);
    const [videoUrl, setVideoUrl] = useState("");
    const [videoError, setVideoError] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const saving = creating || updating;
    const dirty = JSON.stringify(values) !== JSON.stringify(start) || values.mainFile !== null || values.newImages.length > 0;

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const hasMainOf = (v) => Boolean(v.mainFile || item?.sanatoriumCardImage);
    const set = (patch) => setValues((v) => {
        const next = { ...v, ...patch };
        if (submitted) setErrors(validateSanatorium(next, { isNew, mode: submitted, hasMain: hasMainOf(next) }));
        return next;
    });
    const setText = (field, value) => set({ [field]: { ...values[field], [lng]: value } });

    const name = values.names.az.trim() || item?.name || "Yeni sanatoriya";
    const gallery = values.gallery.map((g) => ({ file: g.name, url: SANATORIUM_IMAGES + g.name, alt: g.alt }));
    const savedPath = item ? `/az${sanatoriumPath(item)}` : "";
    const slugPath = `/az/sanatoriums/${values.slug.trim() || "{slug}"}`;

    /**
     * `as`: the status of the button pressed (new sanatorium, or "Qaralamaya keçir"), else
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
        const found = validateSanatorium(values, { isNew, mode, hasMain: hasMainOf(values) });
        setErrors(found);
        if (Object.keys(found).length) {
            if (found.name) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
            return;
        }
        setBusyButton(button);
        try {
            if (isNew) await postSanatorium(createForm(values, status)).unwrap();
            else await putSanatorium(updateForm(values, item, statusToSend)).unwrap();
            setValues(start); // no unload prompt on the way out
            const flash = isNew
                ? status === STATUS.PUBLISHED ? `${name} əlavə edildi və saytda dərc olundu.` : `${name} qaralama kimi saxlanıldı.`
                : statusToSend === STATUS.DRAFT ? `${name} qaralamaya keçirildi: saytda görünmür.`
                    : statusToSend === STATUS.PUBLISHED ? `${name} saytda dərc olundu.` : `${name} yadda saxlanıldı.`;
            navigate("/admin/sanatoriums", { state: { flash } });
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

    const addVideo = () => {
        const url = videoUrl.trim();
        if (!url) return;
        if (!youtubeId(url)) { setVideoError("YouTube linki daxil edin (youtube.com və ya youtu.be)"); return; }
        if (values.videos.includes(url)) { setVideoError("Bu video artıq əlavə olunub"); return; }
        set({ videos: [...values.videos, url] });
        setVideoUrl("");
        setVideoError("");
    };

    const listOf = (kind) => (kind === "room" ? "rooms" : "services");
    const saveDrawer = ({ names, descriptions }) => {
        const field = listOf(drawer.kind);
        const list = values[field];
        set({
            [field]: drawer.index === null
                ? [...list, { id: null, key: `new-${Date.now()}`, names, descriptions }]
                : list.map((x, i) => (i === drawer.index ? { ...x, names, descriptions } : x)),
        });
        setDrawer(null);
    };

    const errorList = Object.values(errors);
    const err = (key) => errors[key] && <p className="cms-field-error" id={`${id}-${key}-err`}><AlertIcon size={16} />{errors[key]}</p>;
    const desc = (key, hint) => (errors[key] ? `${id}-${key}-err` : hint);
    const publishing = submitted === "publish";
    const draftButton = isNew ? "Qaralama kimi saxla" : start.status === STATUS.PUBLISHED ? "Qaralamaya keçir" : "";
    const draftBusy = saving && busyButton === "draft";
    const primaryBusy = saving && !draftBusy;
    const room = drawer?.kind === "room";

    return (
        <form className="cms-page cms-clinic-form" onSubmit={(e) => submit(e, isNew ? STATUS.PUBLISHED : undefined)} noValidate>
            <title>{`${isNew ? "Yeni sanatoriya" : name} | Sanatoriyalar | Kliniken Allianz CMS`}</title>
            <nav className="cms-crumbs" aria-label="Breadcrumb">
                <ol>
                    <li><Link to="/admin/sanatoriums">Sanatoriyalar</Link></li>
                    <li aria-current="page">{isNew ? "Yeni sanatoriya" : name}</li>
                </ol>
            </nav>

            <div className="cms-head cms-head--top">
                <div className="cms-head__text">
                    <div className="cms-head__title">
                        <h1>{isNew ? "Yeni sanatoriya" : name}</h1>
                        {!isNew && <PublishBadge status={start.status} />}
                    </div>
                    <p>{isNew ? "Yeni sanatoriya · məcburi sahələr * ilə işarələnib" : `Redaktə et · ${savedPath}`}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/sanatoriums" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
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
                                        <label htmlFor={`${id}-name-${lng}`}>Sanatoriya adı ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                        <input id={`${id}-name-${lng}`} value={values.names[lng]} onChange={(e) => setText("names", e.target.value)}
                                            dir={lng === "ar" ? "rtl" : undefined} aria-required={lng === "az" || undefined}
                                            aria-invalid={lng === "az" && errors.name ? true : undefined}
                                            aria-describedby={lng === "az" ? desc("name") : undefined} />
                                        {lng === "az" && err("name")}
                                    </div>
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-desc-${lng}`}>Təsvir ({LABEL[lng]})</label>
                                        <textarea id={`${id}-desc-${lng}`} rows={5} value={values.descriptions[lng]} onChange={(e) => setText("descriptions", e.target.value)}
                                            dir={lng === "ar" ? "rtl" : undefined} aria-describedby={`${id}-desc-hint`} />
                                        <p className="cms-input__hint" id={`${id}-desc-hint`}>Yalnız təsdiqlənmiş mətn; müalicə nəticəsi iddiası yazılmır</p>
                                    </div>
                                </div>
                            </LangTabs>
                            {/* Every sanatorium is in Azerbaijan: only the city is chosen (GET /City/get-all-cities?countryId=azerbaijan). */}
                            <div className="cms-input">
                                <label htmlFor={`${id}-city`}>Yer (ölkə · şəhər) <span className="cms-req" aria-hidden="true">*</span></label>
                                <CitySelect id={`${id}-city`} countryId="azerbaijan" value={values.city} onChange={(city) => set({ city })}
                                    current={item?.cityId && item.cityId === values.city ? item.city : ""}
                                    optionLabel={(city) => `Azərbaycan · ${city}`}
                                    required invalid={Boolean(errors.city)} describedBy={desc("city", `${id}-place-hint`)} />
                                {err("city")}
                                <p className="cms-input__hint" id={`${id}-place-hint`}>Ölkə: Azərbaycan (sabit)</p>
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

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-media`}>
                        <h2 id={`${id}-media`}>Media</h2>
                        <p className="cms-panel__hint">Əsas foto, qalereya ({GALLERY_MAX}) və istəyə bağlı YouTube videoları. Alt mətn məcburidir.</p>
                        <MediaField
                            mainUrl={item?.sanatoriumCardImage ? SANATORIUM_CARD_IMAGES + item.sanatoriumCardImage : ""}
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
                        <div className="cms-input">
                            <label htmlFor={`${id}-video`}>Video · istəyə bağlı</label>
                            <div className="cms-inline-add">
                                <input id={`${id}-video`} type="url" inputMode="url" placeholder="https://youtu.be/…" value={videoUrl} maxLength={VIDEO_MAX}
                                    onChange={(e) => { setVideoUrl(e.target.value); setVideoError(""); }}
                                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addVideo(); } }}
                                    aria-invalid={videoError || errors.videos ? true : undefined}
                                    aria-describedby={videoError ? `${id}-video-err` : desc("videos")} />
                                <button type="button" className="cms-btn cms-btn--outline" onClick={addVideo}><PlusIcon size={20} />Əlavə et</button>
                            </div>
                            {videoError && <p className="cms-field-error" id={`${id}-video-err`}><AlertIcon size={16} />{videoError}</p>}
                            {!videoError && err("videos")}
                        </div>
                        {values.videos.length > 0 && (
                            <ul className="cms-videos">
                                {values.videos.map((url) => (
                                    <li key={url} className="cms-video">
                                        {youtubeId(url) && <img src={`https://i.ytimg.com/vi/${youtubeId(url)}/mqdefault.jpg`} alt="" width="96" height="54" loading="lazy" />}
                                        <a href={url} target="_blank" rel="noopener noreferrer">{url}</a>
                                        <button type="button" className="cms-icon-btn" onClick={() => set({ videos: values.videos.filter((v) => v !== url) })} aria-label="Videonu sil">
                                            <CloseIcon size={12} />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-rooms`}>
                        <div className="cms-panel__titles">
                            <h2 id={`${id}-rooms`}>Otaqlar</h2>
                            <p className="cms-panel__hint">Otaq tipləri · əlavə edin, redaktə edin və ya silin</p>
                        </div>
                        <RepeaterList
                            items={values.rooms.map((r, i) => ({
                                key: r.id ?? r.key ?? `room-${i}`,
                                title: `${r.names.az || "—"}${r.id ? "" : " · yeni"}`,
                                subtitle: r.id ? snippet(r.descriptions.az) : "Yadda saxlanmayıb",
                                isNew: !r.id,
                            }))}
                            onEdit={(i) => setDrawer({ kind: "room", index: i })}
                            onRemove={(i) => set({ rooms: values.rooms.filter((_, j) => j !== i) })}
                            onAdd={() => setDrawer({ kind: "room", index: null })}
                            addLabel="Otaq əlavə et"
                            emptyText="Hələ otaq əlavə olunmayıb."
                        />
                        {err("rooms")}
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-services`}>
                        <div className="cms-panel__titles">
                            <h2 id={`${id}-services`}>Müalicə xidmətləri</h2>
                            <p className="cms-panel__hint">Xidmətlər və paketlər · yalnız təsdiqlənmiş · {values.services.length} xidmət</p>
                        </div>
                        <RepeaterList
                            items={values.services.map((s, i) => ({
                                key: s.id ?? s.key ?? `svc-${i}`,
                                title: s.names.az || "—",
                                subtitle: s.id ? missingLocales(s.names) || "Bütün dillər doldurulub" : "Yadda saxlanmayıb",
                                isNew: !s.id,
                            }))}
                            onEdit={(i) => setDrawer({ kind: "service", index: i })}
                            onRemove={(i) => set({ services: values.services.filter((_, j) => j !== i) })}
                            onAdd={() => setDrawer({ kind: "service", index: null })}
                            addLabel="Xidmət əlavə et"
                            emptyText="Hələ xidmət əlavə olunmayıb."
                        />
                        {err("services")}
                    </section>
                </div>

                <aside className="cms-detail__side" aria-label="Dərc, səhifələr və tərcümələr">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-publish`}>
                        <h2 id={`${id}-publish`}>Dərc vəziyyəti</h2>
                        <PublishFields id={id} status={values.status} onStatus={(status) => set({ status })}
                            order={values.order} onOrder={(order) => set({ order })}
                            orderHint="Siyahıdakı mövqe" orderError={errors.sortOrder} />
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-pages`}>
                        <h2 id={`${id}-pages`}>Göstərildiyi səhifələr</h2>
                        <p className="cms-panel__hint">Bir məzmun qeydi bütün ictimai səhifələrdə istifadə olunur — dəyişiklik hər yerdə eyni anda görünür.</p>
                        <dl className="cms-pages-list">
                            <div><dt>Detal səhifəsi</dt><dd>{savedPath || slugPath}</dd></div>
                            <div><dt>Siyahı</dt><dd>/az/sanatoriums</dd></div>
                            <div><dt>İstiqamət</dt><dd>Azərbaycan → Bərpa və sağlamlıq → Sanatoriyalar</dd></div>
                            <div><dt>Sağlamlıq turizmi</dt><dd>/az/services/wellness → Sanatoriyalara səfər</dd></div>
                            <div><dt>Müraciət forması</dt><dd>Sanatoriya avtomatik seçilir</dd></div>
                        </dl>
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
                            <h2 id={`${id}-danger`}>Sanatoriyanı sil</h2>
                            <p className="cms-panel__hint">Sanatoriya saytdan və CMS-dən birdəfəlik silinir.</p>
                            <button type="button" className="cms-btn cms-btn--danger" onClick={() => setConfirmDelete(true)}>Sanatoriyanı sil</button>
                        </section>
                    )}
                </aside>
            </div>

            {dirty && (
                <UnsavedBar
                    message={changeSummary(values, item)}
                    onCancel={() => { setValues(start); setErrors({}); setSubmitted(null); setFailure(""); }}
                    onSave={() => submit()}
                    saving={saving}
                />
            )}

            {drawer && (
                <ItemDrawer
                    key={`${drawer.kind}-${drawer.index}`}
                    title={drawer.index === null ? (room ? "Otaq əlavə et" : "Xidmət əlavə et") : (room ? "Otağı redaktə et" : "Xidməti redaktə et")}
                    subtitle={`${name} · ${room ? "otaq" : "müalicə xidməti"}`}
                    nameLabel={room ? "Otaq adı" : "Xidmət adı"}
                    descriptionLabel={room ? "Otaq təsviri" : "Xidmət təsviri"}
                    initial={drawer.index === null ? { names: emptyTexts(), descriptions: emptyTexts() } : values[listOf(drawer.kind)][drawer.index]}
                    onSave={saveDrawer}
                    onClose={() => setDrawer(null)}
                />
            )}

            <ConfirmDialog
                open={confirmDelete}
                title="Sanatoriyanı silmək istəyirsiniz?"
                description={`${item?.name ?? ""}: bu əməliyyat geri qaytarılmır.`}
                cancelLabel="Ləğv et"
                confirmLabel="Sil"
                loadingLabel="Silinir…"
                loading={deleting}
                onCancel={() => setConfirmDelete(false)}
                onConfirm={async () => {
                    try {
                        await deleteSanatorium(item.id).unwrap();
                        setValues(start);
                        navigate("/admin/sanatoriums", { state: { flash: `${item.name} silindi.` } });
                    } catch {
                        setConfirmDelete(false);
                        setFailure("Sanatoriyanı silmək alınmadı. Yenidən cəhd edin.");
                    }
                }}
            />
        </form>
    );
}

export default SanatoriumFormPage;
