import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    useDeleteTeamMemberMutation, useGetTeamMemberByIdQuery, usePostTeamMemberMutation, usePutTeamMemberMutation,
} from "../../../api/userApi.js";
import { TEAM_API_READY, teamPhotoUrl } from "../../../features/team/teamApi.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import MediaField from "../../../components/admin/cms/MediaField.jsx";
import { PublishBadge, PublishFields, STATUS } from "../../../components/admin/cms/Publish.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { serverErrors } from "../../../components/admin/cms/serverErrors.js";
import { AlertIcon, ArrowLeftIcon } from "../../../components/admin/CmsIcons.jsx";
import {
    NAME_MAX, PHOTO_RATIO, POSITION_MAX, SERVER_FIELDS, createForm, initialValues, updateForm, validateMember,
} from "./teamModel.js";
import "../clinics/clinics.scss";
import "./team.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

function TeamFormPage() {
    const { id } = useParams();
    const isNew = !id;
    const { data, isLoading, isError } = useGetTeamMemberByIdQuery(id, { skip: isNew, refetchOnMountOrArgChange: true });
    const member = data?.data;
    if (!isNew && isLoading) return <div className="cms-page"><div className="cms-card cms-sort-skeleton" aria-busy="true" /></div>;
    if (!isNew && (isError || !member)) {
        return (
            <div className="cms-page">
                <div className="cms-card cms-empty">
                    <h1>Komanda üzvü tapılmadı</h1>
                    <p>Bu üzv silinib və ya ünvan səhvdir.</p>
                    <Link to="/admin/team" className="cms-btn cms-btn--outline">Siyahıya qayıt</Link>
                </div>
            </div>
        );
    }
    return <TeamForm key={member?.id ?? "new"} member={member} />;
}

/** Object URL of a newly picked photo, for the site card preview. */
const usePreview = (file) => {
    const url = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
    useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
    return url;
};

/**
 * CMS "Komandamız · Yeni / Redaktə et". No Figma frame: the "Rəylər" editor layout (241:49014):
 * content cards on the left; status, the site card preview, translations and delete on the right.
 */
