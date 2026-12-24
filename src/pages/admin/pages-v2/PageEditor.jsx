import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useGetContactInfoQuery, useGetPageByKeyQuery, usePutContactInfoMutation, usePutPageMutation } from "../../../api/userApi.js";
import { PAGE_IMAGES } from "../../../config/mediaUrls.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import { PublishBadge, PublishFields, STATUS } from "../../../components/admin/cms/Publish.jsx";
import RepeaterList from "../../../components/admin/cms/RepeaterList.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { serverErrors } from "../../../components/admin/cms/serverErrors.js";
import { AlertIcon, ArrowLeftIcon, EyeIcon, PenIcon, ReorderIcon } from "../../../components/admin/CmsIcons.jsx";
import heroImg from "../../../assets/v2/home/hero-banner.jpg";
import { pad2 } from "../countries/catalogModel.js";
import SectionDrawer from "./SectionDrawer.jsx";
import {
    DISCARD_INFO, HOME_TITLE_MAX, PAGES, PAGES_API_READY, discardPageForm, formatDay, localeValues, longHomeTitles,
    pageErrors, pageStore, saveRequests, serverFields, toForm,
} from "./pagesModel.js";
import "../clinics/clinics.scss";
import "../processes/processes.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };
const SUBTITLE = {
    home: "/az · 8 bölmə · sıra IA ilə qorunur",
    about: "/az/about · yalnız təsdiqlənmiş şirkət məlumatı",
    contact: "/az/contact · təchiz edilən məlumat yoxlanılır",
    privacy: "/az/privacy-policy · hüquqi mətn yoxlaması tələb olunur",
};
// The header buttons of each Figma frame: home saves a draft or publishes; about and contact
// save with the Dərc choice; privacy publishes (a draft goes through Dərc › Qaralama and the
// unsaved bar's Yadda saxla).
const HEADER_ACTIONS = {
    home: ["draft", "publish"],
    about: ["save"],
    contact: ["save"],
    privacy: ["publish"],
};
const emptyTexts = () => ({ az: "", ru: "", en: "", ar: "" });
const noEnd = (text) => String(text).replace(/[.!]+$/, "");

/** Figma "CMS — Səhifələr · <səhifə> redaktoru" (243:51335 home · 243:52031 about · 243:52328 contact · 243:52612 privacy · tablet 246:54499 · mobile 246:55311). */
function PageEditor() {
    const { key } = useParams();
    const meta = PAGES.find((p) => p.key === key);
    if (!meta) {
        return (
            <div className="cms-page">
                <div className="cms-card cms-empty">
                    <h1>Səhifə tapılmadı</h1>
                    <p>CMS-də yalnız 4 statik səhifə var.</p>
                    <Link to="/admin/pages" className="cms-btn cms-btn--outline">Siyahıya qayıt</Link>
                </div>
            </div>
        );
    }
    return <PageScreen key={meta.key} meta={meta} />;
}

/**
 * One page: GET /Page/get-page-by-key (contact: and /ContactInfo/get-contact-info), saved
 * with PUT /Page/update-page (contact details: PUT /ContactInfo/update-contact-info).
 */
