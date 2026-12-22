import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    useDeleteSanatoriumMutation, useGetSanatoriumByIdQuery, usePostSanatoriumMutation, usePutSanatoriumMutation,
} from "../../../api/userApi.js";
import i18n from "../../../i18n/index.js";
import { SANATORIUM_CARD_IMAGES, SANATORIUM_IMAGES } from "../../../config/mediaUrls.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import RepeaterList from "../../../components/admin/cms/RepeaterList.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { CMS_LOCALES, missingLocales } from "../../../components/admin/cms/locales.js";
import { youtubeId } from "../../../components/admin/cms/media.js";
import { AlertIcon, ArrowLeftIcon, ChevronDownIcon, CloseIcon, PlusIcon } from "../../../components/admin/CmsIcons.jsx";
import TextDrawer from "./TextDrawer.jsx";
import {
    ROOM_TYPES, activeRooms, changeSummary, createForm, emptyTexts, readRooms, readServices, texts, updateForm, validateSanatorium,
} from "./sanatoriumModel.js";
import "../clinics/clinics.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };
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
    names: item ? texts(item, "name") : emptyTexts(),
    descriptions: item ? texts(item, "description") : emptyTexts(),
    rooms: item ? readRooms(item) : Object.fromEntries(ROOM_TYPES.map((r) => [r.key, emptyTexts()])),
    services: item ? readServices(item) : [],
    videos: item?.videos ?? [],
    mainFile: null,
    newImages: [],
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
    const [submitted, setSubmitted] = useState(false);
    const [failure, setFailure] = useState("");
    const [drawer, setDrawer] = useState(null);
    const [videoUrl, setVideoUrl] = useState("");
    const [videoError, setVideoError] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const saving = creating || updating;
    const dirty = JSON.stringify(values) !== JSON.stringify(start) || values.mainFile !== null || values.newImages.length > 0;

    useEffect(() => { i18n.loadLanguages(CMS_LOCALES); }, []);
    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const set = (patch) => setValues((v) => {
        const next = { ...v, ...patch };
        if (submitted) setErrors(validateSanatorium(next, { isNew }));
        return next;
    });
    const setText = (field, value) => set({ [field]: { ...values[field], [lng]: value } });

    const name = values.names.az.trim() || item?.name || "Yeni sanatoriya";
    const gallery = (item?.images ?? []).filter((f) => !values.removedImages.includes(f)).map((f) => ({ file: f, url: SANATORIUM_IMAGES + f }));
    const roomKeys = activeRooms(values.rooms);
    const freeRooms = ROOM_TYPES.filter((r) => !roomKeys.includes(r.key));
    const beforeRooms = item ? activeRooms(readRooms(item)) : [];

    const submit = async (e) => {
        e?.preventDefault();
        if (saving) return;
        setSubmitted(true);
        setFailure("");
        const found = validateSanatorium(values, { isNew });
        setErrors(found);
        if (Object.keys(found).length) {
            if (found.name) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
            return;
        }
        try {
            await i18n.loadLanguages(CMS_LOCALES);
            if (isNew) await postSanatorium(createForm(values)).unwrap();
            else await putSanatorium(updateForm(values, item)).unwrap();
            setValues(start); // no unload prompt on the way out
            navigate("/admin/sanatoriums", { state: { flash: isNew ? `${name} əlavə edildi və saytda dərc olundu.` : `${name} yadda saxlanıldı.` } });
        } catch {
            setFailure("Server dəyişikliyi qəbul etmədi. Bir az sonra yenidən cəhd edin; daxil etdiyiniz məlumat silinməyib.");
            requestAnimationFrame(() => summaryRef.current?.focus());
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

    const saveDrawer = (text, type) => {
        if (drawer.kind === "room") {
            const rooms = { ...values.rooms };
            if (drawer.key && drawer.key !== type) rooms[drawer.key] = emptyTexts();
            rooms[type] = text;
            set({ rooms });
        } else if (drawer.index === null) {
            set({ services: [...values.services, { id: null, names: text, nameAlm: "", key: `new-${Date.now()}` }] });
        } else {
            set({ services: values.services.map((s, i) => (i === drawer.index ? { ...s, names: text } : s)) });
        }
        setDrawer(null);
    };

    const errorList = Object.values(errors);
    const roomType = (key) => ROOM_TYPES.find((r) => r.key === key);

    return (
        <form className="cms-page cms-clinic-form" onSubmit={submit} noValidate>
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
                        {!isNew && <span className="cms-publish">Dərc olunub</span>}
                    </div>
                    <p>{isNew ? "Yeni sanatoriya · məcburi sahələr * ilə işarələnib" : `Redaktə et · /az/sanatoriums/${item.id}`}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/sanatoriums" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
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
                                        <label htmlFor={`${id}-name-${lng}`}>Sanatoriya adı ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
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
                                        <p className="cms-input__hint" id={`${id}-desc-hint`}>Yalnız təsdiqlənmiş mətn; müalicə nəticəsi iddiası yazılmır</p>
                                    </div>
                                </div>
                            </LangTabs>
                            <div className="cms-input">
                                <label htmlFor={`${id}-place`}>Yer (ölkə · şəhər)</label>
                                <span className="cms-select">
                                    <select id={`${id}-place`} disabled aria-describedby={`${id}-place-hint`}>
                                        <option>Azərbaycan · Şəhər (təsdiq gözləyir)</option>
                                    </select>
                                    <ChevronDownIcon size={16} />
                                </span>
                                <p className="cms-input__hint" id={`${id}-place-hint`}>Ölkə: Azərbaycan (sabit). Şəhər backend-də sahə əlavə olunanda seçiləcək.</p>
                            </div>
                        </div>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-media`}>
                        <h2 id={`${id}-media`}>Media</h2>
                        <p className="cms-panel__hint">Əsas foto, qalereya və istəyə bağlı YouTube videoları.</p>
                        <MediaField
                            mainUrl={item?.sanatoriumCardImage ? SANATORIUM_CARD_IMAGES + item.sanatoriumCardImage : ""}
                            mainFile={values.mainFile}
                            onMain={(file) => set({ mainFile: file })}
                            gallery={gallery}
                            newImages={values.newImages}
                            onAdd={(files) => set({ newImages: [...values.newImages, ...files] })}
                            onRemoveExisting={(file) => set({ removedImages: [...values.removedImages, file] })}
                            onRemoveNew={(i) => set({ newImages: values.newImages.filter((_, j) => j !== i) })}
                            error={errors.image}
                        />
                        <div className="cms-input">
                            <label htmlFor={`${id}-video`}>Video · istəyə bağlı</label>
                            <div className="cms-inline-add">
                                <input id={`${id}-video`} type="url" inputMode="url" placeholder="https://youtu.be/…" value={videoUrl}
                                    onChange={(e) => { setVideoUrl(e.target.value); setVideoError(""); }}
                                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addVideo(); } }}
                                    aria-invalid={videoError ? true : undefined} aria-describedby={videoError ? `${id}-video-err` : undefined} />
                                <button type="button" className="cms-btn cms-btn--outline" onClick={addVideo}><PlusIcon size={20} />Əlavə et</button>
                            </div>
                            {videoError && <p className="cms-field-error" id={`${id}-video-err`}><AlertIcon size={16} />{videoError}</p>}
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
                            items={roomKeys.map((key) => ({
                                key,
                                title: `${roomType(key).label}${beforeRooms.includes(key) ? "" : " · yeni"}`,
                                subtitle: beforeRooms.includes(key) ? snippet(values.rooms[key].az) : "Yadda saxlanmayıb",
                                isNew: !beforeRooms.includes(key),
                            }))}
                            onEdit={(i) => setDrawer({ kind: "room", key: roomKeys[i] })}
                            onRemove={(i) => set({ rooms: { ...values.rooms, [roomKeys[i]]: emptyTexts() } })}
                            onAdd={() => setDrawer({ kind: "room", key: null })}
                            addLabel="Otaq əlavə et"
                            addDisabled={!freeRooms.length}
                            addHint="Üç otaq tipinin hamısı əlavə olunub."
                            emptyText="Hələ otaq əlavə olunmayıb."
                        />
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
                    </section>
                </div>

                <aside className="cms-detail__side" aria-label="Dərc, səhifələr və tərcümələr">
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
                        <p className="cms-panel__hint" id={`${id}-publish-hint`}>Saxlanan sanatoriya saytda dərhal görünür. Qaralama və sıra backend-də bu sahələr əlavə olunanda aktiv olacaq.</p>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-pages`}>
                        <h2 id={`${id}-pages`}>Göstərildiyi səhifələr</h2>
                        <p className="cms-panel__hint">Bir məzmun qeydi bütün ictimai səhifələrdə istifadə olunur — dəyişiklik hər yerdə eyni anda görünür.</p>
                        <dl className="cms-pages-list">
                            <div><dt>Detal səhifəsi</dt><dd>/az/sanatoriums/{item?.id ?? "{id}"}</dd></div>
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
                    onCancel={() => { setValues(start); setErrors({}); setSubmitted(false); }}
                    onSave={() => submit()}
                    saving={saving}
                />
            )}

            {drawer?.kind === "room" && (
                <TextDrawer
                    title={drawer.key ? "Otağı redaktə et" : "Otaq əlavə et"}
                    subtitle={`${name} · otaq təsviri`}
                    fieldLabel="Otaq təsviri"
                    multiline
                    initial={drawer.key ? values.rooms[drawer.key] : emptyTexts()}
                    types={(drawer.key ? [roomType(drawer.key), ...freeRooms] : freeRooms).map((r) => ({ value: r.key, label: r.label }))}
                    initialType={drawer.key ?? freeRooms[0]?.key}
                    onSave={saveDrawer}
                    onClose={() => setDrawer(null)}
                />
            )}
            {drawer?.kind === "service" && (
                <TextDrawer
                    title={drawer.index === null ? "Xidmət əlavə et" : "Xidməti redaktə et"}
                    subtitle={`${name} · müalicə xidməti`}
                    fieldLabel="Xidmət adı"
                    initial={drawer.index === null ? emptyTexts() : values.services[drawer.index].names}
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