function TeamForm({ member }) {
    const isNew = !member;
    const navigate = useNavigate();
    const id = useId();
    const summaryRef = useRef(null);
    const [createMember, { isLoading: creating }] = usePostTeamMemberMutation();
    const [updateMember, { isLoading: updating }] = usePutTeamMemberMutation();
    const [deleteMember, { isLoading: deleting }] = useDeleteTeamMemberMutation();
    const start = useMemo(() => initialValues(member), [member]);
    const [values, setValues] = useState(start);
    const [lng, setLng] = useState("az");
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(null); // { published } once a save was tried
    const [failure, setFailure] = useState("");
    const [busyButton, setBusyButton] = useState(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const saving = creating || updating;
    const savedPhoto = teamPhotoUrl(member?.photo);
    const hasPhoto = Boolean(savedPhoto);
    const newPhoto = usePreview(values.photo);
    const dirty = JSON.stringify({ ...values, photo: null }) !== JSON.stringify(start) || Boolean(values.photo);

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    const set = (patch) => setValues((v) => {
        const next = { ...v, ...(typeof patch === "function" ? patch(v) : patch) };
        if (submitted) setErrors(validateMember(next, { published: submitted.published, hasPhoto }));
        return next;
    });
    const setPosition = (value) => set((v) => ({ positions: { ...v.positions, [lng]: value } }));

    const name = values.name.trim() || member?.fullName || "Yeni üzv";
    const err = (k) => errors[k] && <p className="cms-field-error" id={`${id}-${k}-err`}><AlertIcon size={16} />{errors[k]}</p>;
    const desc = (k, hint) => (errors[k] ? `${id}-${k}-err` : hint);

    const submit = async (e, as, button = "primary") => {
        e?.preventDefault?.();
        if (saving) return;
        const status = as ?? values.status;
        const published = status === STATUS.PUBLISHED;
        setSubmitted({ published });
        setFailure("");
        const found = validateMember(values, { published, hasPhoto });
        setErrors(found);
        if (Object.keys(found).length) {
            if (found.position) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
            return;
        }
        setBusyButton(button);
        try {
            if (isNew) await createMember(createForm(values, status)).unwrap();
            else await updateMember(updateForm(values, member, status)).unwrap();
            setValues(start); // no unload prompt on the way out
            const flash = status === start.status && !isNew
                ? `${name}: dəyişikliklər yadda saxlanıldı.`
                : published ? `${name}: ${isNew ? "əlavə edildi və " : ""}Haqqımızda səhifəsində dərc olundu.`
                    : `${name}: ${isNew ? "qaralama kimi saxlanıldı" : "qaralamaya keçirildi: saytda görünmür"}.`;
            navigate("/admin/team", { state: { flash } });
        } catch (error) {
            const { fields, failure: text } = serverErrors(error, SERVER_FIELDS);
            setErrors(fields);
            setFailure(text);
            if (fields.position) setLng("az");
            requestAnimationFrame(() => summaryRef.current?.focus());
        } finally {
            setBusyButton(null);
        }
    };

    const errorList = Object.values(errors);
    const draftButton = isNew ? "Qaralama kimi saxla" : start.status === STATUS.PUBLISHED ? "Qaralamaya keçir" : "";
    const draftBusy = saving && busyButton === "draft";
    const primaryBusy = saving && !draftBusy;
    const dir = lng === "ar" ? "rtl" : undefined;
    const previewPhoto = newPhoto || savedPhoto;
    const previewPosition = values.positions.az.trim();

    return (
        <form className="cms-page cms-clinic-form cms-team-form" onSubmit={(e) => submit(e, isNew ? STATUS.PUBLISHED : undefined)} noValidate>
            <title>{`${isNew ? "Yeni üzv" : name} | Komandamız | Kliniken Allianz CMS`}</title>
            <nav className="cms-crumbs" aria-label="Breadcrumb">
                <ol>
                    <li><Link to="/admin/team">Komandamız</Link></li>
                    <li aria-current="page">{isNew ? "Yeni üzv" : "Redaktə et"}</li>
                </ol>
            </nav>
            <div className="cms-head cms-head--top">
                <div className="cms-head__text">
                    <div className="cms-head__title">
                        <h1 translate="no">{isNew ? "Yeni üzv" : name}</h1>
                        <PublishBadge status={start.status} />
                    </div>
                    <p>{isNew ? "Haqqımızda · komanda bloku · məcburi sahələr * ilə işarələnib" : member.position || "Vəzifə yazılmayıb"}</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/team" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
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

            {!TEAM_API_READY && (
                <div className="cms-alert cms-alert--warning">
                    <AlertIcon size={18} />
                    <div>
                        <strong>Önizləmə: backend endpointi hələ hazır deyil</strong>
                        <p>Yadda saxladığınız üzv yalnız bu brauzerdə qalır və saytın ziyarətçilərinə görünmür.</p>
                    </div>
                </div>
            )}

            {(errorList.length > 0 || failure) && (
                <div className="cms-alert cms-alert--danger" role="alert" tabIndex={-1} ref={summaryRef}>
                    <AlertIcon size={18} />
                    <div>
                        <strong>{failure ? "Yadda saxlamaq alınmadı" : `${submitted?.published ? "Dərc etmək" : "Yadda saxlamaq"} mümkün olmadı — ${errorList.length} xəta`}</strong>
                        <p>{failure || `${errorList.join(", ")}. Daxil etdiyiniz məlumat silinməyib.`}</p>
                    </div>
                </div>
            )}

            <div className="cms-detail">
                <div className="cms-detail__main">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-content`}>
                        <h2 id={`${id}-content`}>Məlumat</h2>
                        <div className="cms-form">
                            <div className="cms-input">
                                <label htmlFor={`${id}-name`}>Ad və soyad <span className="cms-req" aria-hidden="true">*</span></label>
                                <input id={`${id}-name`} value={values.name} onChange={(e) => set({ name: e.target.value })} placeholder="məs. Aysel Məmmədova"
                                    maxLength={NAME_MAX} autoComplete="off" translate="no"
                                    aria-required aria-invalid={errors.name ? true : undefined} aria-describedby={desc("name", `${id}-name-hint`)} />
                                {err("name")}
                                <p className="cms-input__hint" id={`${id}-name-hint`}>Bütün dillərdə eyni yazılır, tərcümə olunmur. Ən çox {NAME_MAX} simvol.</p>
                            </div>
                            <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(values.positions[l].trim())}>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-p-${lng}`}>Vəzifə ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                    <input id={`${id}-p-${lng}`} value={values.positions[lng]} dir={dir} maxLength={POSITION_MAX}
                                        onChange={(e) => setPosition(e.target.value)}
                                        placeholder={lng === "az" ? "məs. Pasiyent koordinatoru" : ""}
                                        aria-required={lng === "az" || undefined} aria-invalid={lng === "az" && errors.position ? true : undefined}
                                        aria-describedby={lng === "az" ? desc("position", `${id}-p-hint`) : `${id}-p-hint`} />
                                    {lng === "az" && err("position")}
                                    <p className="cms-input__hint" id={`${id}-p-hint`}>
                                        Kartda adın altında göstərilir.{lng === "az" ? " Dərc etmək üçün məcburidir." : " Boş qalsa ingiliscə, o da yoxdursa AZ mətni göstərilir."}
                                    </p>
                                </div>
                            </LangTabs>
                        </div>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby={`${id}-photo`}>
                        <h2 id={`${id}-photo`}>Şəkil</h2>
                        <div className="cms-input cms-team-media">
                            <span className="cms-input__label">Portret · dərc üçün məcburi</span>
                            <MediaField single mainLabel="Portret" mainRatio={PHOTO_RATIO} replaceText="əvvəlki şəkli əvəz edir"
                                mainUrl={savedPhoto} mainFile={values.photo} onMain={(file) => set({ photo: file })} error={errors.photo} />
                            <p className="cms-input__hint">Şaquli 4:5 portret, ən azı 800 × 1000 px, sakit fon. Saytda yalnız şəkli olan üzv göstərilir.</p>
                        </div>
                    </section>
                </div>

                <aside className="cms-detail__side" aria-label="Status və önizləmə">
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-status`}>
                        <h2 id={`${id}-status`}>Status</h2>
                        <PublishFields id={id} status={values.status} onStatus={(s) => set({ status: s })}
                            order={values.order} onOrder={(v) => set({ order: v })} orderError={errors.order}
                            orderHint="Boş qalsa üzv siyahının sonuna düşür. Sıranı siyahıda sürüşdürərək də dəyişə bilərsiniz." />
                    </section>
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-preview`}>
                        <h2 id={`${id}-preview`}>Saytda görünüşü</h2>
                        <figure className="cms-team-card">
                            <span className="cms-team-card__photo">
                                {previewPhoto ? <img src={previewPhoto} alt="" /> : <span className="cms-team-card__empty">Şəkil yoxdur</span>}
                            </span>
                            <figcaption>
                                <span className="cms-team-card__name" translate="no">{values.name.trim() || "Ad və soyad"}</span>
                                <span className="cms-team-card__role">{previewPosition || "Vəzifə"}</span>
                            </figcaption>
                        </figure>
                        <p className="cms-panel__hint">Haqqımızda səhifəsində, «Komandamız» bölməsində (AZ).</p>
                    </section>
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-tr`}>
                        <h2 id={`${id}-tr`}>Tərcümələr</h2>
                        <LocaleBadges values={values.positions} />
                        <p className="cms-panel__hint">{missingLocales(values.positions) ? `${missingLocales(values.positions)}: boş dildə saytda ingiliscə (o da yoxdursa AZ) vəzifə göstərilir.` : "Bütün dillər doldurulub."}</p>
                    </section>
                    {!isNew && (
                        <section className="cms-card cms-panel cms-danger-zone" aria-labelledby={`${id}-danger`}>
                            <h2 id={`${id}-danger`}>Üzvü sil</h2>
                            <p className="cms-panel__hint">Üzv saytdan və CMS-dən birdəfəlik silinir. Müvəqqəti gizlətmək üçün statusu «Qaralama» edin.</p>
                            <button type="button" className="cms-btn cms-btn--danger" onClick={() => setConfirmDelete(true)}>Üzvü sil</button>
                        </section>
                    )}
                </aside>
            </div>

            {dirty && <UnsavedBar message="Yadda saxlanmamış dəyişikliklər var." onCancel={() => { setValues(start); setErrors({}); setSubmitted(null); setFailure(""); }} onSave={() => submit()} saving={saving} />}

            <ConfirmDialog
                open={confirmDelete}
                title="Üzvü silmək istəyirsiniz?"
                description={`${member?.fullName ?? ""}: bu əməliyyat geri qaytarılmır.`}
                cancelLabel="Ləğv et" confirmLabel="Sil" loadingLabel="Silinir…" loading={deleting}
                onCancel={() => setConfirmDelete(false)}
                onConfirm={async () => {
                    try {
                        await deleteMember(member.id).unwrap();
                        setValues(start);
                        navigate("/admin/team", { state: { flash: `${member.fullName}: komandadan silindi.` } });
                    } catch {
                        setConfirmDelete(false);
                        setFailure("Üzvü silmək alınmadı. Yenidən cəhd edin.");
                    }
                }}
            />
        </form>
    );
}

export default TeamFormPage;
