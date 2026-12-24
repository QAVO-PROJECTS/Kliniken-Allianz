import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    useDeleteNewspaperMutation, useGetAllNewspaperCategoriesQuery, useGetAllNewspaperQuery, useGetNewspaperByIdQuery,
    usePostNewspaperMutation, usePutNewspaperMutation,
} from "../../../api/userApi.js";
import { articlePath } from "../../../config/blog.js";
import { NEWSPAPER_IMAGES } from "../../../config/mediaUrls.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import BodyEditor from "../../../components/admin/cms/BodyEditor.jsx";
import CmsDrawer from "../../../components/admin/cms/CmsDrawer.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import { PublishBadge, PublishFields, STATUS } from "../../../components/admin/cms/Publish.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { altFieldErrors, altPatch } from "../../../components/admin/cms/apiForm.js";
import { CMS_LOCALES, missingLocales } from "../../../components/admin/cms/locales.js";
import { youtubeId } from "../../../components/admin/cms/media.js";
import { serverErrors } from "../../../components/admin/cms/serverErrors.js";
import { moveItem } from "../../../components/admin/cms/useSortable.js";
import { AlertIcon, ArrowLeftIcon, ChevronDownIcon, CloseIcon, EyeIcon, PlusIcon } from "../../../components/admin/CmsIcons.jsx";
import {
    GALLERY_MAX, RELATED_MAX, SERVER_FIELDS, createForm, emptyTexts, hasBody, initialValues, isLegacy, ownCover, todayText, updateForm, validatePost,
} from "./blogModel.js";
import "../clinics/clinics.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };
/** API: a video link is at most 300 characters. */
const VIDEO_MAX = 300;
const bySortOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
const categoryName = (c) => c?.name || c?.nameEng || c?.slug || "";
const postTitle = (p) => p?.title || p?.titleEng || "—";

/** Digits typed or pasted → "GG.AA.İİİİ" ("16122026" → "16.12.2026"). */
const dateMask = (text) => {
    const d = text.replace(/\D/g, "").slice(0, 8);
    return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join(".");
};

/** An object URL for a picked file (the preview's cover), revoked when it changes. */
function useObjectUrl(file) {
    const url = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
    useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
    return url;
}

