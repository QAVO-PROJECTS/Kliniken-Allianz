import { useEffect, useId, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import RepeaterList from "../../../components/admin/cms/RepeaterList.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { AlertIcon, ArrowLeftIcon, EyeIcon, PenIcon, ReorderIcon } from "../../../components/admin/CmsIcons.jsx";
import heroImg from "../../../assets/v2/home/hero-banner.jpg";
import { pad2 } from "../countries/catalogModel.js";
import SectionDrawer from "./SectionDrawer.jsx";
import { BLOCKED_REASON, PAGES, PAGES_API_READY, contactErrors, pages, usePages } from "./pagesModel.js";
import "../clinics/clinics.scss";
import "../processes/processes.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

/** Figma "CMS — Səhifələr · <səhifə> redaktoru" (243:51335 home · 243:52031 about · 243:52328 contact · 243:52612 privacy · tablet 246:54499 · mobile 246:55311). */
function PageEditor() {
    const { key } = useParams();
    const meta = PAGES.find((p) => p.key === key);
    const { draft, ready, dirty, change } = usePages();
    const [submitted, setSubmitted] = useState(false);
    const id = useId();

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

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
    if (!ready) return <div className="cms-page"><div className="cms-card cms-sort-skeleton" aria-busy="true" /></div>;

    const page = draft[key];
    const edit = (fn, msg) => pages.update((d) => { fn(d[key]); return d; }, msg);
    const errors = key === "contact" ? contactErrors(page) : key === "privacy" && submitted && !page.legalChecked ? { legal: "Hüquqi yoxlama qeyd olunmalıdır" } : {};
    // Contact errors show as soon as the page is edited; the privacy check on a save attempt.
    const showErrors = key === "contact" ? dirty || submitted : submitted;
    const errorList = showErrors ? Object.values(errors) : [];
    const subtitle = {
        home: "/az · 8 bölmə · sıra IA ilə qorunur",
        about: "/az/about · yalnız təsdiqlənmiş şirkət məlumatı",
        contact: "/az/contact · təchiz edilən məlumat yoxlanılır",
        privacy: "/az/privacy-policy · hüquqi mətn yoxlaması tələb olunur",
    }[key];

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
                        <span className="cms-publish">Dərc olunub</span>
                    </div>
                    <p>{subtitle}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/pages" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
                    <a href={meta.path} target="_blank" rel="noopener noreferrer" className="cms-btn cms-btn--outline cms-btn--md">
                        <EyeIcon size={16} />Önizlə<span className="visually-hidden"> (saytdakı səhifə, yeni pəncərədə)</span>
                    </a>
                </div>
            </div>

            <div className="cms-alert cms-alert--warning">
                <AlertIcon size={18} />
                <div>
                    <strong>{key === "privacy" ? "Hüquqi mətn təsdiq gözləyir" : "Yalnız önizləmə"}</strong>
                    <p>{key === "privacy"
                        ? "Bölmələrin mətni boşdursa saytda «hazırlanır» bildirişi göstərilir. Dərc üçün hüquqi yoxlama qeyd olunmalıdır. Səhifələrin API-si hələ yoxdur: dəyişikliklər yadda saxlanmır."
                        : "Səhifələrin API-si backend-də hələ yoxdur. Mətnlər saytın hazırkı məzmunundandır; dəyişikliklər yadda saxlanmır."}</p>
                </div>
            </div>

            {errorList.length > 0 && (
                <div className="cms-alert cms-alert--danger" role="alert">
                    <AlertIcon size={18} />
                    <div>
                        <strong>Yadda saxlamaq mümkün olmadı — {errorList.length} sahə yoxlanmalıdır</strong>
                        <p>{errorList.join(" · ")}. Dərc olunmuş versiya dəyişməyib.</p>
                    </div>
                </div>
            )}

            <div className="cms-detail">
                <div className="cms-detail__main">
                    {key === "home" && <HomeBody page={page} edit={edit} />}
                    {key === "about" && <AboutBody page={page} edit={edit} />}
                    {key === "contact" && <ContactBody page={page} edit={edit} errors={showErrors ? errors : {}} />}
                    {key === "privacy" && <PrivacyBody page={page} edit={edit} legalError={errors.legal} />}
                </div>
                <aside className="cms-detail__side" aria-label="Dərc və tərcümələr">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-publish`}>
                        <h2 id={`${id}-publish`}>Dərc</h2>
                        <fieldset disabled>
                            <legend className="visually-hidden">Dərc</legend>
                            <div className="cms-radios">
                                <label className="cms-radio"><input type="radio" name={`${id}-pub`} readOnly /><span className="cms-radio__dot" aria-hidden="true" />Qaralama</label>
                                <label className="cms-radio is-checked"><input type="radio" name={`${id}-pub`} checked readOnly /><span className="cms-radio__dot" aria-hidden="true" />Dərc olunub</label>
                            </div>
                        </fieldset>
                        <p className="cms-panel__hint">Qaralama və dərc tarixi backend-də səhifə API-si əlavə olunanda aktiv olacaq.</p>
                    </section>
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-tr`}>
                        <h2 id={`${id}-tr`}>Tərcümələr</h2>
                        <LocaleBadges values={page.titles} />
                        <p className="cms-panel__hint">{missingLocales(page.titles) || "Bütün dillər doldurulub."} AR sağdan sola (RTL) göstərilir — Ayarlar › Tərcümələr.</p>
                    </section>
                </aside>
            </div>

            {dirty && (
                <UnsavedBar
                    message={change || "Yadda saxlanmamış dəyişikliklər var."}
                    onCancel={() => { pages.reset(); setSubmitted(false); }}
                    onSave={() => setSubmitted(true)}
                    canSave={PAGES_API_READY}
                    blockedReason={BLOCKED_REASON}
                />
            )}
        </div>
    );
}