function PageScreen({ meta }) {
    const { key } = meta;
    const { store, useStore } = pageStore(key);
    const { draft, saved, ready, dirty: draftDirty, change } = useStore();
    const pageQuery = useGetPageByKeyQuery(key, { refetchOnMountOrArgChange: true });
    const infoQuery = useGetContactInfoQuery(undefined, { skip: key !== "contact", refetchOnMountOrArgChange: true });
    const [putPage] = usePutPageMutation();
    const [putContact] = usePutContactInfoMutation();
    const [coverFile, setCoverFile] = useState(null);
    // The rules of the last save attempt ("draft" | "publish"); the fields re-check with them.
    const [submitted, setSubmitted] = useState(null);
    const [fieldErrors, setFieldErrors] = useState({});
    const [failure, setFailure] = useState("");
    const [savedText, setSavedText] = useState("");
    // The button of the last save attempt: only "Dərc et" words its failure as publishing.
    const [attemptButton, setAttemptButton] = useState(null);
    // What is saving: "draft" / "publish" / "save" (header buttons), "bar" (Yadda saxla) or "discard".
    const [busy, setBusy] = useState(null);
    const [confirmDiscard, setConfirmDiscard] = useState(false);
    const summaryRef = useRef(null);
    const id = useId();

    const page = pageQuery.data?.data ?? null;
    const info = key === "contact" ? infoQuery.data?.data ?? null : null;
    const loaded = Boolean(page) && (key !== "contact" || Boolean(info));
    const dirty = draftDirty || Boolean(coverFile);

    // A fresh answer replaces the editor, unless it holds unsaved edits (they are kept).
    useEffect(() => {
        if (loaded && !(store.fromApi && draftDirty)) store.replace(toForm(key, page, info));
    }, [page, info]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    if (!ready) {
        const failed = pageQuery.isError || infoQuery.isError;
        return (
            <div className="cms-page">
                {failed ? (
                    <div className="cms-card cms-empty">
                        <h1>{meta.title}: yükləmək alınmadı</h1>
                        <p>Bağlantını yoxlayın və yenidən cəhd edin.</p>
                        <button type="button" className="cms-btn cms-btn--outline"
                            onClick={() => { pageQuery.refetch(); if (key === "contact") infoQuery.refetch(); }}>Yenidən yüklə</button>
                    </div>
                ) : <div className="cms-card cms-sort-skeleton" aria-busy="true" />}
            </div>
        );
    }

    const hasCover = Boolean(coverFile || draft.cover);
    const focusSummary = () => requestAnimationFrame(() => summaryRef.current?.focus());
    const edit = (fn, msg) => {
        setSavedText("");
        setFailure("");
        setFieldErrors({});
        store.update((d) => { fn(d); return d; }, msg);
    };
    // Contact details are checked as soon as they are edited (the API checks drafts too);
    // the publish rules after a save attempt.
    const live = pageErrors(key, draft, saved, submitted ?? "draft", { hasCover });
    const errors = { ...(submitted || (key === "contact" && dirty) ? live : {}), ...fieldErrors };
    const errorList = Object.values(errors);

    const save = async (status, button) => {
        // !loaded: the editor shows an earlier visit's draft while the page is being fetched again.
        if (busy || !loaded) return;
        const attempt = status === STATUS.DRAFT ? "draft" : "publish";
        setSubmitted(attempt);
        setAttemptButton(button);
        setFailure("");
        setFieldErrors({});
        setSavedText("");
        if (Object.keys(pageErrors(key, draft, saved, attempt, { hasCover })).length) { focusSummary(); return; }
        const plan = saveRequests(key, draft, saved, status, { coverFile });
        if (!plan.page && !plan.info) {
            setSubmitted(null);
            setSavedText(status === STATUS.DRAFT ? "Dəyişiklik yoxdur: qaralama artıq yadda saxlanıb." : "Dəyişiklik yoxdur: səhifə artıq dərc olunub.");
            return;
        }
        setBusy(button);
        try {
            let nextInfo = info;
            let nextPage = page;
            // The details first: if they are refused, the page is not touched either.
            if (plan.info) nextInfo = (await putContact(plan.info).unwrap())?.data ?? info;
            if (plan.page) nextPage = (await putPage(plan.page).unwrap())?.data ?? page;
            store.replace(toForm(key, nextPage, nextInfo));
            setCoverFile(null);
            setSubmitted(null);
            setSavedText(status === STATUS.DRAFT
                ? `${meta.title}: qaralama yadda saxlanıldı. Saytda dərc olunmuş versiya görünməyə davam edir.`
                : `${meta.title} saytda dərc olundu.`);
        } catch (error) {
            const { fields, failure: text } = serverErrors(error, serverFields(key));
            setFieldErrors(fields);
            setFailure(text);
            focusSummary();
        } finally {
            setBusy(null);
        }
    };

    const discard = async () => {
        if (busy || !loaded) return;
        setBusy("discard");
        setFailure("");
        setFieldErrors({});
        setSavedText("");
        try {
            let nextInfo = info;
            let nextPage = page;
            if (key === "contact" && saved.server.info === STATUS.DRAFT) nextInfo = (await putContact(DISCARD_INFO).unwrap())?.data ?? info;
            if (saved.server.page === STATUS.DRAFT) nextPage = (await putPage(discardPageForm(key)).unwrap())?.data ?? page;
            store.replace(toForm(key, nextPage, nextInfo));
            setCoverFile(null);
            setSubmitted(null);
            setSavedText("Qaralama atıldı: redaktorda saytdakı dərc olunmuş versiya göstərilir.");
        } catch (error) {
            const { fields, failure: text } = serverErrors(error, serverFields(key));
            setFieldErrors(fields);
            setFailure(text);
            focusSummary();
        } finally {
            setBusy(null);
            setConfirmDiscard(false);
        }
    };

    const publishHint = [
        saved.server.published ? `Son dərc: ${formatDay(saved.server.published)}` : "",
        saved.status === STATUS.DRAFT ? "qaralama hələ saytda deyil" : "",
        key === "privacy" ? "dərc üçün hüquqi yoxlama qeydi məcburidir" : "",
        key === "contact" ? "validasiya keçmədən dərc deaktivdir" : "",
    ].filter(Boolean).join(" · ");
    const locales = localeValues(key, draft);
    const actions = HEADER_ACTIONS[key];
    const privacyPending = key === "privacy" && (!saved.legalChecked || saved.sections.some((s) => !s.text.az.trim()));

    return (
        <div className="cms-page cms-clinic-form">
            <title>{`${meta.title} | Səhifələr | Kliniken Allianz CMS`}</title>
            <nav className="cms-crumbs" aria-label="Breadcrumb">
                <ol>
                    <li><Link to="/admin/pages">Səhifələr</Link></li>
                    <li aria-current="page">{meta.title}</li>
                </ol>
            </nav>
            <div className="cms-head cms-head--top">
                <div className="cms-head__text">
                    <div className="cms-head__title">
                        <h1>{meta.title}</h1>
                        <PublishBadge status={saved.status} />
                    </div>
                    <p>{SUBTITLE[key]}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/pages" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
                    <a href={meta.path} target="_blank" rel="noopener noreferrer" className="cms-btn cms-btn--outline cms-btn--md">
                        <EyeIcon size={16} />Önizlə<span className="visually-hidden"> (saytdakı dərc olunmuş səhifə, yeni pəncərədə)</span>
                    </a>
                    {actions.includes("draft") && (
                        <button type="button" className="cms-btn cms-btn--outline cms-btn--md" onClick={() => save(STATUS.DRAFT, "draft")} aria-busy={busy === "draft" || undefined}>
                            {busy === "draft" ? "Yadda saxlanılır…" : "Qaralama kimi saxla"}
                        </button>
                    )}
                    {actions.includes("save") && (
                        <button type="button" className="cms-btn cms-btn--primary cms-btn--md" onClick={() => save(draft.status, "save")} aria-busy={busy === "save" || undefined}>
                            {busy === "save" ? "Yadda saxlanılır…" : "Yadda saxla"}
                        </button>
                    )}
                    {actions.includes("publish") && (
                        <button type="button" className="cms-btn cms-btn--primary cms-btn--md" onClick={() => save(STATUS.PUBLISHED, "publish")} aria-busy={busy === "publish" || undefined}>
                            {busy === "publish" ? "Dərc olunur…" : "Dərc et"}
                        </button>
                    )}
                </div>
            </div>

            {privacyPending && (
                <div className="cms-alert cms-alert--warning">
                    <AlertIcon size={18} />
                    <div>
                        <strong>Hüquqi mətn təsdiq gözləyir</strong>
                        <p>Bölmələrin mətni boşdursa saytda «hazırlanır» bildirişi göstərilir. Dərc üçün qüvvəyə minmə tarixi və hüquqi yoxlama qeydi məcburidir.</p>
                    </div>
                </div>
            )}

            {(errorList.length > 0 || failure) && (
                <div className="cms-alert cms-alert--danger" role="alert" tabIndex={-1} ref={summaryRef}>
                    <AlertIcon size={18} />
                    <div>
                        <strong>{errorList.length
                            ? `${submitted && attemptButton === "publish" ? "Dərc etmək" : "Yadda saxlamaq"} mümkün olmadı — ${errorList.length} sahə yoxlanmalıdır`
                            : "Yadda saxlamaq alınmadı"}</strong>
                        <p>{errorList.length ? `${errorList.map(noEnd).join(" · ")}. Dərc olunmuş versiya dəyişməyib.` : failure}</p>
                    </div>
                </div>
            )}
            <SavedAlert text={savedText} />

            <div className="cms-detail">
                <div className="cms-detail__main">
                    {key === "home" && <HomeBody page={draft} saved={saved} edit={edit} errors={errors} coverFile={coverFile} onCover={setCoverFile} hasCover={hasCover} />}
                    {key === "about" && <AboutBody page={draft} edit={edit} errors={errors} />}
                    {key === "contact" && <ContactBody page={draft} edit={edit} errors={errors} />}
                    {key === "privacy" && <PrivacyBody page={draft} edit={edit} errors={errors} />}
                </div>
                <aside className="cms-detail__side" aria-label="Dərc və tərcümələr">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-publish`}>
                        <h2 id={`${id}-publish`}>Dərc</h2>
                        <PublishFields id={id} status={draft.status}
                            onStatus={(status) => edit((p) => { p.status = status; }, status === STATUS.DRAFT
                                ? "«Yadda saxla» dəyişiklikləri qaralamada saxlayacaq."
                                : "«Yadda saxla» dəyişiklikləri saytda dərc edəcək.")} />
                        {publishHint && <p className="cms-panel__hint">{publishHint}</p>}
                        {saved.status === STATUS.DRAFT && (
                            <button type="button" className="cms-text-btn cms-discard" onClick={() => setConfirmDiscard(true)}>Qaralamanı at</button>
                        )}
                    </section>
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-tr`}>
                        <h2 id={`${id}-tr`}>Tərcümələr</h2>
                        <LocaleBadges values={locales} />
                        <p className="cms-panel__hint">{missingLocales(locales) || "Bütün dillər doldurulub."} AR sağdan sola (RTL) göstərilir — Ayarlar › Tərcümələr.</p>
                    </section>
                </aside>
            </div>

            {dirty && (
                <UnsavedBar
                    message={change || (coverFile ? "Yeni hero şəkli seçildi." : "Yadda saxlanmamış dəyişikliklər var.")}
                    onCancel={() => { store.reset(); setCoverFile(null); setSubmitted(null); setFieldErrors({}); setFailure(""); }}
                    onSave={() => save(draft.status, "bar")}
                    saving={busy === "bar"}
                    canSave={PAGES_API_READY}
                />
            )}
            <ConfirmDialog
                open={confirmDiscard}
                title="Qaralama atılsın?"
                description={`Saxlanmış qaralama silinəcək, redaktora saytdakı dərc olunmuş versiya qayıdacaq.${dirty ? " Yadda saxlanmamış dəyişikliklər də silinəcək." : ""} Bu addım geri qaytarılmır.`}
                cancelLabel="Ləğv et"
                confirmLabel="Qaralamanı at"
                loadingLabel="Atılır…"
                loading={busy === "discard"}
                onConfirm={discard}
                onCancel={() => setConfirmDiscard(false)}
            />
        </div>
    );
}

