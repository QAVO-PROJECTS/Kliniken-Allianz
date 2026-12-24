import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useGetContactByIdQuery, useUpdateContactStatusMutation } from "../../../api/userApi.js";
import { parseApiError } from "../../../api/apiError.js";
import {
    AlertIcon, ArrowLeftIcon, ChatIcon, CheckCircleIcon, DownloadIcon, FileIcon, LockIcon, MailIcon,
} from "../../../components/admin/CmsIcons.jsx";
import StatusBadge from "./StatusBadge.jsx";
import { LANGUAGES, STATUSES, STATUS_API_READY, formatDateTime, statusLabel, toInquiry } from "./inquiryModel.js";
import { downloadDocument } from "./downloadDocument.js";
import "./inquiries.scss";

const formatSize = (bytes) => {
    const n = Number(bytes);
    if (!n) return "";
    return n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
};
const extension = (name) => (name.includes(".") ? name.split(".").pop().toUpperCase() : "");

const Field = ({ label, children }) => (
    <div className="cms-field">
        <dt>{label}</dt>
        <dd>{children || <span className="cms-missing">—</span>}</dd>
    </div>
);

/** Figma "CMS — Müraciətin detalları" (212:28151 · saved 212:28773 · tablet 212:63921 · mobile 212:64196). */
/** One inquiry with its documents, status history and notifications (GET /Contact/get-contact-by-id/{id}). */
function InquiryDetail() {
    const { id } = useParams();
    const { currentData, isLoading, isFetching, isError, error } = useGetContactByIdQuery(id);
    const raw = currentData?.data;
    const inquiry = useMemo(() => (raw ? toInquiry(raw) : null), [raw]);
    // 404 "Müraciət tapılmadı!" and 400 "Yanlış müraciət ID formatı!": the address is wrong.
    const notFound = isError && [400, 404].includes(error?.status);

    if (isLoading || (isFetching && !currentData)) {
        return <div className="cms-inq cms-inq--detail" aria-busy="true"><div className="cms-card cms-detail-skeleton" /></div>;
    }
    if (!inquiry) {
        const failed = isError && !notFound;
        return (
            <div className="cms-inq">
                <title>Müraciət tapılmadı | Kliniken Allianz CMS</title>
                <div className="cms-card cms-empty">
                    <h1>{failed ? "Müraciəti yükləmək alınmadı" : "Müraciət tapılmadı"}</h1>
                    <p>{failed ? "Bağlantını yoxlayın və səhifəni yeniləyin." : "Bu müraciət silinib və ya ünvan səhvdir."}</p>
                    <Link to="/admin/inquiries" className="cms-btn cms-btn--outline">Siyahıya qayıt</Link>
                </div>
            </div>
        );
    }
    return <Detail key={inquiry.id} inquiry={inquiry} />;
}