function HomeBody({ page, edit }) {
    const navigate = useNavigate();
    const [lng, setLng] = useState("az");
    const id = useId();
    const hero = page.hero;
    const setHero = (field, v) => edit((p) => { p.hero[field][lng] = v; }, "Hero bölməsi dəyişdirildi.");
    const titleLong = hero.title[lng].length > 120;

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
            </section>

            <section className="cms-card cms-panel" aria-labelledby={`${id}-hero-title`} id={`${id}-hero`}>
                <h2 id={`${id}-hero-title`}>Hero bölməsi</h2>
                <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(hero.title[l].trim())}>
                    <div className="cms-form">
                        <div className="cms-input">
                            <label htmlFor={`${id}-tag-${lng}`}>Etiket ({LABEL[lng]})</label>
                            <input id={`${id}-tag-${lng}`} value={hero.tag[lng]} onChange={(e) => setHero("tag", e.target.value)} dir={lng === "ar" ? "rtl" : undefined} />
                        </div>
                        <div className="cms-input">
                            <label htmlFor={`${id}-title-${lng}`}>Başlıq ({LABEL[lng]}) <span className="cms-req" aria-hidden="true">*</span></label>
                            <input id={`${id}-title-${lng}`} value={hero.title[lng]} onChange={(e) => setHero("title", e.target.value)} dir={lng === "ar" ? "rtl" : undefined}
                                aria-describedby={`${id}-title-hint`} aria-invalid={titleLong || !hero.title[lng].trim() ? true : undefined} />
                            <p className={titleLong ? "cms-field-error" : "cms-input__hint"} id={`${id}-title-hint`}>{hero.title[lng].length} / 120 simvol · Haqqımızda səhifəsinin girişində də göstərilir</p>
                        </div>
                        <div className="cms-input">
                            <label htmlFor={`${id}-lead-${lng}`}>Alt mətn ({LABEL[lng]}) <span className="cms-req" aria-hidden="true">*</span></label>
                            <textarea id={`${id}-lead-${lng}`} rows={3} value={hero.lead[lng]} onChange={(e) => setHero("lead", e.target.value)} dir={lng === "ar" ? "rtl" : undefined} aria-describedby={`${id}-lead-hint`} />
                            <p className="cms-input__hint" id={`${id}-lead-hint`}>Tibbi nəticə vədi yazılmır</p>
                        </div>
                        <div className="cms-input">
                            <label htmlFor={`${id}-cta-${lng}`}>Əsas düymə ({LABEL[lng]}) <span className="cms-req" aria-hidden="true">*</span></label>
                            <input id={`${id}-cta-${lng}`} value={hero.cta[lng]} onChange={(e) => setHero("cta", e.target.value)} dir={lng === "ar" ? "rtl" : undefined} aria-describedby={`${id}-cta-hint`} />
                            <p className="cms-input__hint" id={`${id}-cta-hint`}>WhatsApp söhbətini açır</p>
                        </div>
                    </div>
                </LangTabs>
                <div className="cms-input">
                    <span className="cms-input__label">Hero şəkli</span>
                    <img className="cms-page-hero" src={heroImg} alt="" />
                    <p className="cms-input__hint">Şəkil hazırda saytın kodundadır; yükləmə backend media API-si ilə mümkün olacaq.</p>
                </div>
            </section>
        </>
    );
}