/** A field's error line (with the icon), or nothing. */
const FieldError = ({ id, text }) => (text ? <p className="cms-field-error" id={id}><AlertIcon size={16} />{text}</p> : null);

function HomeBody({ page, saved, edit, errors, coverFile, onCover, hasCover }) {
    const navigate = useNavigate();
    const [lng, setLng] = useState("az");
    const id = useId();
    const hero = page.hero;
    const setHero = (field, v) => edit((p) => { p.hero[field][lng] = v; }, "Hero bölməsi dəyişdirildi.");
    const titleLength = hero.title[lng].trim().length;
    // Over the limit and written or changed by the admin (a saved long title is accepted as it is).
    const titleTooLong = longHomeTitles(page, saved).includes(lng);
    const titleOver = titleLength > HOME_TITLE_MAX;
    const dir = lng === "ar" ? "rtl" : undefined;

    return (
        <>
            <section className="cms-card cms-panel" aria-labelledby={`${id}-order`}>
                <div className="cms-panel__titles">
                    <h2 id={`${id}-order`}>Bölmə sırası</h2>
                    <p className="cms-panel__hint">Sıra sabitdir (IA): Hero → İstiqamətlər → Necə işləyirik → Xidmətlərimiz → Tərəfdaş xəstəxanalar → Rəylər → Bloq → Əlaqə. Yalnız məzmun redaktə olunur.</p>
                </div>
                <ol className="cms-steps">
                    {page.sections.map((s, i) => (
                        <li key={s.key} className={`cms-step${s.active ? "" : " is-off"}`}>
                            <span className="cms-handle is-locked" title="Sıra sabitdir"><ReorderIcon size={20} /></span>
                            <span className="cms-step__num" aria-hidden="true">{pad2(i + 1)}</span>
                            <span className="cms-step__text"><strong>{s.title}</strong><span>{s.note}</span></span>
                            <CmsToggle checked={s.active} srLabel={`${s.title} saytda göstərilir`}
                                onChange={(v) => edit((p) => { p.sections[i].active = v; }, `${s.title} bölməsi ${v ? "aktiv edildi" : "gizlədildi"}.`)}
                                disabled={s.key === "hero"} />
                            <button type="button" className="cms-icon-btn"
                                onClick={() => (s.module ? navigate(s.module) : document.getElementById(`${id}-hero`)?.scrollIntoView({ behavior: "smooth" }))}
                                aria-label={s.module ? `${s.title}: məzmunu öz bölməsində redaktə et` : `${s.title}: redaktə et`}>
                                <PenIcon />
                            </button>
                        </li>
                    ))}
                </ol>
                <FieldError text={errors.sections} />
            </section>

            <section className="cms-card cms-panel" aria-labelledby={`${id}-hero-title`} id={`${id}-hero`}>
                <h2 id={`${id}-hero-title`}>Hero bölməsi</h2>
                <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(hero.title[l].trim())}>
                    <div className="cms-form">
                        <div className="cms-input">
                            <label htmlFor={`${id}-tag-${lng}`}>Etiket ({LABEL[lng]})</label>
                            <input id={`${id}-tag-${lng}`} value={hero.tag[lng]} onChange={(e) => setHero("tag", e.target.value)} dir={dir}
                                aria-invalid={errors.tag ? true : undefined} aria-describedby={errors.tag ? `${id}-tag-err` : undefined} />
                            <FieldError id={`${id}-tag-err`} text={errors.tag} />
                        </div>
                        <div className="cms-input">
                            <label htmlFor={`${id}-title-${lng}`}>Başlıq ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                            <input id={`${id}-title-${lng}`} value={hero.title[lng]} onChange={(e) => setHero("title", e.target.value)} dir={dir}
                                aria-describedby={`${errors.title ? `${id}-title-err ` : ""}${id}-title-hint`}
                                aria-invalid={errors.title || titleTooLong ? true : undefined} />
                            <FieldError id={`${id}-title-err`} text={errors.title} />
                            <p className={titleTooLong ? "cms-field-error" : "cms-input__hint"} id={`${id}-title-hint`}>
                                {titleLength} / {HOME_TITLE_MAX} simvol
                                {titleOver && (titleTooLong ? " — qısaldın" : ` · saxlanmış başlıq qəbul olunub; dəyişdirsəniz ${HOME_TITLE_MAX} simvola qısaldın`)}
                            </p>
                        </div>
                        <div className="cms-input">
                            <label htmlFor={`${id}-lead-${lng}`}>Alt mətn ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                            <textarea id={`${id}-lead-${lng}`} rows={3} value={hero.lead[lng]} onChange={(e) => setHero("lead", e.target.value)} dir={dir}
                                aria-invalid={errors.lead ? true : undefined} aria-describedby={`${errors.lead ? `${id}-lead-err ` : ""}${id}-lead-hint`} />
                            <FieldError id={`${id}-lead-err`} text={errors.lead} />
                            <p className="cms-input__hint" id={`${id}-lead-hint`}>Tibbi nəticə vədi yazılmır</p>
                        </div>
                        <div className="cms-input">
                            <label htmlFor={`${id}-cta-${lng}`}>Əsas düymə ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                            <input id={`${id}-cta-${lng}`} value={hero.cta[lng]} onChange={(e) => setHero("cta", e.target.value)} dir={dir}
                                aria-invalid={errors.cta ? true : undefined} aria-describedby={`${errors.cta ? `${id}-cta-err ` : ""}${id}-cta-hint`} />
                            <FieldError id={`${id}-cta-err`} text={errors.cta} />
                            <p className="cms-input__hint" id={`${id}-cta-hint`}>WhatsApp söhbətini açır</p>
                        </div>
                    </div>
                </LangTabs>
                <div className="cms-input cms-page-media">
                    <span className="cms-input__label">Hero şəkli</span>
                    <MediaField
                        single
                        mainLabel="Hero"
                        mainRatio="16 / 9"
                        replaceText="hero şəklini əvəz edir"
                        mainUrl={page.cover ? PAGE_IMAGES + page.cover : heroImg}
                        mainFile={coverFile}
                        onMain={onCover}
                        error={errors.cover}
                        alts={{
                            main: page.coverAlt,
                            onChange: (_key, l, value) => edit((p) => { p.coverAlt[l] = value; }, "Hero şəklinin alt mətni dəyişdirildi."),
                            errors: errors.coverAlt ? { main: errors.coverAlt } : {},
                            required: hasCover,
                        }}
                    />
                    {!hasCover && <p className="cms-input__hint">Hələ şəkil yüklənməyib: saytda indiki hero şəkli göstərilir.</p>}
                </div>
            </section>
        </>
    );
}