function Detail({ inquiry }) {
    const [current, setCurrent] = useState(inquiry.status);
    const [saved, setSaved] = useState(null);
    const savedRef = useRef(null);

    // Server data wins once it arrives (after the refetch the save triggers).
    useEffect(() => { setCurrent(inquiry.status); }, [inquiry.status]);
    useEffect(() => { if (saved) savedRef.current?.focus(); }, [saved]);

    // The history comes from the server, newest first; the saved status is in it after the refetch.
    const timeline = inquiry.history.length
        ? inquiry.history
        : inquiry.date ? [{ status: "new", date: inquiry.date, by: "Sistem (sayt forması)", note: "Müraciət sayt formasından daxil oldu." }] : [];
    const language = inquiry.language ? `${LANGUAGES[inquiry.language] ?? inquiry.language.toUpperCase()} (${inquiry.language.toUpperCase()})` : "";

    return (
        <div className="cms-inq cms-inq--detail">
            <title>{`${inquiry.number} | Müraciətlər | Kliniken Allianz CMS`}</title>

            <nav className="cms-crumbs" aria-label="Breadcrumb">
                <ol>
                    <li><Link to="/admin/inquiries">Müraciətlər</Link></li>
                    <li aria-current="page">{inquiry.number}</li>
                </ol>
            </nav>

            <div className="cms-head cms-head--top">
                <div className="cms-head__text">
                    <div className="cms-head__title">
                        <h1>Müraciətin detalları</h1>
                        <StatusBadge status={current} />
                    </div>
                    <p>{[inquiry.number, formatDateTime(inquiry.date)].filter(Boolean).join(" · ")}</p>
                </div>
                <Link to="/admin/inquiries" className="cms-btn cms-btn--outline">
                    <ArrowLeftIcon size={20} />
                    Siyahıya qayıt
                </Link>
            </div>

            {saved && (
                <div className="cms-alert cms-alert--success" role="status" tabIndex={-1} ref={savedRef}>
                    <CheckCircleIcon size={18} />
                    <div>
                        <strong>Status yeniləndi</strong>
                        <p>{`Status "${statusLabel(saved)}" olaraq yadda saxlanıldı.`}</p>
                    </div>
                </div>
            )}

            <div className="cms-detail">
                <div className="cms-detail__main">
                    <section className="cms-card cms-panel" aria-labelledby="inq-context">
                        <h2 id="inq-context">Kontekst</h2>
                        <dl className="cms-fields">
                            <Field label="Ölkə">{inquiry.country}</Field>
                            <Field label="İxtisas">{inquiry.specialty}</Field>
                            <Field label="Mənbə səhifə">{inquiry.source}</Field>
                            <Field label="Dil">{language}</Field>
                            <Field label="Kanal">{inquiry.channel}</Field>
                            <Field label="Daxil olub">{formatDateTime(inquiry.date)}</Field>
                            {inquiry.topics.map(([label, value]) => <Field key={label} label={label}>{value}</Field>)}
                        </dl>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby="inq-contact">
                        <h2 id="inq-contact">Əlaqə məlumatları</h2>
                        <dl className="cms-fields">
                            <Field label="Ad, soyad">{inquiry.name}</Field>
                            <Field label="Telefon">{inquiry.phone && <a href={`tel:${inquiry.phone.replace(/[^\d+]/g, "")}`}>{inquiry.phone}</a>}</Field>
                            <Field label="E-poçt">{inquiry.email && <a href={`mailto:${inquiry.email}`}>{inquiry.email}</a>}</Field>
                            <Field label="Üstünlük verilən əlaqə">{inquiry.contactMethod}</Field>
                        </dl>
                    </section>

                    <section className="cms-card cms-panel" aria-labelledby="inq-message">
                        <h2 id="inq-message">Mesaj</h2>
                        {inquiry.message
                            ? <p className="cms-message">{inquiry.message}</p>
                            : <p className="cms-panel__hint">Müraciətçi mesaj yazmayıb.</p>}
                    </section>

                    {/* Only when the inquiry has documents. */}
                    {inquiry.files.length > 0 && (
                        <section className="cms-card cms-panel" aria-labelledby="inq-files">
                            <div className="cms-panel__head">
                                <h2 id="inq-files">Sənədlər</h2>
                                <span className="cms-pill">Qorunan</span>
                            </div>
                            <p className="cms-panel__hint">Sənədləri yalnız səlahiyyətli istifadəçilər endirə bilər.</p>
                            <ul className="cms-files">
                                {inquiry.files.map((file, i) => (
                                    <li key={`${file.name}-${i}`} className="cms-file">
                                        <span className="cms-file__icon" aria-hidden="true"><FileIcon size={18} /></span>
                                        <span className="cms-file__text">
                                            <strong>{file.name}</strong>
                                            <span>{[formatSize(file.size), extension(file.name)].filter(Boolean).join(" · ")}</span>
                                        </span>
                                        <LockIcon size={16} className="cms-file__lock" aria-label="Qorunan" />
                                        {file.id ? <DownloadButton file={file} /> : null}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>

                <aside className="cms-detail__side" aria-label="Status">
                    <StatusPanel
                        inquiry={inquiry}
                        current={current}
                        onSaved={(status) => {
                            setCurrent(status);
                            setSaved(status);
                        }}
                    />

                    {timeline.length > 0 && (
                        <section className="cms-card cms-panel" aria-labelledby="inq-history">
                            <h2 id="inq-history">Status tarixçəsi</h2>
                            <ol className="cms-history">
                                {timeline.map((h, i) => (
                                    <li key={i}>
                                        <StatusBadge status={h.status} />
                                        <p className="cms-history__meta">{[formatDateTime(h.date), h.by].filter(Boolean).join(" · ")}</p>
                                        {h.note && <p className="cms-history__note">{h.note}</p>}
                                    </li>
                                ))}
                            </ol>
                        </section>
                    )}

                    {/* Only when the API reports deliveries. */}
                    {inquiry.notifications.length > 0 && (
                        <section className="cms-card cms-panel" aria-labelledby="inq-notify">
                            <h2 id="inq-notify">Bildiriş statusu</h2>
                            <ul className="cms-notify">
                                {inquiry.notifications.map((n, i) => (
                                    <li key={i}>
                                        {n.channel === "whatsapp" ? <ChatIcon size={20} /> : <MailIcon size={20} />}
                                        <span className="cms-notify__text">
                                            <strong>{n.title}</strong>
                                            <span>{formatDateTime(n.date) || n.note}</span>
                                        </span>
                                        <DeliveryBadge state={n.state} />
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </aside>
            </div>
        </div>
    );
}

/**
 * Pending: not sent yet (the server retries for 24 hours; `error` may hold the last failure).
 * Disabled: not configured (WhatsApp always; the confirmation when the patient gave no e-mail).
 */
function DeliveryBadge({ state }) {
    const sent = /sent|deliver|success|göndər/.test(state);
    const failed = /fail|error|xəta/.test(state);
    const pending = /pending|queue|gözlə/.test(state);
    const label = sent ? "Göndərildi" : failed ? "Alınmadı" : pending ? "Gözləyir" : "Deaktiv";
    return <span className={`cms-delivery cms-delivery--${sent ? "sent" : failed ? "failed" : "off"}`}>{label}</span>;
}

/** "Endir": the document needs the admin token, so it is fetched, not linked. */
function DownloadButton({ file }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const download = async () => {
        if (busy) return;
        setBusy(true);
        setError("");
        try {
            await downloadDocument(file);
        } catch (e) {
            if (e?.message !== "401") setError(e?.message === "404" ? "Sənəd tapılmadı." : "Sənədi endirmək alınmadı. Yenidən cəhd edin.");
        } finally {
            setBusy(false);
        }
    };
    return (
        <>
            <button type="button" className="cms-btn cms-btn--outline cms-btn--sm" onClick={download} aria-busy={busy || undefined}>
                <DownloadIcon size={20} />Endir<span className="visually-hidden">: {file.name}</span>
            </button>
            {error && <p className="cms-form-error" role="alert"><AlertIcon size={16} />{error}</p>}
        </>
    );
}

/** Figma "Statusu dəyiş": radio list + internal note; save is enabled once something changed. */
function StatusPanel({ inquiry, current, onSaved }) {
    const [choice, setChoice] = useState(current);
    const [note, setNote] = useState("");
    const [error, setError] = useState("");
    const [updateStatus, { isLoading }] = useUpdateContactStatusMutation();
    const id = useId();

    useEffect(() => { setChoice(current); }, [current]);

    const changed = choice !== current;
    const canSave = STATUS_API_READY && changed && !isLoading;

    const save = async (e) => {
        e.preventDefault();
        if (!canSave) return;
        setError("");
        try {
            await updateStatus({ id: inquiry.id, status: choice, note: note.trim() }).unwrap();
            onSaved(choice);
            setNote("");
        } catch (err) {
            // 400 "Müraciət artıq bu statusdadır!" means another admin changed it: the
            // server text says so, and the refetch below shows the current status.
            const { status, message } = parseApiError(err);
            setError(status === 400 || status === 404 ? message : "Status yadda saxlanmadı. Yenidən cəhd edin.");
        }
    };

    return (
        <section className="cms-card cms-panel" aria-labelledby={`${id}-title`}>
            <h2 id={`${id}-title`}>Statusu dəyiş</h2>
            <p className="cms-status-current">Cari status: <StatusBadge status={current} /></p>
            <form className="cms-status-form" onSubmit={save}>
                <fieldset disabled={!STATUS_API_READY}>
                    <legend className="visually-hidden">Status</legend>
                    <div className="cms-radios">
                        {STATUSES.map((s) => (
                            <label key={s.value} className={`cms-radio${choice === s.value ? " is-checked" : ""}`}>
                                <input type="radio" name={`${id}-status`} value={s.value} checked={choice === s.value} onChange={() => setChoice(s.value)} />
                                <span className="cms-radio__dot" aria-hidden="true" />
                                {s.label}
                            </label>
                        ))}
                    </div>
                    <div className="cms-textarea">
                        <label htmlFor={`${id}-note`}>Qeyd (istəyə bağlı)</label>
                        <textarea id={`${id}-note`} rows={4} value={note} onChange={(e) => setNote(e.target.value)} aria-describedby={`${id}-note-hint`} maxLength={1000} />
                        <p id={`${id}-note-hint`}>Yalnız daxili istifadə üçün.</p>
                    </div>
                </fieldset>
                {error && <p className="cms-form-error" role="alert"><AlertIcon size={16} />{error}</p>}
                <button type="submit" className="cms-btn cms-btn--primary cms-btn--lg" aria-disabled={!canSave || undefined} aria-busy={isLoading || undefined}>
                    {isLoading ? "Yadda saxlanılır…" : "Yadda saxla"}
                </button>
                {!STATUS_API_READY && (
                    <p className="cms-panel__hint">Statusun dəyişdirilməsi backend-də endpoint əlavə olunandan sonra aktiv olacaq.</p>
                )}
            </form>
        </section>
    );
}

export default InquiryDetail;