function BlogFormPage() {
    const { id } = useParams();
    const isNew = !id;
    // The admin's request carries the token: it opens drafts too and does not count a view.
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
    const { data: categoryData, isLoading: categoriesLoading, isError: categoriesFailed } = useGetAllNewspaperCategoriesQuery();

    const start = useMemo(() => initialValues(post), [post]);
    const [values, setValues] = useState(start);
    const [lng, setLng] = useState("az");
    const [errors, setErrors] = useState({});
    // The rules of the last save attempt ("draft" | "publish"); fields re-check with them.
    const [submitted, setSubmitted] = useState(null);
    const [failure, setFailure] = useState("");
    // Which header button saves: "draft" (Qaralama kimi saxla / Qaralamaya keçir) or "primary".
    const [busyButton, setBusyButton] = useState(null);
    const [preview, setPreview] = useState(false);
    const [videoUrl, setVideoUrl] = useState("");
    const [videoError, setVideoError] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);
    // The body editor reads its text when it mounts: "Ləğv et" gives it a new key.
    const [reloads, setReloads] = useState(0);
    const saving = creating || updating;
    const dirty = JSON.stringify(values) !== JSON.stringify(start) || values.mainFile !== null || values.newImages.length > 0;

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const legacy = isLegacy(post);
    const hadCover = ownCover(post);
    const hasMainOf = (v) => Boolean(v.mainFile || hadCover);
    /** `patch`: the changed values, or a function of the current ones. */
    const set = (patch) => setValues((v) => {
        const next = { ...v, ...(typeof patch === "function" ? patch(v) : patch) };
        if (submitted) setErrors(validatePost(next, { isNew, mode: submitted, hasMain: hasMainOf(next) }));
        return next;
    });
    const setText = (field, value) => set((v) => ({ [field]: { ...v[field], [lng]: value } }));

    // Kateqoriya: the API's list in its order (admin: inactive ones too).
    const categories = useMemo(() => (Array.isArray(categoryData?.data) ? [...categoryData.data].sort(bySortOrder) : []), [categoryData]);
    const category = categories.find((c) => c.id === values.category);
    const categoryListed = !values.category || Boolean(category);
    // Back to the saved category brings its saved choice back; another one starts empty
    // (the API keeps related posts in one category).
    const pickCategory = (value) => set({ category: value, related: value === start.category ? start.related : [] });

    // Əlaqəli məqalələr: the published posts of the chosen category, without this one.
    const { currentData: relatedData, isFetching: relatedLoading, isError: relatedFailed } = useGetAllNewspaperQuery(
        { categoryId: values.category, status: STATUS.PUBLISHED },
        { skip: !values.category },
    );
    const candidates = useMemo(() => {
        const list = Array.isArray(relatedData?.data) ? relatedData.data.filter((p) => p.id !== post?.id) : [];
        // A chosen post missing from the list (a draft now) stays, so it can be unticked.
        const missing = values.related
            .filter((rid) => !list.some((p) => p.id === rid))
            .map((rid) => post?.related?.find((r) => r.id === rid) ?? { id: rid, title: "Seçilmiş məqalə" });
        return [...missing, ...list];
    }, [relatedData, values.related, post]);
    const toggleRelated = (rid, on) => set((v) => ({ related: on ? [...v.related, rid] : v.related.filter((x) => x !== rid) }));

    const title = values.titles.az.trim() || post?.title || "Yeni məqalə";
    const coverUrl = hadCover ? NEWSPAPER_IMAGES + post.coverImage : "";
    const gallery = values.gallery.map((g) => ({ file: g.name, url: NEWSPAPER_IMAGES + g.name, alt: g.alt }));
    const savedPath = post ? `/az${articlePath(post)}` : "";
    const slugPath = `/az/blog/${category?.slug || "{kateqoriya}"}/${values.slug.trim() || "{slug}"}`;

    /**
     * `as`: the status of the button pressed (new post, or "Qaralamaya keçir"), else the
     * radio's. The status goes with every save: without it the API does not check the
     * publish rules (doc: update-newspaper). `button` says which button shows "busy".
     */
    const submit = async (e, as, button = "primary") => {
        e?.preventDefault?.();
        if (saving) return;
        const status = as ?? values.status;
        const mode = status === STATUS.DRAFT ? "draft" : "publish";
        setSubmitted(mode);
        setFailure("");
        const found = validatePost(values, { isNew, mode, hasMain: hasMainOf(values) });
        setErrors(found);
        if (Object.keys(found).length) {
            if (found.title || found.body) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
            return;
        }
        setBusyButton(button);
        try {
            if (isNew) await createPost(createForm(values, status)).unwrap();
            else await updatePost(updateForm(values, post, status)).unwrap();
            setValues(start); // no unload prompt on the way out
            const flash = isNew
                ? status === STATUS.PUBLISHED ? `${title} əlavə edildi və saytda dərc olundu.` : `${title} qaralama kimi saxlanıldı.`
                : status !== start.status
                    ? status === STATUS.DRAFT ? `${title} qaralamaya keçirildi: saytda görünmür.` : `${title} saytda dərc olundu.`
                    : `${title} yadda saxlanıldı.`;
            navigate("/admin/blog", { state: { flash } });
        } catch (error) {
            const { fields, failure: text } = serverErrors(error, SERVER_FIELDS);
            setErrors(fields);
            setFailure(text);
            if (fields.title || fields.summary || fields.body) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
        } finally {
            setBusyButton(null);
        }
    };

    const addVideo = () => {
        const url = videoUrl.trim();
        if (!url) return;
        const vid = youtubeId(url);
        if (!vid) { setVideoError("YouTube linki daxil edin (youtube.com və ya youtu.be)"); return; }
        if (values.videos.some((v) => youtubeId(v.url) === vid)) { setVideoError("Bu video artıq əlavə olunub"); return; }
        set((v) => ({ videos: [...v.videos, { id: null, url }] }));
        setVideoUrl("");
        setVideoError("");
    };

    // Preview card: the cover, else the first photo (the API's rule), saved or new.
    const previewFile = values.mainFile || (!hadCover && !values.gallery.length ? values.newImages[0] ?? null : null);
    const previewFileUrl = useObjectUrl(preview ? previewFile : null);
    const previewCover = previewFileUrl || coverUrl || (values.gallery[0] ? NEWSPAPER_IMAGES + values.gallery[0].name : "");

    const filled = (l) => Boolean(values.titles[l].trim() && hasBody(values.bodies[l]));
    const errorList = Object.values(errors);
    const err = (key) => errors[key] && <p className="cms-field-error" id={`${id}-${key}-err`}><AlertIcon size={16} />{errors[key]}</p>;
    const desc = (key, hint) => (errors[key] ? `${id}-${key}-err` : hint);
    const publishing = submitted === "publish";
    const draftButton = isNew ? "Qaralama kimi saxla" : start.status === STATUS.PUBLISHED ? "Qaralamaya keçir" : "";
    const draftBusy = saving && busyButton === "draft";
    const primaryBusy = saving && !draftBusy;
    const primaryLabel = isNew ? "Dərc et" : "Yadda saxla";
    const dir = lng === "ar" ? "rtl" : undefined;

    return (
        <form className="cms-page cms-clinic-form" onSubmit={(e) => submit(e, isNew ? STATUS.PUBLISHED : undefined)} noValidate>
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
                        <PublishBadge status={start.status} />
                    </div>
                    <p>{isNew ? "Qaralama · məcburi sahələr * ilə işarələnib" : `Redaktə et · ${savedPath}`}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/blog" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
                    <button type="button" className="cms-btn cms-btn--outline cms-btn--md" onClick={() => setPreview(true)}><EyeIcon size={16} />Önizlə</button>
                    {draftButton && (
                        <button type="button" className="cms-btn cms-btn--outline cms-btn--md" onClick={() => submit(null, STATUS.DRAFT, "draft")}
                            aria-busy={draftBusy || undefined}>
                            {draftBusy ? "Yadda saxlanılır…" : draftButton}
                        </button>
                    )}
                    <button type="submit" className="cms-btn cms-btn--primary cms-btn--md" aria-busy={primaryBusy || undefined}>
                        {primaryBusy ? "Yadda saxlanılır…" : primaryLabel}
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
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-content`}>
                        <h2 id={`${id}-content`}>Məzmun</h2>
                        <LangTabs value={lng} onChange={setLng} filled={filled}>
                            <div className="cms-form">
                                <div className="cms-input">
                                    <label htmlFor={`${id}-t-${lng}`}>Başlıq ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                    <input id={`${id}-t-${lng}`} value={values.titles[lng]} onChange={(e) => setText("titles", e.target.value)}
                                        placeholder={lng === "az" ? "Məqalə başlığını daxil edin" : undefined} dir={dir}
                                        aria-required={lng === "az" || undefined} aria-invalid={lng === "az" && errors.title ? true : undefined}
                                        aria-describedby={lng === "az" ? desc("title") : undefined} />
                                    {lng === "az" && err("title")}
                                </div>
                                {/* One slug for every language: the site's URLs use it under each /az|ru|en|ar/ prefix. */}
                                <div className="cms-input">
                                    <label htmlFor={`${id}-slug`}>Slug <span className="cms-req" aria-hidden="true">*</span></label>
                                    <input id={`${id}-slug`} value={values.slug} onChange={(e) => set({ slug: e.target.value })}
                                        placeholder="avtomatik yaradılır" dir="ltr" maxLength={200} spellCheck={false} autoCapitalize="off" autoComplete="off"
                                        aria-invalid={errors.slug ? true : undefined} aria-describedby={desc("slug", `${id}-url`)} />
                                    {err("slug")}
                                    <p className="cms-input__hint" id={`${id}-url`}>URL: {slugPath}</p>
                                </div>
                                {/* Optional, as in Figma 238:47512 / 238:47205 and the API (only the new-post frame 238:46914 shows a *). */}
                                <div className="cms-input">
                                    <label htmlFor={`${id}-sum-${lng}`}>Qısa xülasə ({LABEL[lng]})</label>
                                    <textarea id={`${id}-sum-${lng}`} rows={4} value={values.summaries[lng]} onChange={(e) => setText("summaries", e.target.value)}
                                        placeholder="Siyahı kartında göstərilir" dir={dir}
                                        aria-invalid={errors.summary ? true : undefined} aria-describedby={desc("summary", `${id}-sum-hint`)} />
                                    {err("summary")}
                                    <p className="cms-input__hint" id={`${id}-sum-hint`}>
                                        {legacy && !values.summaries[lng].trim()
                                            ? "Köhnə məqalə: bütün mətn «Mətn» sahəsinə köçürülüb. Kartda və məqalənin başında görünəcək qısa xülasəni yazın."
                                            : "Yalnız təsdiqlənmiş mətn"}
                                    </p>
                                </div>
                                <div className="cms-input">
                                    <label id={`${id}-b-label`}>Mətn ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                    <BodyEditor
                                        key={`${lng}-${reloads}`}
                                        value={values.bodies[lng]}
                                        onChange={(html) => setText("bodies", html)}
                                        placeholder="Paraqraf, alt başlıq, siyahı…"
                                        dir={dir}
                                        labelledBy={`${id}-b-label`}
                                        describedBy={lng === "az" ? desc("body", `${id}-b-hint`) : `${id}-b-hint`}
                                        invalid={lng === "az" && Boolean(errors.body)}
                                        required={lng === "az"}
                                    />
                                    {lng === "az" && err("body")}
                                    <p className="cms-input__hint" id={`${id}-b-hint`}>Tibbi iddia və ya nəticə vədi yazılmır</p>
                                </div>
                            </div>
                        </LangTabs>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-media`}>
                        <h2 id={`${id}-media`}>Media (istəyə bağlı)</h2>
                        <p className="cms-panel__hint">
                            Örtük 16:9 siyahı kartında və məqalənin başında göstərilir; yoxdursa birinci şəkil örtük olur. Məqalə daxili şəkillər 3:2 ({GALLERY_MAX}) və video. Alt mətn məcburidir.
                        </p>
                        {/* No "remove cover" (deleteCoverImage): not in the CMS design; a new file replaces it. */}
                        <MediaField
                            mainLabel="Örtük"
                            mainRatio="16 / 9"
                            mainUrl={coverUrl}
                            mainFile={values.mainFile}
                            onMain={(file) => set({ mainFile: file })}
                            gallery={gallery}
                            newImages={values.newImages}
                            onAdd={(files) => set((v) => ({ newImages: [...v.newImages, ...files], newAlts: [...v.newAlts, ...files.map(() => emptyTexts())] }))}
                            onRemoveExisting={(file) => set((v) => ({
                                gallery: v.gallery.filter((g) => g.name !== file),
                                removedImages: [...v.removedImages, file],
                            }))}
                            onRemoveNew={(i) => set((v) => ({
                                newImages: v.newImages.filter((_, j) => j !== i),
                                newAlts: v.newAlts.filter((_, j) => j !== i),
                            }))}
                            error={errors.image}
                            max={GALLERY_MAX}
                            onMove={(from, to) => set((v) => ({ gallery: moveItem(v.gallery, from, to) }))}
                            alts={{
                                main: values.mainAlt, fresh: values.newAlts, required: true,
                                onChange: (key, altLng, value) => set((v) => altPatch(v, key, altLng, value)),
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
                                    aria-invalid={videoError || errors.video ? true : undefined}
                                    aria-describedby={videoError ? `${id}-video-input-err` : errors.video ? `${id}-video-err` : undefined} />
                                <button type="button" className="cms-btn cms-btn--outline" onClick={addVideo}><PlusIcon size={20} />Əlavə et</button>
                            </div>
                            {videoError && <p className="cms-field-error" id={`${id}-video-input-err`}><AlertIcon size={16} />{videoError}</p>}
                            {err("video")}
                        </div>
                        {values.videos.length > 0 && (
                            <ul className="cms-videos">
                                {values.videos.map((v) => {
                                    const vid = youtubeId(v.url);
                                    return (
                                        <li key={v.url} className="cms-video">
                                            {vid && <img src={`https://i.ytimg.com/vi/${vid}/mqdefault.jpg`} alt="" width="96" height="54" loading="lazy" />}
                                            <a href={v.url} target="_blank" rel="noopener noreferrer">{v.url}</a>
                                            <button type="button" className="cms-icon-btn" onClick={() => set((x) => ({ videos: x.videos.filter((y) => y.url !== v.url) }))}
                                                aria-label="Videonu sil"><CloseIcon size={12} /></button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-related`}>
                        <h2 id={`${id}-related`}>Əlaqəli məqalələr</h2>
                        <p className="cms-panel__hint" id={`${id}-related-hint`}>Eyni kateqoriyadan təsdiqlənmiş məqalələr (maks. {RELATED_MAX}).</p>
                        {!values.category
                            ? <p className="cms-panel__hint">Əvvəlcə «Status» kartında kateqoriya seçin.</p>
                            : (
                                <fieldset className="cms-checks" aria-describedby={desc("related", `${id}-related-hint`)} aria-busy={relatedLoading || undefined}>
                                    <legend className="visually-hidden">Əlaqəli məqalələr</legend>
                                    {relatedLoading && !candidates.length && <p className="cms-panel__hint">Yüklənir…</p>}
                                    {relatedFailed && <p className="cms-panel__hint">Məqalələr yüklənmədi. Səhifəni yeniləyin.</p>}
                                    {!relatedLoading && !relatedFailed && !candidates.length && <p className="cms-panel__hint">Bu kateqoriyada başqa dərc olunmuş məqalə yoxdur.</p>}
                                    {candidates.map((p) => {
                                        const checked = values.related.includes(p.id);
                                        const disabled = !checked && values.related.length >= RELATED_MAX;
                                        return (
                                            <label key={p.id} className={`cms-check${disabled ? " is-disabled" : ""}${errors.related ? " is-invalid" : ""}`}>
                                                <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => toggleRelated(p.id, e.target.checked)} />
                                                <span className="cms-check__box" aria-hidden="true" />
                                                <span className="cms-check__text">{postTitle(p)}</span>
                                            </label>
                                        );
                                    })}
                                </fieldset>
                            )}
                        {err("related")}
                    </section>
                </div>

                <aside className="cms-detail__side" aria-label="Status və tərcümələr">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-status`}>
                        <h2 id={`${id}-status`}>Status</h2>
                        {/* No "Sıra" (sortOrder, pinning): not in the blog CMS design; the API keeps the saved one. */}
                        <PublishFields id={id} status={values.status} onStatus={(status) => set({ status })}>
                            <div className="cms-input">
                                <label htmlFor={`${id}-cat`}>Kateqoriya <span className="cms-req" aria-hidden="true">*</span></label>
                                <span className="cms-select">
                                    <select id={`${id}-cat`} value={values.category} onChange={(e) => pickCategory(e.target.value)}
                                        aria-invalid={errors.category ? true : undefined} aria-describedby={desc("category", `${id}-cat-hint`)}
                                        aria-busy={categoriesLoading || undefined}>
                                        {/* A saved category can be changed, not cleared ("" with Published is refused). */}
                                        <option value="" disabled={Boolean(start.category)}>{categoriesLoading ? "Yüklənir…" : "Kateqoriya seçin"}</option>
                                        {!categoryListed && <option value={values.category}>{post?.categoryName || "Seçilmiş kateqoriya"}</option>}
                                        {categories.map((c) => <option key={c.id} value={c.id}>{categoryName(c)}</option>)}
                                    </select>
                                    <ChevronDownIcon size={16} />
                                </span>
                                {err("category")}
                                <p className="cms-input__hint" id={`${id}-cat-hint`}>
                                    {categoriesFailed ? "Kateqoriyalar yüklənmədi. Səhifəni yeniləyin." : categories.map(categoryName).join(" · ")}
                                </p>
                            </div>
                            <div className="cms-input">
                                <label htmlFor={`${id}-date`}>Dərc tarixi <span className="cms-req" aria-hidden="true">*</span></label>
                                <input id={`${id}-date`} value={values.date} onChange={(e) => set({ date: dateMask(e.target.value) })}
                                    placeholder="GG.AA.İİİİ" inputMode="numeric" maxLength={10} autoComplete="off"
                                    aria-invalid={errors.date ? true : undefined} aria-describedby={desc("date", `${id}-date-hint`)} />
                                {err("date")}
                                <p className="cms-input__hint" id={`${id}-date-hint`}>Bu gün və ya keçmiş tarix: ən son tarix {todayText()}.</p>
                            </div>
                        </PublishFields>
                        {err("status")}
                    </section>
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-tr`}>
                        <h2 id={`${id}-tr`}>Tərcümələr</h2>
                        <LocaleBadges values={Object.fromEntries(CMS_LOCALES.map((l) => [l, filled(l) ? "1" : ""]))} />
                        <p className="cms-panel__hint">
                            {missingLocales(values.titles)
                                ? `${missingLocales(values.titles)}: boş dildə saytda ingiliscə (o da yoxdursa AZ) mətn göstərilir.`
                                : "Hər dil üçün başlıq, xülasə və mətn ayrıca yazılır."}
                        </p>
                    </section>
                    {!isNew && (
                        <section className="cms-card cms-panel cms-danger-zone" aria-labelledby={`${id}-danger`}>
                            <h2 id={`${id}-danger`}>Məqaləni sil</h2>
                            <p className="cms-panel__hint">Məqalə şəkilləri ilə birlikdə saytdan və CMS-dən birdəfəlik silinir.</p>
                            <button type="button" className="cms-btn cms-btn--danger" onClick={() => setConfirmDelete(true)}>Məqaləni sil</button>
                        </section>
                    )}
                </aside>
            </div>

            {dirty && (
                <UnsavedBar
                    message="Yadda saxlanmamış dəyişikliklər var."
                    onCancel={() => { setValues(start); setErrors({}); setSubmitted(null); setFailure(""); setReloads((n) => n + 1); }}
                    onSave={() => submit()}
                    saving={saving}
                />
            )}

            {preview && (
                <CmsDrawer title="Məqalə önizləməsi" subtitle={`Siyahı kartı · ${savedPath || slugPath} · noindex önizləmə`} onClose={() => setPreview(false)}
                    footer={(
                        <>
                            <button type="button" className="cms-btn cms-btn--outline cms-btn--lg" onClick={() => setPreview(false)}>Bağla</button>
                            <button type="button" className="cms-btn cms-btn--primary cms-btn--lg" onClick={() => { setPreview(false); submit(null, isNew ? STATUS.PUBLISHED : undefined); }}>
                                {primaryLabel}
                            </button>
                        </>
                    )}>
                    <article className="cms-post-card">
                        <div className="cms-post-card__media">{previewCover ? <img src={previewCover} alt="" /> : <span className="cms-media__label">Örtük · 3:2</span>}</div>
                        <p className="cms-post-card__eyebrow">{categoryName(category) || "Kateqoriya"} · {values.date || "Tarix"}</p>
                        <h3>{values.titles.az || "Başlıq"}</h3>
                        <p>{values.summaries.az.trim() || "Qısa xülasə burada görünəcək."}</p>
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
                        navigate("/admin/blog", { state: { flash: `${post.title} silindi.` } });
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
