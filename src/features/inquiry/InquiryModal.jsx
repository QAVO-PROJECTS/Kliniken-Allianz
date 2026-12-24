import './inquiry.scss';
import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

import InquiryForm from './InquiryForm.jsx';

/**
 * "Konsultasiya üçün müraciət" modal around the shared InquiryForm.
 * A native <dialog>: focus stays inside, Escape and the backdrop close it,
 * the page behind is inert. Desktop / tablet: 640px modal; mobile: full-screen sheet.
 */
function InquiryModal({ context, onClose }) {
    const { t } = useTranslation();
    const uid = useId();
    const dialogRef = useRef(null);
    // Close on a backdrop click only when the press also started on the backdrop:
    // dragging a text selection out of the panel must not close (and wipe) the form.
    const downOnBackdrop = useRef(false);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return undefined;
        const opener = document.activeElement;
        dialog.showModal();
        document.documentElement.classList.add('inq-open');
        return () => {
            document.documentElement.classList.remove('inq-open');
            if (opener instanceof HTMLElement) opener.focus();
        };
    }, []);

    return (
        <dialog
            ref={dialogRef}
            className="inq"
            aria-labelledby={`${uid}-title`}
            aria-describedby={`${uid}-subtitle`}
            onCancel={(e) => { e.preventDefault(); onClose(); }}
            onPointerDown={(e) => { downOnBackdrop.current = e.target === dialogRef.current; }}
            onClick={(e) => { if (e.target === dialogRef.current && downOnBackdrop.current) onClose(); }}
        >
            <div className="inq__panel">
                <div className="inq__head">
                    <div className="inq__titles">
                        <h2 id={`${uid}-title`} className="inq__title">{t('inquiry.title')}</h2>
                        <p id={`${uid}-subtitle`} className="inq__subtitle">{t('inquiry.subtitle')}</p>
                    </div>
                    <button type="button" className="inq__close" onClick={onClose} aria-label={t('inquiry.close')}>
                        <X size={18} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                </div>

                <InquiryForm context={context} onDone={onClose} />
            </div>
        </dialog>
    );
}

export default InquiryModal;
