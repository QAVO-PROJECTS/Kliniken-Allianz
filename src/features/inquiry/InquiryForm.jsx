import './inquiry.scss';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from '../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { AlertCircle, CheckCircle2, ChevronDown, FileText, Mail, MessageCircle, Phone, Upload, X } from 'lucide-react';

import { useDeleteContactDocumentMutation, usePostContactMutation } from '../../api/userApi.js';
import { API_ERROR_KIND, parseApiError } from '../../api/apiError.js';
import { COUNTRIES } from '../../config/countries.js';
import { orderCountries, useCountryOrder } from '../site/countryOrder.js';
import { specialtiesFor } from '../../config/specialties.js';
import { LEGAL_LINKS } from '../../config/navigation.js';
import { useWhatsAppHref } from '../whatsapp/whatsappLink.js';
import { regionOptions } from './regions.js';
import { FORM_FIELD, toContactPayload } from './submitInquiry.js';
import { newClientRequestId, uploadContactDocument } from './contactDocuments.js';

const MESSAGE_MAX = 1000;
const FILE_MAX = 5;
const FILE_SIZE_MAX = 10 * 1024 * 1024;
const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const METHODS = [
    { key: 'whatsapp', icon: MessageCircle },
    { key: 'call', icon: Phone },
    { key: 'email', icon: Mail },
];
// Order of the fields: the error summary lists them, and focus goes to the first.
const ORDER = ['destination', 'specialty', 'name', 'surname', 'phone', 'email', 'residence', 'message', 'contactMethod', 'consent'];

const fileKey = (file) => `${file.name}-${file.size}-${file.lastModified}`;

/**
 * The form's own text for a server field error: the API writes Azerbaijani only
 * (Kliniken-API.md §3), the form speaks the page language.
 */
const serverFieldMessage = (t, field, serverText) => {
    switch (field) {
        case 'phone': return t(/yazılmalıdır/i.test(serverText) ? 'inquiry.errors.phone' : 'inquiry.errors.phoneInvalid');
        case 'email': return t(/yazılmalıdır/i.test(serverText) ? 'inquiry.errors.emailRequired' : 'inquiry.errors.email');
        case 'surname': return t('inquiry.errors.name');
        default: return t(`inquiry.errors.${field}`, { defaultValue: serverText });
    }
};

const privacyPath = LEGAL_LINKS.find((l) => l.key === 'privacy')?.to || '/privacy-policy';

/** A known destination key (case-insensitive), or ''. */
const initialDestination = (value) => {
    const key = String(value || '').trim().toLowerCase();
    return COUNTRIES.some((c) => c.key === key) ? key : '';
};

