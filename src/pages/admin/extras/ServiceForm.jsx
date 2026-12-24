import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useGetAllAdditionalServicesQuery, usePutAdditionalServiceMutation } from "../../../api/userApi.js";
import { ADDITIONAL_SERVICE_IMAGES } from "../../../config/mediaUrls.js";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import { PublishBadge, PublishFields, STATUS } from "../../../components/admin/cms/Publish.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { altPatch } from "../../../components/admin/cms/apiForm.js";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { serverErrors } from "../../../components/admin/cms/serverErrors.js";
import { AlertIcon, ArrowLeftIcon } from "../../../components/admin/CmsIcons.jsx";
import { pad2 } from "../countries/catalogModel.js";
import {
    DESCRIPTION_MAX, LINK_MAX, LIST_ARGS, NAME_MAX, SERVER_FIELDS, SLUG_MAX, linkError, serviceRows, texts, updateForm, validateService,
} from "./servicesModel.js";
import "../clinics/clinics.scss";
import "./extras.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };
const LIST = "/admin/additional-services";

/** The API has no single GET for a service: the editor takes it from the list (doc). */
function ServiceFormPage() {
    const { id } = useParams();
    const { data, isLoading, isError, isFetching, refetch } = useGetAllAdditionalServicesQuery(LIST_ARGS, { refetchOnMountOrArgChange: true });
    const rows = useMemo(() => serviceRows(data), [data]);
    const index = rows.findIndex((r) => r.id === id);

    if (isLoading) return <div className="cms-page"><div className="cms-card cms-sort-skeleton" aria-busy="true" /></div>;
    if (isError && !data) {
        return (
            <div className="cms-page">
                <div className="cms-card cms-empty" role="alert">
                    <h1>Xidməti yükləmək alınmadı</h1>
                    <p>Server cavab vermədi. Bir az sonra yenidən cəhd edin.</p>
                    <button type="button" className="cms-btn cms-btn--outline" onClick={() => refetch()} disabled={isFetching}>Yenidən yüklə</button>
                </div>
            </div>
        );
    }
    if (index < 0) {
        return (
            <div className="cms-page">
                <div className="cms-card cms-empty">
                    <h1>Xidmət tapılmadı</h1>
                    <p>Bu xidmət siyahıda yoxdur və ya ünvan səhvdir.</p>
                    <Link to={LIST} className="cms-btn cms-btn--outline">Siyahıya qayıt</Link>
                </div>
            </div>
        );
    }
    const row = rows[index];
    return <ServiceForm key={row.id} service={row.raw} position={row.sortOrder ?? index + 1} />;
}

const initialValues = (service) => ({
    names: texts(service, "name"),
    descriptions: texts(service, "description"),
    slug: service.slug ?? "",
    link: service.externalLink ?? "",
    // The saved «Keçid yoxlanılıb»; editing the link clears it.
    linkChecked: Boolean(service.externalLink && service.linkVerified),
    status: service.status || STATUS.PUBLISHED,
    order: service.sortOrder ? String(service.sortOrder) : "",
    mainAlt: texts(service, "cardImageAlt"),
    mainFile: null,
});

