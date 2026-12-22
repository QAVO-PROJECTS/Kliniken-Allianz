import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    useDeleteNewspaperMutation, useGetNewspaperByIdQuery, usePostNewspaperMutation, usePutNewspaperMutation,
} from "../../../api/userApi.js";
import { NEWSPAPER_IMAGES } from "../../../config/mediaUrls.js";
import { blogImages, formatBlogDate } from "../../public/Blogs/blogUtils.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import CmsDrawer from "../../../components/admin/cms/CmsDrawer.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { youtubeId } from "../../../components/admin/cms/media.js";
import { AlertIcon, ArrowLeftIcon, ChevronDownIcon, CloseIcon, EyeIcon, PlusIcon } from "../../../components/admin/CmsIcons.jsx";
import { emptyTexts, excerpt, postForm, readVideos, texts, validatePost } from "./blogModel.js";
import "../clinics/clinics.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

function BlogFormPage() {
    const { id } = useParams();
    const isNew = !id;
    const { data, isLoading, isError } = useGetNewspaperByIdQuery(id, { skip: isNew, refetchOnMountOrArgChange: true });
    const post = data?.data;
    if (!isNew && isLoading) return <div className="cms-page"><div className="cms-card cms-sort-skeleton" aria-busy="true" /></div>;
    if (!isNew && (isError || !post)) {
        return (
            <div className="cms-page">
                <div className="cms-card cms-empty">
                    <h1>Məqalə tapılmadı</h1>
                    <p>Bu məqalə silinib və ya ünvan səhvdir.</p>
                    <Link to="/admin/blog" className="cms-btn cms-btn--outline">Siyahıya qayıt</Link>
                </div>
            </div>
        );
    }
    return <BlogForm key={post?.id ?? "new"} post={post} />;
}