/** A section's line in the list: its text, the number of points, or why the site hides it. */
const sectionSummary = (s, emptyText) => {
    const text = s.text.az.trim();
    if (!text) return emptyText;
    if (s.list) return `${text.split("\n").filter((l) => l.trim()).length} prinsip`;
    return text.length > 80 ? `${text.slice(0, 80)}…` : text;
};
const newSection = () => ({ id: null, key: `new-${Date.now()}`, title: { ...emptyTexts(), az: "Yeni bölmə" }, text: emptyTexts(), list: false });

function AboutBody({ page, edit, errors }) {
    const [lng, setLng] = useState("az");
    const [drawer, setDrawer] = useState(null);
    const id = useId();
    const dir = lng === "ar" ? "rtl" : undefined;
    const open = drawer !== null ? page.sections[drawer] : null;
    return (
        <>
            <section className="cms-card cms-panel" aria-labelledby={`${id}-intro`}>
                <h2 id={`${id}-intro`}>Giriş</h2>
                <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(page.titles[l].trim())}>
                    <div className="cms-form">
                        <div className="cms-input">
                            <label htmlFor={`${id}-t-${lng}`}>Başlıq ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                            <input id={`${id}-t-${lng}`} value={page.titles[lng]} dir={dir}
                                aria-invalid={errors.title ? true : undefined} aria-describedby={errors.title ? `${id}-t-err` : undefined}
                                onChange={(e) => edit((p) => { p.titles[lng] = e.target.value; }, "Haqqımızda başlığı dəyişdirildi.")} />
                            <FieldError id={`${id}-t-err`} text={errors.title} />
                        </div>
                        <div className="cms-input">
                            <label htmlFor={`${id}-l-${lng}`}>Giriş mətni ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                            <textarea id={`${id}-l-${lng}`} rows={3} value={page.lead[lng]} dir={dir}
                                aria-invalid={errors.lead ? true : undefined} aria-describedby={`${errors.lead ? `${id}-l-err ` : ""}${id}-l-hint`}
                                onChange={(e) => edit((p) => { p.lead[lng] = e.target.value; }, "Giriş mətni dəyişdirildi.")} />
                            <FieldError id={`${id}-l-err`} text={errors.lead} />
                            <p className="cms-input__hint" id={`${id}-l-hint`}>Uydurma il, rəqəm və ya akkreditasiya yazılmır</p>
                        </div>
                    </div>
                </LangTabs>
            </section>
            <section className="cms-card cms-panel" aria-labelledby={`${id}-sections`}>
                <h2 id={`${id}-sections`}>Bölmələr</h2>
                <RepeaterList
                    items={page.sections.map((s) => ({
                        key: s.id ?? s.key,
                        title: s.title.az || "Adsız bölmə",
                        subtitle: sectionSummary(s, s.list ? "Prinsiplər yazılmayıb · saytda gizlədilir" : "Mətn təsdiq gözləyir · saytda gizlədilir"),
                        isNew: !s.id,
                    }))}
                    onEdit={(i) => setDrawer(i)}
                    onRemove={(i) => edit((p) => { p.sections.splice(i, 1); }, `${page.sections[i].title.az || "Bölmə"} bölməsi silindi.`)}
                    onAdd={() => edit((p) => { p.sections.push(newSection()); }, "Yeni bölmə əlavə edildi.")}
                    addLabel="Bölmə əlavə et"
                />
                <FieldError text={errors.sections} />
            </section>
            {open && (
                <SectionDrawer
                    title="Bölməni redaktə et"
                    subtitle={`Haqqımızda · bölmə ${pad2(drawer + 1)}`}
                    section={open}
                    textLabel={open.list ? "Prinsiplər" : "Mətn"}
                    textHint={open.list
                        ? "Hər sətirdə bir prinsip: saytda ayrıca nömrələnmiş kart kimi göstərilir. Boş qalsa, saytda bölmə gizlədilir."
                        : "Abzasları boş sətirlə ayırın. Yalnız təsdiqlənmiş şirkət məlumatı. Boş qalsa, saytda bölmə gizlədilir."}
                    onSave={(v) => { edit((p) => { Object.assign(p.sections[drawer], v); }, `${v.title.az} bölməsi yeniləndi.`); setDrawer(null); }}
                    onClose={() => setDrawer(null)}
                />
            )}
        </>
    );
}