function AboutBody({ page, edit }) {
    const [lng, setLng] = useState("az");
    const [drawer, setDrawer] = useState(null);
    const id = useId();
    return (
        <>
            <section className="cms-card cms-panel" aria-labelledby={`${id}-intro`}>
                <h2 id={`${id}-intro`}>Giriş</h2>
                <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(page.titles[l].trim())}>
                    <div className="cms-form">
                        <div className="cms-input">
                            <label htmlFor={`${id}-t-${lng}`}>Başlıq ({LABEL[lng]}) <span className="cms-req" aria-hidden="true">*</span></label>
                            <input id={`${id}-t-${lng}`} value={page.titles[lng]} dir={lng === "ar" ? "rtl" : undefined}
                                onChange={(e) => edit((p) => { p.titles[lng] = e.target.value; }, "Haqqımızda başlığı dəyişdirildi.")} />
                        </div>
                        <div className="cms-input">
                            <label htmlFor={`${id}-l-${lng}`}>Giriş mətni ({LABEL[lng]}) <span className="cms-req" aria-hidden="true">*</span></label>
                            <textarea id={`${id}-l-${lng}`} rows={3} value={page.lead[lng]} dir={lng === "ar" ? "rtl" : undefined} aria-describedby={`${id}-l-hint`}
                                onChange={(e) => edit((p) => { p.lead[lng] = e.target.value; }, "Giriş mətni dəyişdirildi.")} />
                            <p className="cms-input__hint" id={`${id}-l-hint`}>Uydurma il, rəqəm və ya akkreditasiya yazılmır</p>
                        </div>
                    </div>
                </LangTabs>
            </section>
            <section className="cms-card cms-panel" aria-labelledby={`${id}-sections`}>
                <h2 id={`${id}-sections`}>Bölmələr</h2>
                <RepeaterList
                    items={page.sections.map((s) => ({
                        key: s.key,
                        title: s.title.az,
                        subtitle: s.items ? `${s.items.length} prinsip · başlıqlar saytdan` : s.text.az ? s.text.az.slice(0, 80) : "Mətn təsdiq gözləyir · saytda gizlədilir",
                    }))}
                    onEdit={(i) => setDrawer(i)}
                    onRemove={(i) => edit((p) => { p.sections.splice(i, 1); }, `${page.sections[i].title.az} bölməsi silindi.`)}
                    onAdd={() => edit((p) => { p.sections.push({ key: `new-${Date.now()}`, title: { az: "Yeni bölmə", ru: "", en: "", ar: "" }, text: { az: "", ru: "", en: "", ar: "" } }); }, "Yeni bölmə əlavə edildi.")}
                    addLabel="Bölmə əlavə et"
                />
            </section>
            {drawer !== null && (
                <SectionDrawer
                    title="Bölməni redaktə et"
                    subtitle={`Haqqımızda · bölmə ${pad2(drawer + 1)}`}
                    section={page.sections[drawer]}
                    textHint="Yalnız təsdiqlənmiş şirkət məlumatı. Boş qalsa, saytda bölmə gizlədilir."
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
                                onChange={(e) => edit((p) => { p.address[lng] = e.target.value; }, "Ünvan dəyişdirildi.")} aria-describedby={`${id}-addr-hint`} />
                            <p className="cms-input__hint" id={`${id}-addr-hint`}>Boş qalsa, saytda gizlədilir</p>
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

function PrivacyBody({ page, edit, legalError }) {
    const [drawer, setDrawer] = useState(null);
    const [lng, setLng] = useState("az");
    const id = useId();
    return (
        <>
            <section className="cms-card cms-panel" aria-labelledby={`${id}-general`}>
                <h2 id={`${id}-general`}>Ümumi</h2>
                <div className="cms-form">
                    <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(page.titles[l].trim())}>
                        <div className="cms-input">
                            <label htmlFor={`${id}-t-${lng}`}>Başlıq ({LABEL[lng]}) <span className="cms-req" aria-hidden="true">*</span></label>
                            <input id={`${id}-t-${lng}`} value={page.titles[lng]} dir={lng === "ar" ? "rtl" : undefined}
                                onChange={(e) => edit((p) => { p.titles[lng] = e.target.value; }, "Başlıq dəyişdirildi.")} />
                        </div>
                    </LangTabs>
                    <div className="cms-input">
                        <label htmlFor={`${id}-date`}>Qüvvəyə minmə tarixi</label>
                        <input id={`${id}-date`} type="date" value={page.effectiveDate} aria-describedby={`${id}-date-hint`}
                            onChange={(e) => edit((p) => { p.effectiveDate = e.target.value; }, "Qüvvəyə minmə tarixi dəyişdirildi.")} />
                        <p className="cms-input__hint" id={`${id}-date-hint`}>Müştəri tərəfindən təsdiqlənmiş tarix; boş qalsa, saytda göstərilmir</p>
                    </div>
                </div>
            </section>
            <section className="cms-card cms-panel" aria-labelledby={`${id}-sections`}>
                <h2 id={`${id}-sections`}>Bölmələr</h2>
                <RepeaterList
                    items={page.sections.map((s) => ({
                        key: s.key,
                        title: s.title.az,
                        subtitle: s.text.az ? `${s.text.az.split(/\n\s*\n/).length} abzas` : "Hüquqi mətn slotu · təsdiq gözləyir",
                    }))}
                    onEdit={(i) => setDrawer(i)}
                    onRemove={(i) => edit((p) => { p.sections.splice(i, 1); }, `${page.sections[i].title.az} bölməsi silindi.`)}
                    onAdd={() => edit((p) => { p.sections.push({ key: `new-${Date.now()}`, title: { az: "Yeni bölmə", ru: "", en: "", ar: "" }, text: { az: "", ru: "", en: "", ar: "" } }); }, "Yeni bölmə əlavə edildi.")}
                    addLabel="Bölmə əlavə et"
                />
                <label className={`cms-check${legalError ? " is-invalid" : ""}`}>
                    <input type="checkbox" checked={page.legalChecked} onChange={(e) => edit((p) => { p.legalChecked = e.target.checked; }, e.target.checked ? "Hüquqi yoxlama qeyd olundu." : "Hüquqi yoxlama qeydi götürüldü.")} />
                    <span className="cms-check__box" aria-hidden="true" />
                    <span className="cms-check__text">Hüquqi yoxlama tamamlanıb *</span>
                </label>
                {legalError && <p className="cms-field-error"><AlertIcon size={16} />{legalError}</p>}
            </section>
            {drawer !== null && (
                <SectionDrawer
                    title="Hüquqi bölməni redaktə et"
                    subtitle={`Məxfilik siyasəti · bölmə ${pad2(drawer + 1)}`}
                    section={page.sections[drawer]}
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
