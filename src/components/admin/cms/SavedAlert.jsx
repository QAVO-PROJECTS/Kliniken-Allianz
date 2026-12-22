import { useEffect, useRef } from "react";
import { CheckCircleIcon } from "../CmsIcons.jsx";

/** Green "Yadda saxlanıldı" alert; takes focus so screen readers announce it. */
function SavedAlert({ text }) {
    const ref = useRef(null);
    useEffect(() => { ref.current?.focus(); }, [text]);
    if (!text) return null;
    return (
        <div className="cms-alert cms-alert--success" role="status" tabIndex={-1} ref={ref}>
            <CheckCircleIcon size={18} />
            <div>
                <strong>Yadda saxlanıldı</strong>
                <p>{text}</p>
            </div>
        </div>
    );
}

export default SavedAlert;