function ContactBody({ page, edit, errors }) {
    const [lng, setLng] = useState("az");
    const id = useId();
    const field = (k, label, opts = {}) => (
        <div className="cms-input">
            <label htmlFor={`${id}-${k}`}>{label} {opts.required && <span className="cms-req" aria-hidden="true">*</span>}</label>
            <input id={`${id}-${k}`} value={page[k]} type={opts.type ?? "text"} inputMode={opts.inputMode}
                onChange={(e) => edit((p) => { p[k] = e.target.value; }, `${label} dəyişdirildi.`)}
                aria-invalid={errors[opts.err ?? k] ? true : undefined} aria-describedby={`${id}-${k}-hint`} />
            {errors[opts.err ?? k]
                ? <p className="cms-field-error" id={`${id}-${k}-hint`}><AlertIcon size={16} />{errors[opts.err ?? k]}</p>
                : <p className="cms-input__hint" id={`${id}-${k}-hint`}>{opts.hint}</p>}
        </div>
    );
    return (
        <>
            <section className="cms-card cms-panel" aria-labelledby={`${id}-contacts`}>
                <h2 id={`${id}-contacts`}>Kontakt məlumatları</h2>
                <div className="cms-form">
                    {field("phone", "Telefon", { required: true, inputMode: "tel", hint: "Format: +994 XX XXX XX XX · navbar və footerdə də göstərilir" })}
                    {field("whatsapp", "WhatsApp nömrəsi", { required: true, inputMode: "tel", hint: "WhatsApp düymələri bu nömrəni açır" })}
                    {field("email", "E-poçt", { required: true, type: "email", inputMode: "email", hint: "Təsdiqlənmiş ünvan" })}
                    <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(page.address[l].trim())} label="Ünvanın tərcümələri">
                        <div className="cms-input">
                            <label htmlFor={`${id}-addr-${lng}`}>Ünvan ({LABEL[lng]})</label>
                            <input id={`${id}-addr-${lng}`} value={page.address[lng]} dir={lng === "ar" ? "rtl" : undefined}
                                aria-invalid={errors.address ? true : undefined}
                                onChange={(e) => edit((p) => { p.address[lng] = e.target.value; }, "Ünvan dəyişdirildi.")} aria-describedby={`${id}-addr-hint`} />
                            {errors.address
                                ? <p className="cms-field-error" id={`${id}-addr-hint`}><AlertIcon size={16} />{errors.address}</p>
                                : <p className="cms-input__hint" id={`${id}-addr-hint`}>Boş qalsa, saytda gizlədilir</p>}
                        </div>
                    </LangTabs>
                    {field("hours", "İş saatları", { hint: "Məs. 09:30 – 18:00 · boş qalsa, saytda gizlədilir" })}
                </div>
            </section>
            <section className="cms-card cms-panel" aria-labelledby={`${id}-map`}>
                <h2 id={`${id}-map`}>Xəritə</h2>
                {field("mapEmbed", "Google Maps embed linki", { err: "map", inputMode: "url", hint: "Google Maps › Paylaş › Xəritəni yerləşdir › linkin src hissəsi" })}
                {page.mapEmbed && !errors.map && (
                    <iframe className="cms-map" src={page.mapEmbed} title="Xəritə önizləməsi" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
                )}
            </section>
        </>
    );
}