/** Figma "CMS — Bloq · Yeni / Redaktə et" (238:46914 · validation 238:47205 · edit 238:47512 · preview 238:47799 · tablet 238:48115 · mobile 238:48543). */
function BlogForm({ post }) {
    const isNew = !post;
    const navigate = useNavigate();
    const id = useId();
    const summaryRef = useRef(null);
    const [createPost, { isLoading: creating }] = usePostNewspaperMutation();
    const [updatePost, { isLoading: updating }] = usePutNewspaperMutation();
    const [deletePost, { isLoading: deleting }] = useDeleteNewspaperMutation();
    const start = useMemo(() => ({
        titles: post ? texts(post, "title") : emptyTexts(),
        bodies: post ? texts(post, "subtitle") : emptyTexts(),
        existingImages: blogImages(post),
        removedImages: [],
        newImages: [],
        videos: readVideos(post),
    }), [post]);
    const [values, setValues] = useState(start);
    const [lng, setLng] = useState("az");
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [failure, setFailure] = useState("");
    const [preview, setPreview] = useState(false);
    const [videoUrl, setVideoUrl] = useState("");
    const [videoError, setVideoError] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const saving = creating || updating;
    const dirty = JSON.stringify({ ...values, newImages: values.newImages.length }) !== JSON.stringify({ ...start, newImages: 0 });

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const set = (patch) => setValues((v) => {
        const next = { ...v, ...patch };
        if (submitted) setErrors(validatePost(next));
        return next;
    });
    const setText = (field, value) => set({ [field]: { ...values[field], [lng]: value } });
    const title = values.titles.az.trim() || post?.title || "Yeni məqalə";
    const gallery = values.existingImages.map((f) => ({ file: f, url: NEWSPAPER_IMAGES + f }));
    const date = formatBlogDate(post?.createDate, "az");
    const err = (k) => errors[k] && <p className="cms-field-error" id={`${id}-${k}-err`}><AlertIcon size={16} />{errors[k]}</p>;

    const submit = async (e) => {
        e?.preventDefault();
        if (saving) return;
        setSubmitted(true);
        setFailure("");
        const found = validatePost(values);
        setErrors(found);
        if (Object.keys(found).length) { setLng("az"); requestAnimationFrame(() => summaryRef.current?.focus()); return; }
        try {
            if (isNew) await createPost(postForm(values, null)).unwrap();
            else await updatePost(postForm(values, post)).unwrap();
            setValues(start);
            navigate("/admin/blog", { state: { flash: isNew ? `«${title}» dərc olundu.` : `«${title}» yadda saxlanıldı.` } });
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
    const errorList = Object.values(errors);
    const cover = values.existingImages[0] ? NEWSPAPER_IMAGES + values.existingImages[0] : "";

    return (
        <form className="cms-page cms-clinic-form" onSubmit={submit} noValidate>
            <title>{`${isNew ? "Yeni məqalə" : title} | Bloq | Kliniken Allianz CMS`}</title>
            <nav className="cms-crumbs" aria-label="Breadcrumb">
                <ol>
                    <li><Link to="/admin/blog">Bloq</Link></li>
                    <li aria-current="page">{isNew ? "Yeni məqalə" : "Redaktə et"}</li>
                </ol>
            </nav>
            <div className="cms-head cms-head--top">
                <div className="cms-head__text">
                    <div className="cms-head__title">
                        <h1>{isNew ? "Yeni məqalə" : title}</h1>
                        {!isNew && <span className="cms-publish">Dərc olunub</span>}
                    </div>
                    <p>{isNew ? "Yeni məqalə · məcburi sahələr * ilə işarələnib" : `Redaktə et · /az/blog/news/${post.id}`}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/blog" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
                    <button type="button" className="cms-btn cms-btn--outline cms-btn--md" onClick={() => setPreview(true)}><EyeIcon size={16} />Önizlə</button>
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
                        <strong>{failure ? "Yadda saxlamaq alınmadı" : `${isNew ? "Dərc etmək" : "Yadda saxlamaq"} mümkün olmadı — ${errorList.length} xəta`}</strong>
                        <p>{failure || `${errorList.join(", ")}. Daxil etdiyiniz məlumat silinməyib.`}</p>
                    </div>
                </div>
            )}

            <div className="cms-detail">
                <div className="cms-detail__main">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-content`}>
                        <h2 id={`${id}-content`}>Məzmun</h2>
                        <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(values.titles[l].trim() && values.bodies[l].trim())}>
                            <div className="cms-form">
                                <div className="cms-input">
                                    <label htmlFor={`${id}-t-${lng}`}>Başlıq ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                    <input id={`${id}-t-${lng}`} value={values.titles[lng]} onChange={(e) => setText("titles", e.target.value)} dir={lng === "ar" ? "rtl" : undefined}
                                        aria-required={lng === "az" || undefined} aria-invalid={lng === "az" && errors.title ? true : undefined}
                                        aria-describedby={lng === "az" && errors.title ? `${id}-title-err` : `${id}-url`} />
                                    {lng === "az" && err("title")}
                                    <p className="cms-input__hint" id={`${id}-url`}>URL: /az/blog/news/{post?.id ?? "{id}"} · slug sahəsi backend-də əlavə olunanda başlıqdan qurulacaq</p>
                                </div>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-ex-${lng}`}>Qısa xülasə ({LABEL[lng]})</label>
                                    <textarea id={`${id}-ex-${lng}`} rows={2} readOnly value={excerpt(values.bodies[lng])} dir={lng === "ar" ? "rtl" : undefined} aria-describedby={`${id}-ex-hint`} />
                                    <p className="cms-input__hint" id={`${id}-ex-hint`}>Kartda mətnin ilk abzası göstərilir; ayrıca xülasə sahəsi backend-də əlavə olunanda redaktə ediləcək.</p>
                                </div>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-b-${lng}`}>Mətn ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                    <textarea id={`${id}-b-${lng}`} rows={10} value={values.bodies[lng]} onChange={(e) => setText("bodies", e.target.value)} dir={lng === "ar" ? "rtl" : undefined}
                                        aria-required={lng === "az" || undefined} aria-invalid={lng === "az" && errors.body ? true : undefined}
                                        aria-describedby={lng === "az" && errors.body ? `${id}-body-err` : `${id}-b-hint`} />
                                    {lng === "az" && err("body")}
                                    <p className="cms-input__hint" id={`${id}-b-hint`}>Abzasları boş sətirlə ayırın. Tibbi iddia və nəticə vədi yazılmır.</p>
                                </div>
                            </div>
                        </LangTabs>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-media`}>
                        <h2 id={`${id}-media`}>Media</h2>
                        <p className="cms-panel__hint">Birinci şəkil örtükdür (kartda və məqalənin başında). Ən azı bir şəkil məcburidir; video istəyə bağlıdır.</p>
                        <MediaField
                            galleryOnly
                            gallery={gallery}
                            newImages={values.newImages}
                            onAdd={(files) => set({ newImages: [...values.newImages, ...files] })}
                            onRemoveExisting={(f) => set({ existingImages: values.existingImages.filter((x) => x !== f), removedImages: [...values.removedImages, f] })}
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
                                        <button type="button" className="cms-icon-btn" onClick={() => set({ videos: values.videos.filter((v) => v !== url) })} aria-label="Videonu sil"><CloseIcon size={12} /></button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-related`}>
                        <h2 id={`${id}-related`}>Əlaqəli məqalələr</h2>
                        <p className="cms-panel__hint">Saytda avtomatik seçilir: eyni kateqoriyadan ən yeni digər məqalələr. Əl ilə seçim backend-də əlaqə sahəsi əlavə olunanda mümkün olacaq.</p>
                    </section>
                </div>

                <aside className="cms-detail__side" aria-label="Status və tərcümələr">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-status`}>
                        <h2 id={`${id}-status`}>Status</h2>
                        <fieldset disabled aria-describedby={`${id}-status-hint`}>
                            <legend className="visually-hidden">Status</legend>
                            <div className="cms-radios">
                                <label className="cms-radio"><input type="radio" name={`${id}-pub`} readOnly /><span className="cms-radio__dot" aria-hidden="true" />Qaralama</label>
                                <label className="cms-radio is-checked"><input type="radio" name={`${id}-pub`} checked readOnly /><span className="cms-radio__dot" aria-hidden="true" />Dərc olunub</label>
                            </div>
                            <div className="cms-input">
                                <label htmlFor={`${id}-cat`}>Kateqoriya</label>
                                <span className="cms-select"><select id={`${id}-cat`}><option>Xəbərlər</option></select><ChevronDownIcon size={16} /></span>
                            </div>
                            <div className="cms-input">
                                <label htmlFor={`${id}-date`}>Dərc tarixi</label>
                                <input id={`${id}-date`} value={date || "Saxlananda server qoyur"} readOnly />
                            </div>
                        </fieldset>
                        <p className="cms-panel__hint" id={`${id}-status-hint`}>Saxlanan məqalə dərhal «Xəbərlər»də görünür. Qaralama və kateqoriya backend-də bu sahələr əlavə olunanda aktiv olacaq.</p>
                    </section>
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-tr`}>
                        <h2 id={`${id}-tr`}>Tərcümələr</h2>
                        <LocaleBadges values={Object.fromEntries(Object.keys(values.titles).map((l) => [l, values.titles[l] && values.bodies[l] ? "1" : ""]))} />
                        <p className="cms-panel__hint">{missingLocales(values.titles) ? `${missingLocales(values.titles)}: boş dildə saytda ingiliscə (o da yoxdursa AZ) mətn göstərilir.` : "Hər dil üçün başlıq və mətn ayrıca yazılır."}</p>
                    </section>
                    {!isNew && (
                        <section className="cms-card cms-panel cms-danger-zone" aria-labelledby={`${id}-danger`}>
                            <h2 id={`${id}-danger`}>Məqaləni sil</h2>
                            <p className="cms-panel__hint">Məqalə saytdan və CMS-dən birdəfəlik silinir.</p>
                            <button type="button" className="cms-btn cms-btn--danger" onClick={() => setConfirmDelete(true)}>Məqaləni sil</button>
                        </section>
                    )}
                </aside>
            </div>

            {dirty && <UnsavedBar message="Yadda saxlanmamış dəyişikliklər var." onCancel={() => { setValues(start); setErrors({}); setSubmitted(false); }} onSave={() => submit()} saving={saving} />}

            {preview && (
                <CmsDrawer title="Məqalə önizləməsi" subtitle={`Siyahı kartı · /az/blog/news/${post?.id ?? "{id}"}`} onClose={() => setPreview(false)}
                    footer={<button type="button" className="cms-btn cms-btn--outline cms-btn--lg" onClick={() => setPreview(false)}>Bağla</button>}>
                    <article className="cms-post-card">
                        <div className="cms-post-card__media">{cover ? <img src={cover} alt="" /> : <span className="cms-media__label">Örtük · 3:2</span>}</div>
                        <p className="cms-post-card__eyebrow">Xəbərlər{date ? ` · ${date}` : ""}</p>
                        <h3>{values.titles.az || "Başlıq"}</h3>
                        <p>{excerpt(values.bodies.az) || "Mətnin ilk abzası burada görünəcək."}</p>
                    </article>
                    <p className="cms-panel__hint">Tam məqalə səhifəsi ictimai «Bloq — məqalə» şablonundan istifadə edir.</p>
                </CmsDrawer>
            )}

            <ConfirmDialog
                open={confirmDelete}
                title="Məqaləni silmək istəyirsiniz?"
                description={`${post?.title ?? ""}: bu əməliyyat geri qaytarılmır.`}
                cancelLabel="Ləğv et" confirmLabel="Sil" loadingLabel="Silinir…" loading={deleting}
                onCancel={() => setConfirmDelete(false)}
                onConfirm={async () => {
                    try {
                        await deletePost(post.id).unwrap();
                        setValues(start);
                        navigate("/admin/blog", { state: { flash: `«${post.title}» silindi.` } });
                    } catch {
                        setConfirmDelete(false);
                        setFailure("Məqaləni silmək alınmadı. Yenidən cəhd edin.");
                    }
                }}
            />
        </form>
    );
}

export default BlogFormPage;
