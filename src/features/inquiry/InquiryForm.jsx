import './inquiry.scss';
import { useId, useMemo, useRef, useState } from 'react';
import { Link } from '../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { AlertCircle, CheckCircle2, ChevronDown, FileText, Mail, MessageCircle, Phone, Upload, X } from 'lucide-react';

import { usePostContactMutation } from '../../api/userApi.js';
import { COUNTRIES } from '../../config/countries.js';
import { specialtiesFor } from '../../config/specialties.js';
import { LEGAL_LINKS } from '../../config/navigation.js';
import { SOCIAL_LINKS } from '../../components/layout/contactInfo.js';
import { regionOptions } from './regions.js';
import { toContactPayload } from './submitInquiry.js';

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
const ORDER = ['destination', 'name', 'surname', 'phone', 'email', 'residence', 'message', 'consent'];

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
    const [files, setFiles] = useState([]);
    const [fileError, setFileError] = useState('');
    const [dragging, setDragging] = useState(false);
    const [errors, setErrors] = useState({});
    const [status, setStatus] = useState('idle'); // idle | error | success
    const [sentName, setSentName] = useState('');

    const regions = useMemo(() => regionOptions(i18n.resolvedLanguage), [i18n.resolvedLanguage]);
    const specialties = specialtiesFor(values.destination);

    const id = (name) => `${uid}-${name}`;

    const set = (name, value) => {
        setValues((v) => {
            const next = { ...v, [name]: value };
            // A specialty from another destination makes no sense: clear it.
            if (name === 'destination' && !specialtiesFor(value).includes(v.specialty)) next.specialty = '';
            return next;
        });
        if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
    };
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
        if (!values.residence) e.residence = t('inquiry.errors.residence');
        if (!values.message.trim()) e.message = t('inquiry.errors.message');
        if (!values.consent) e.consent = t('inquiry.errors.consent');
        return e;
    };

    // Unique messages in field order (name + surname share one message).
    const summary = [...new Set(ORDER.filter((f) => errors[f]).map((f) => errors[f]))];

    const handleSubmit = async (event) => {
        event.preventDefault();
        const found = validate();
        setErrors(found);
        if (Object.keys(found).length) {
            setStatus('idle');
            requestAnimationFrame(() => summaryRef.current?.focus());
            return;
        }
        try {
            await postContact(toContactPayload(values, {
                specialty: values.specialty ? t(`specialties.${values.specialty}`, { lng: 'az' }) : '',
                residence: regions.find((r) => r.code === values.residence)?.name,
            })).unwrap();
            setSentName(values.name.trim());
            setStatus('success');
        } catch {
            setStatus('error');
            requestAnimationFrame(() => summaryRef.current?.focus());
        }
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
        const fileKey = (file) => `${file.name}-${file.size}-${file.lastModified}`;
        const known = new Set(files.map(fileKey));
        const merged = [...files, ...accepted.filter((file) => !known.has(fileKey(file)) && known.add(fileKey(file)))];
        if (merged.length > FILE_MAX) message = t('inquiry.files.countError', { count: FILE_MAX });
        setFiles(merged.slice(0, FILE_MAX));
        setFileError(message);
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
            {status === 'error' ? (
                <div className="inq-alert" ref={summaryRef} tabIndex={-1} role="alert">
                    <AlertCircle size={20} strokeWidth={1.8} aria-hidden="true" />
                    <div>
                        <p className="inq-alert__title">{t('inquiry.network.title')}</p>
                        <p className="inq-alert__body">
                            {t('inquiry.network.body')}{' '}
                            <a href={SOCIAL_LINKS.whatsapp} target="_blank" rel="noopener noreferrer">{t('inquiry.network.whatsapp')}</a>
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
                        select('destination', COUNTRIES.map((c) => ({ value: c.key, label: t(`nav.${c.key}`) }))),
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
                        <input {...bind('email')} type="email" inputMode="email" autoComplete="email" maxLength={100} spellCheck={false} dir="ltr" />
                    </span>,
                    { hint: t('inquiry.optional') })}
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
                        {files.map((file, i) => (
                            <li key={`${file.name}-${file.size}-${file.lastModified}`} className="inq-file">
                                <FileText size={18} strokeWidth={1.5} aria-hidden="true" />
                                <span className="inq-file__name">{file.name}</span>
                                <span className="inq-file__size">{formatSize(file.size)}</span>
                                <button
                                    type="button"
                                    className="inq-file__remove"
                                    aria-label={t('inquiry.files.remove', { name: file.name })}
                                    onClick={() => {
                                        setFiles((list) => list.filter((_, j) => j !== i));
                                        fileInputRef.current?.focus();
                                    }}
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

            <button type="submit" className="btn btn--primary btn--block inq__submit" disabled={isLoading} aria-busy={isLoading || undefined}>
                {isLoading ? t('inquiry.sending') : status === 'error' ? t('inquiry.retry') : t('inquiry.submit')}
            </button>
        </form>
    );
}

export default InquiryForm;
