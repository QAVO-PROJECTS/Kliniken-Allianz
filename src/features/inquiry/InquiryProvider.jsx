import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from '../../i18n/routing.jsx';

import { INQUIRY_PARAMS, InquiryContext } from './inquiryContext.js';
import InquiryModal from './InquiryModal.jsx';

/**
 * Holds the inquiry modal for the public site. Any component opens it with
 * `useInquiry().openInquiry({ destination, specialty, clinic, … })`.
 * A link with `?inquiry=1&destination=…` opens it too (ads, WhatsApp, e-mails);
 * the params are removed from the URL once read.
 */
function InquiryProvider({ children }) {
    const [request, setRequest] = useState(null); // { context, key } while open
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { hash } = useLocation();

    const openInquiry = useCallback((context = {}) => {
        setRequest({ context, key: Date.now() });
    }, []);
    const close = useCallback(() => setRequest(null), []);

    useEffect(() => {
        if (!searchParams.has('inquiry')) return;
        const context = {};
        INQUIRY_PARAMS.slice(1).forEach((name) => {
            const value = searchParams.get(name);
            if (value) context[name] = value;
        });
        openInquiry(context);
        const rest = new URLSearchParams(searchParams);
        INQUIRY_PARAMS.forEach((name) => rest.delete(name));
        // Keep the #anchor (setSearchParams would drop it and ScrollToTop would jump to the top).
        const search = rest.toString();
        navigate({ search: search ? `?${search}` : '', hash }, { replace: true });
    }, [searchParams, navigate, hash, openInquiry]);

    const value = useMemo(() => ({ openInquiry }), [openInquiry]);

    return (
        <InquiryContext.Provider value={value}>
            {children}
            {request && <InquiryModal key={request.key} context={request.context} onClose={close} />}
        </InquiryContext.Provider>
    );
}

export default InquiryProvider;