function PrivacyBody({ page, edit, errors }) {
    const [drawer, setDrawer] = useState(null);
    const [lng, setLng] = useState("az");
    const id = useId();
    const open = drawer !== null ? page.sections[drawer] : null;
    return (
        <>
            <section className="cms-card cms-panel" aria-labelledby={`${id}-general`}>
                <h2 id={`${id}-general`}>Ümumi</h2>
                <div className="cms-form">
                    <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(page.titles[l].trim())}>
                        <div className="cms-input">
                            <label htmlFor={`${id}-t-${lng}`}>Başlıq ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                            <input id={`${id}-t-${lng}`} value={page.titles[lng]} dir={lng === "ar" ? "rtl" : undefined}
                                aria-invalid={errors.title ? true : undefined} aria-describedby={errors.title ? `${id}-t-err` : undefined}
                                onChange={(e) => edit((p) => { p.titles[lng] = e.target.value; }, "Başlıq dəyişdirildi.")} />
                            <FieldError id={`${id}-t-err`} text={errors.title} />
                        </div>
                    </LangTabs>
                    <div className="cms-input">
                        <label htmlFor={`${id}-date`}>Qüvvəyə minmə tarixi <span className="cms-req" aria-hidden="true">*</span></label>
                        <input id={`${id}-date`} type="date" value={page.effectiveDate}
                            aria-invalid={errors.date ? true : undefined} aria-describedby={`${errors.date ? `${id}-date-err ` : ""}${id}-date-hint`}
                            onChange={(e) => edit((p) => { p.effectiveDate = e.target.value; }, "Qüvvəyə minmə tarixi dəyişdirildi.")} />
                        <FieldError id={`${id}-date-err`} text={errors.date} />
                        <p className="cms-input__hint" id={`${id}-date-hint`}>Müştəri tərəfindən təsdiqlənmiş tarix · dərc üçün məcburidir</p>
                    </div>
                </div>
            </section>
            <section className="cms-card cms-panel" aria-labelledby={`${id}-sections`}>
                <h2 id={`${id}-sections`}>Bölmələr</h2>
                <RepeaterList
                    items={page.sections.map((s) => ({
                        key: s.id ?? s.key,
                        title: s.title.az || "Adsız bölmə",
                        subtitle: s.text.az.trim() ? `${s.text.az.trim().split(/\n\s*\n/).length} abzas` : "Hüquqi mətn slotu · təsdiq gözləyir",
                        isNew: !s.id,
                    }))}
                    onEdit={(i) => setDrawer(i)}
                    onRemove={(i) => edit((p) => { p.sections.splice(i, 1); }, `${page.sections[i].title.az || "Bölmə"} bölməsi silindi.`)}
                    onAdd={() => edit((p) => { p.sections.push(newSection()); }, "Yeni bölmə əlavə edildi.")}
                    addLabel="Bölmə əlavə et"
                />
                <FieldError text={errors.sections} />
                <label className={`cms-check${errors.legal ? " is-invalid" : ""}`}>
                    <input type="checkbox" checked={page.legalChecked} onChange={(e) => edit((p) => { p.legalChecked = e.target.checked; }, e.target.checked ? "Hüquqi yoxlama qeyd olundu." : "Hüquqi yoxlama qeydi götürüldü.")} />
                    <span className="cms-check__box" aria-hidden="true" />
                    <span className="cms-check__text">Hüquqi yoxlama tamamlanıb *</span>
                </label>
                <FieldError text={errors.legal} />
            </section>
            {open && (
                <SectionDrawer
                    title="Hüquqi bölməni redaktə et"
                    subtitle={`Məxfilik siyasəti · bölmə ${pad2(drawer + 1)}`}
                    section={open}
                    textLabel="Hüquqi mətn"
                    textHint="Abzasları boş sətirlə ayırın. Yalnız müştərinin təsdiqlədiyi hüquqi mətn."
                    onSave={(v) => { edit((p) => { Object.assign(p.sections[drawer], v); }, `${v.title.az} bölməsi yeniləndi.`); setDrawer(null); }}
                    onClose={() => setDrawer(null)}
                />
            )}
        </>
    );
}

export default PageEditor;