/** Figma "CMS — Əlavə xidmətlər · Redaktə et" (237:45181). A full page, as the design note asks (/admin/additional-services/{id}). */
function ServiceForm({ service, position }) {
    const navigate = useNavigate();
    const id = useId();
    const summaryRef = useRef(null);
    const [putService, { isLoading: saving }] = usePutAdditionalServiceMutation();
    const start = useMemo(() => initialValues(service), [service]);
    const [values, setValues] = useState(start);
    const [lng, setLng] = useState("az");
    const [errors, setErrors] = useState({});
    // The rules of the last save attempt ("draft" | "publish" | "keep"); fields re-check with them.
    const [submitted, setSubmitted] = useState(null);
    const [failure, setFailure] = useState("");
    // Which header button saves: "draft" (Qaralama kimi saxla) or "primary".
    const [busyButton, setBusyButton] = useState(null);
    const dirty = JSON.stringify(values) !== JSON.stringify(start) || values.mainFile !== null;

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const hasMainOf = (v) => Boolean(v.mainFile || service.cardImage);
    // Only a draft save skips the publish rules: "publish" and "keep" (a published service saved as it is) both end published.
    const rulesOf = (mode, v) => ({ published: mode !== "draft", hasMain: hasMainOf(v) });
    const set = (patch) => setValues((v) => {
        const next = { ...v, ...patch };
        if (submitted) setErrors(validateService(next, rulesOf(submitted, next)));
        return next;
    });
    const setText = (field, value) => set({ [field]: { ...values[field], [lng]: value } });
    const name = values.names.az.trim() || service.name || service.key;
    const err = (k) => errors[k] && <p className="cms-field-error" id={`${id}-${k}-err`}><AlertIcon size={16} />{errors[k]}</p>;
    const desc = (key, hint) => (errors[key] ? `${id}-${key}-err` : hint);

    // Figma: a published service has "Qaralama kimi saxla" + "Yadda saxla" (237:45181); a draft one "Dərc et".
    const publishButton = start.status === STATUS.DRAFT;

    /**
     * `as`: the status of the button pressed ("Dərc et", "Qaralama kimi saxla"), else the
     * radio's. `button` says which header button shows the busy label.
     */
    const submit = async (e, as, button = "primary") => {
        e?.preventDefault?.();
        if (saving) return;
        const status = as ?? values.status;
        const statusToSend = status !== start.status ? status : null;
        const mode = status === STATUS.DRAFT ? "draft" : statusToSend ? "publish" : "keep";
        setSubmitted(mode);
        setFailure("");
        const found = validateService(values, rulesOf(mode, values));
        setErrors(found);
        if (Object.keys(found).length) {
            if (found.name) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
            return;
        }
        setBusyButton(button);
        try {
            await putService(updateForm(values, service, statusToSend)).unwrap();
            setValues(start); // no unload prompt on the way out
            const flash = statusToSend === STATUS.DRAFT ? `${name} qaralamaya keçirildi: saytda görünmür.`
                : statusToSend === STATUS.PUBLISHED ? `${name} saytda dərc olundu.` : `${name} yadda saxlanıldı.`;
            navigate(LIST, { state: { flash } });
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
            <title>{`${name} | Əlavə xidmətlər | Kliniken Allianz CMS`}</title>
            <nav className="cms-crumbs" aria-label="Breadcrumb">
                <ol>
                    <li><Link to={LIST}>Əlavə xidmətlər</Link></li>
                    <li aria-current="page">Redaktə et</li>
                </ol>
            </nav>
            <div className="cms-head cms-head--top">
                <div className="cms-head__text">
                    <div className="cms-head__title">
                        <h1>{name}</h1>
                        <PublishBadge status={start.status} />
                    </div>
                    <p>{`Redaktə et · /az/services/additional · Sıra ${pad2(position)}`}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to={LIST} className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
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
                                        <label htmlFor={`${id}-name-${lng}`}>Xidmət adı ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                        <input id={`${id}-name-${lng}`} value={values.names[lng]} dir={lng === "ar" ? "rtl" : undefined} maxLength={NAME_MAX}
                                            onChange={(e) => setText("names", e.target.value)}
                                            aria-required={lng === "az" || undefined} aria-invalid={lng === "az" && errors.name ? true : undefined}
                                            aria-describedby={lng === "az" ? desc("name") : undefined} />
                                        {lng === "az" && err("name")}
                                    </div>
                                    {/* One slug for every language (doc: `slug`, not slugEng); the key stays as it is. */}
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-slug`}>Slug <span className="cms-req" aria-hidden="true">*</span></label>
                                        <input id={`${id}-slug`} value={values.slug} onChange={(e) => set({ slug: e.target.value })}
                                            dir="ltr" maxLength={SLUG_MAX} spellCheck={false} autoCapitalize="off" autoComplete="off"
                                            aria-required="true" aria-invalid={errors.slug ? true : undefined} aria-describedby={desc("slug", `${id}-slug-hint`)} />
                                        {err("slug")}
                                        <p className="cms-input__hint" id={`${id}-slug-hint`}>Unikal · kiçik hərf, tire ilə</p>
                                    </div>
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-desc-${lng}`}>Təsvir ({LABEL[lng]})</label>
                                        <textarea id={`${id}-desc-${lng}`} rows={4} value={values.descriptions[lng]} dir={lng === "ar" ? "rtl" : undefined}
                                            maxLength={DESCRIPTION_MAX} onChange={(e) => setText("descriptions", e.target.value)}
                                            aria-invalid={errors.description ? true : undefined} aria-describedby={desc("description", `${id}-desc-hint`)} />
                                        {err("description")}
                                        <p className="cms-input__hint" id={`${id}-desc-hint`}>Saytdakı təsdiqlənmiş mətn</p>
                                    </div>
                                </div>
                            </LangTabs>
                            {service.key === "transfer" && (
                                <div className="cms-alert cms-alert--warning">
                                    <AlertIcon size={18} />
                                    <div>
                                        <strong>Avtomobil detalları ictimai deyil</strong>
                                        <p>Marka, model, dövlət nömrəsi və sürücü məlumatı saytda göstərilmir və bu formada saxlanılmır.</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-link`}>
                        <h2 id={`${id}-link`}>Xarici keçid</h2>
                        <p className="cms-panel__hint">İstəyə bağlı. Yalnız yoxlanılmış rəsmi mənbə.</p>
                        <div className="cms-input">
                            <label htmlFor={`${id}-url`}>Xarici keçid (URL)</label>
                            <input id={`${id}-url`} type="url" inputMode="url" placeholder="https://" value={values.link} maxLength={LINK_MAX}
                                onChange={(e) => set({ link: e.target.value, linkChecked: false })}
                                aria-invalid={errors.link ? true : undefined} aria-describedby={desc("link")} />
                            {err("link")}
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

                    <section className="cms-card cms-panel cms-service-media" aria-labelledby={`${id}-media`}>
                        <h2 id={`${id}-media`}>Media</h2>
                        <p className="cms-panel__hint">Foto (3:2) · istəyə bağlı. Alt mətn məcburidir.</p>
                        <MediaField
                            single
                            mainUrl={service.cardImage ? ADDITIONAL_SERVICE_IMAGES + service.cardImage : ""}
                            mainFile={values.mainFile}
                            onMain={(file) => set({ mainFile: file })}
                            error={errors.image}
                            alts={{
                                main: values.mainAlt, required: true,
                                onChange: (key, altLng, value) => set(altPatch(values, key, altLng, value)),
                                errors: errors.mainAlt ? { main: errors.mainAlt } : {},
                            }}
                        />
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
        </form>
    );
}

export default ServiceFormPage;