const formatSize = (bytes) => (bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/**
 * Shared "Konsultasiya üçün müraciət" form body (Figma 33:637 empty · 33:908
 * errors · 33:1203 network error · 33:1489 success; 82:3712 prefilled). Used by
 * InquiryModal and inline on the Contact page (159:20733). After a successful
 * send it shows the confirmation; its button calls `onDone` (close the modal,
 * or reset the inline form).
 */
function InquiryForm({ context = {}, onDone }) {
    const { t, i18n } = useTranslation();
    const uid = useId();
    const formRef = useRef(null);
    const summaryRef = useRef(null);
    const fileInputRef = useRef(null);
    const [postContact, { isLoading }] = usePostContactMutation();
    const [deleteDocument] = useDeleteContactDocumentMutation();

    // Same id on every retry of the same data; a new one once anything changes after a send.
    const requestIdRef = useRef(null);
    if (!requestIdRef.current) requestIdRef.current = newClientRequestId();
    const attemptedRef = useRef(false);
    const changed = () => {
        if (attemptedRef.current) requestIdRef.current = newClientRequestId();
    };

    const [values, setValues] = useState(() => ({
        // Context can come from a URL (?destination=…): keep only values the selects offer.
        destination: initialDestination(context.destination),
        specialty: specialtiesFor(initialDestination(context.destination)).includes(context.specialty) ? context.specialty : '',
        clinic: context.clinic || '',
        sanatorium: context.sanatorium || '',
        service: context.service || '',
        step: context.step || '',
        name: '',
        surname: '',
        phone: '',
        email: '',
        residence: '',
        message: '',
        contactMethod: 'whatsapp',
        consent: false,
    }));
    // { key, file, state: 'queued' | 'uploading' | 'done', progress, id }: uploaded when picked.
    const [files, setFiles] = useState([]);
    const uploadTokenRef = useRef(null);
    const abortRef = useRef(null);
    const resendRef = useRef(false);
    const [fileError, setFileError] = useState('');
    const [dragging, setDragging] = useState(false);
    const [errors, setErrors] = useState({});
    const [status, setStatus] = useState('idle'); // idle | error | rateLimit | success
    const [sentName, setSentName] = useState('');

    const regions = useMemo(() => regionOptions(i18n.resolvedLanguage), [i18n.resolvedLanguage]);
    const specialties = specialtiesFor(values.destination);
    // CMS country order; a switched-off country stays only while it is the chosen one.
    const countryOrder = useCountryOrder();
    const destinations = orderCountries(COUNTRIES, countryOrder, { hideMissing: false })
        .filter((c) => !countryOrder || countryOrder.includes(c.key) || c.key === values.destination);
    const whatsapp = useWhatsAppHref(values.destination
        ? { key: values.destination, vars: { ixtisas: values.specialty ? t(`specialties.${values.specialty}`) : '' } }
        : undefined);
    const uploading = files.some((f) => f.state !== 'done');

    const id = (name) => `${uid}-${name}`;

    const set = (name, value) => {
        changed();
        setValues((v) => {
            const next = { ...v, [name]: value };
            // A specialty from another destination makes no sense: clear it.
            if (name === 'destination' && !specialtiesFor(value).includes(v.specialty)) next.specialty = '';
            return next;
        });
        if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
        // Choosing e-mail as the contact method makes the e-mail field required.
        if (name === 'contactMethod' && errors.email) setErrors((e) => ({ ...e, email: undefined }));
    };

    // One upload at a time: the first response's uploadToken goes with every later file.
    useEffect(() => {
        if (files.some((f) => f.state === 'uploading')) return;
        const next = files.find((f) => f.state === 'queued');
        if (!next) return;
        const { key, file } = next;
        const patch = (p) => setFiles((list) => list.map((f) => (f.key === key ? { ...f, ...p } : f)));
        patch({ state: 'uploading', progress: 0 });
        const { promise, abort } = uploadContactDocument(file, uploadTokenRef.current, (progress) => patch({ progress }));
        abortRef.current = abort;
        promise.then(
            (doc) => {
                uploadTokenRef.current = uploadTokenRef.current || doc.uploadToken;
                patch({ state: 'done', id: doc.id, progress: 100 });
            },
            (err) => {
                if (err?.aborted) return;
                setFiles((list) => list.filter((f) => f.key !== key));
                setFileError(t('inquiry.files.uploadError', { name: file.name }));
                resendRef.current = false;
            },
        ).finally(() => { if (abortRef.current === abort) abortRef.current = null; });
    }, [files, t]);

    // Leaving the form stops an upload in progress.
    useEffect(() => () => abortRef.current?.(), []);
    const bind = (name) => ({
        id: id(name),
        name,
        value: values[name],
        onChange: (e) => set(name, e.target.value),
        'aria-invalid': errors[name] ? true : undefined,
        'aria-describedby': errors[name] ? id(`${name}-error`) : undefined,
    });

    const validate = () => {
        const e = {};
        if (!values.destination) e.destination = t('inquiry.errors.destination');
        if (!values.name.trim()) e.name = t('inquiry.errors.name');
        if (!values.surname.trim()) e.surname = t('inquiry.errors.name');
        const digits = values.phone.replace(/\D/g, '');
        if (!digits) e.phone = t('inquiry.errors.phone');
        else if (digits.length < 7 || digits.length > 15) e.phone = t('inquiry.errors.phoneInvalid');
        if (values.email.trim() && !/^\S+@\S+\.\S+$/.test(values.email.trim())) e.email = t('inquiry.errors.email');
        else if (!values.email.trim() && values.contactMethod === 'email') e.email = t('inquiry.errors.emailRequired');
        if (!values.residence) e.residence = t('inquiry.errors.residence');
        if (!values.message.trim()) e.message = t('inquiry.errors.message');
        if (!values.consent) e.consent = t('inquiry.errors.consent');
        return e;
    };

    // Unique messages in field order (name + surname share one message).
    const summary = [...new Set(ORDER.filter((f) => errors[f]).map((f) => errors[f]))];

    const focusAlert = () => requestAnimationFrame(() => summaryRef.current?.focus());

    const send = useCallback(async () => {
        attemptedRef.current = true;
        const done = files.filter((f) => f.state === 'done' && f.id);
        try {
            await postContact(toContactPayload(values, context, {
                // The CMS shows the text as it is, so the country is named in Azerbaijani.
                residence: regionOptions('az').find((r) => r.code === values.residence)?.name,
                language: i18n.resolvedLanguage,
                sourcePage: window.location.pathname,
                clientRequestId: requestIdRef.current,
                documentIds: done.map((f) => f.id),
                uploadToken: uploadTokenRef.current,
            })).unwrap();
            setSentName(values.name.trim());
            setStatus('success');
        } catch (err) {
            const { kind, status: code, fieldErrors } = parseApiError(err);
            if (code === 400 && fieldErrors.documentIds) {
                // The documents expired (24 h) or belong to another inquiry: upload them again, then send once more.
                uploadTokenRef.current = null;
                requestIdRef.current = newClientRequestId();
                resendRef.current = true;
                setFiles((list) => list.map((f) => ({ ...f, state: 'queued', id: null, progress: 0 })));
                setFileError(t('inquiry.files.expired'));
                return;
            }
            const found = {};
            Object.entries(fieldErrors).forEach(([field, message]) => {
                const name = FORM_FIELD[field];
                if (name && name !== 'files') found[name] = serverFieldMessage(t, name, message);
            });
            if (code === 400 && Object.keys(found).length) {
                setErrors(found);
                setStatus('idle');
            } else {
                // 429: separate text; never resent automatically.
                setStatus(kind === API_ERROR_KIND.RATE_LIMIT ? 'rateLimit' : 'error');
            }
            focusAlert();
        }
    }, [files, values, context, i18n.resolvedLanguage, postContact, t]);

    // After the expired documents are uploaded again, the inquiry goes out once more by itself.
    useEffect(() => {
        if (!resendRef.current || uploading || isLoading) return;
        resendRef.current = false;
        setFileError('');
        send();
    }, [uploading, isLoading, send]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (isLoading || uploading) return;
        const found = validate();
        setErrors(found);
        if (Object.keys(found).length) {
            setStatus('idle');
            focusAlert();
            return;
        }
        await send();
    };

    const addFiles = (list) => {
        const incoming = Array.from(list || []);
        if (!incoming.length) return;
        let message = '';
        const accepted = incoming.filter((file) => {
            if (!FILE_TYPES.includes(file.type)) { message = t('inquiry.files.typeError'); return false; }
            if (file.size > FILE_SIZE_MAX) { message = t('inquiry.files.sizeError'); return false; }
            return true;
        });
        // Computed from the current list (not inside a setFiles updater, which React
        // may run later — the error message would be lost). The same file picked
        // twice is skipped.
        const known = new Set(files.map((f) => f.key));
        const fresh = accepted.filter((file) => !known.has(fileKey(file)) && known.add(fileKey(file)));
        const room = FILE_MAX - files.length;
        if (fresh.length > room) message = t('inquiry.files.countError', { count: FILE_MAX });
        const added = fresh.slice(0, Math.max(0, room)).map((file) => ({ key: fileKey(file), file, state: 'queued', progress: 0, id: null }));
        if (added.length) {
            changed();
            setFiles([...files, ...added]);
        }
        setFileError(message);
    };

    const removeFile = (entry) => {
        changed();
        if (entry.state === 'uploading') abortRef.current?.();
        // An uploaded file is deleted on the server too; a 404 (already gone) needs nothing more.
        if (entry.state === 'done' && entry.id && uploadTokenRef.current) {
            deleteDocument({ id: entry.id, uploadToken: uploadTokenRef.current });
        }
        setFiles((list) => list.filter((f) => f.key !== entry.key));
        fileInputRef.current?.focus();
    };

    const field = (name, label, control, { required = false, hint } = {}) => (
        <div className={`inq-field${errors[name] ? ' is-invalid' : ''}`}>
            <label className="inq-label" htmlFor={id(name)}>
                {label}
                {required && <span className="inq-required" aria-hidden="true">*</span>}
            </label>
            {control}
            {errors[name] ? (
                <p className="inq-message inq-message--error" id={id(`${name}-error`)}>
                    <AlertCircle size={14} strokeWidth={1.8} aria-hidden="true" />
                    {errors[name]}
                </p>
            ) : hint && <p className="inq-message">{hint}</p>}
        </div>
    );

    const select = (name, options, placeholder = t('inquiry.choose')) => (
        <span className="inq-control inq-control--select">
            <select {...bind(name)} required={name !== 'specialty'}>
                <option value="">{placeholder}</option>
                {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
        </span>
    );

    const prefilledExtra = ['clinic', 'sanatorium', 'service', 'step'].filter((k) => context[k]);

    return status === 'success' ? (
        <div className="inq__success" role="status">
            <span className="inq__success-icon" aria-hidden="true"><CheckCircle2 size={30} strokeWidth={1.75} /></span>
            <p className="inq__success-title">{t('inquiry.success.title')}</p>
            <p className="inq__success-body">{t('inquiry.success.body', { name: sentName })}</p>
            <button type="button" className="btn btn--primary" onClick={onDone}>{t('inquiry.close')}</button>
        </div>
    ) : (
        <form ref={formRef} className="inq__form" noValidate onSubmit={handleSubmit}>
            {status === 'error' || status === 'rateLimit' ? (
                <div className="inq-alert" ref={summaryRef} tabIndex={-1} role="alert">
                    <AlertCircle size={20} strokeWidth={1.8} aria-hidden="true" />
                    <div>
                        <p className="inq-alert__title">{t(status === 'rateLimit' ? 'inquiry.rateLimit.title' : 'inquiry.network.title')}</p>
                        <p className="inq-alert__body">
                            {t(status === 'rateLimit' ? 'inquiry.rateLimit.body' : 'inquiry.network.body')}{' '}
                            <a href={whatsapp} target="_blank" rel="noopener noreferrer">{t('inquiry.network.whatsapp')}</a>
                        </p>
                    </div>
                </div>
            ) : summary.length > 0 && (
                <div className="inq-alert" ref={summaryRef} tabIndex={-1} role="alert">
                    <AlertCircle size={20} strokeWidth={1.8} aria-hidden="true" />
                    <div>
                        <p className="inq-alert__title">{t('inquiry.errors.summary', { count: summary.length })}</p>
                        <ul className="inq-alert__list">
                            {summary.map((m) => <li key={m}>{m}</li>)}
                        </ul>
                    </div>
                </div>
            )}

            <div className="inq__group">
                <div className="inq__row">
                    {field('destination', t('inquiry.fields.destination'),
                        select('destination', destinations.map((c) => ({ value: c.key, label: t(`nav.${c.key}`) }))),
                        { required: true })}
                    {field('specialty', t('inquiry.fields.specialty'),
                        select('specialty', specialties.map((k) => ({ value: k, label: t(`specialties.${k}`) }))))}
                </div>
                {prefilledExtra.map((k) => (
                    <div key={k}>
                        {field(k, t(`inquiry.fields.${k}`),
                            <span className="inq-control"><input {...bind(k)} maxLength={120} /></span>)}
                    </div>
                ))}
                <p className="inq-message">{t('inquiry.prefillHint')}</p>
            </div>

            <div className="inq__row">
                {field('name', t('inquiry.fields.name'),
                    <span className="inq-control"><input {...bind('name')} autoComplete="given-name" maxLength={50} required /></span>,
                    { required: true })}
                {field('surname', t('inquiry.fields.surname'),
                    <span className="inq-control"><input {...bind('surname')} autoComplete="family-name" maxLength={50} required /></span>,
                    { required: true })}
            </div>

            <div className="inq__row">
                {field('phone', t('inquiry.fields.phone'),
                    <span className="inq-control">
                        <input {...bind('phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="+994" maxLength={20} dir="ltr" required />
                    </span>,
                    { required: true })}
                {field('email', t('inquiry.fields.email'),
                    <span className="inq-control">
                        <input {...bind('email')} type="email" inputMode="email" autoComplete="email" maxLength={100} spellCheck={false} dir="ltr"
                            required={values.contactMethod === 'email'} />
                    </span>,
                    values.contactMethod === 'email' ? { required: true } : { hint: t('inquiry.optional') })}
            </div>

            {field('residence', t('inquiry.fields.residence'),
                select('residence', regions.map((r) => ({ value: r.code, label: r.name }))),
                { required: true })}

            {field('message', t('inquiry.fields.message'),
                <span className="inq-control inq-control--area">
                    <textarea {...bind('message')} rows={4} maxLength={MESSAGE_MAX} required />
                </span>,
                { required: true, hint: `${values.message.length} / ${MESSAGE_MAX}` })}

            <div className="inq-field">
                <span className="inq-label" id={id('files-label')}>{t('inquiry.files.label')}</span>
                <label
                    className={`inq-upload${dragging ? ' is-dragging' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        className="inq-upload__input"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        multiple
                        aria-labelledby={id('files-label')}
                        aria-describedby={id('files-hint')}
                        onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
                    />
                    <Upload size={24} strokeWidth={1.5} aria-hidden="true" />
                    <span className="inq-upload__title">{t('inquiry.files.drop')}</span>
                    <span className="inq-upload__hint" id={id('files-hint')}>{t('inquiry.files.hint', { count: FILE_MAX })}</span>
                </label>
                {fileError && <p className="inq-message inq-message--error" role="alert">{fileError}</p>}
                {files.length > 0 && (
                    <ul className="inq-files">
                        {files.map((entry) => (
                            <li key={entry.key} className="inq-file" aria-busy={entry.state !== 'done' || undefined}>
                                <FileText size={18} strokeWidth={1.5} aria-hidden="true" />
                                <span className="inq-file__name">{entry.file.name}</span>
                                {/* While the file uploads, its size gives way to the progress. */}
                                <span className="inq-file__size">
                                    {entry.state === 'done' ? formatSize(entry.file.size) : `${entry.progress}%`}
                                </span>
                                <button
                                    type="button"
                                    className="inq-file__remove"
                                    aria-label={t('inquiry.files.remove', { name: entry.file.name })}
                                    onClick={() => removeFile(entry)}
                                >
                                    <X size={16} strokeWidth={1.75} aria-hidden="true" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <fieldset className="inq-field inq-methods">
                <legend className="inq-label">
                    {t('inquiry.fields.contactMethod')}
                    <span className="inq-required" aria-hidden="true">*</span>
                </legend>
                <div className="inq-methods__list">
                    {METHODS.map(({ key, icon: Icon }) => (
                        <label key={key} className="inq-radio">
                            <input
                                type="radio"
                                name="contactMethod"
                                value={key}
                                checked={values.contactMethod === key}
                                onChange={() => set('contactMethod', key)}
                            />
                            <span className="inq-radio__dot" aria-hidden="true" />
                            <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                            {t(`inquiry.methods.${key}`)}
                        </label>
                    ))}
                </div>
            </fieldset>

            <div className={`inq-field inq-consent${errors.consent ? ' is-invalid' : ''}`}>
                <label className="inq-check">
                    <input
                        type="checkbox"
                        id={id('consent')}
                        name="consent"
                        checked={values.consent}
                        onChange={(e) => set('consent', e.target.checked)}
                        aria-invalid={errors.consent ? true : undefined}
                        aria-describedby={errors.consent ? id('consent-error') : undefined}
                    />
                    <span className="inq-check__box" aria-hidden="true" />
                    {t('inquiry.consent')}
                </label>
                <Link to={privacyPath} className="inq-link" target="_blank">{t('footer.privacy')}</Link>
                {errors.consent && (
                    <p className="inq-message inq-message--error" id={id('consent-error')}>
                        <AlertCircle size={14} strokeWidth={1.8} aria-hidden="true" />
                        {errors.consent}
                    </p>
                )}
            </div>

            {/* Disabled until every picked document is uploaded. */}
            <button type="submit" className="btn btn--primary btn--block inq__submit" disabled={isLoading || uploading} aria-busy={isLoading || undefined}>
                {isLoading ? t('inquiry.sending') : status === 'error' || status === 'rateLimit' ? t('inquiry.retry') : t('inquiry.submit')}
            </button>
        </form>
    );
}

export default InquiryForm;
