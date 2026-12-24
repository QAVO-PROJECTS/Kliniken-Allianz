import { statusLabel } from "./inquiryModel.js";

/** Figma "Status Badge": dot + label, one colour per status. */
function StatusBadge({ status }) {
    if (!status) return <span className="cms-missing" title="Status məlumatı yoxdur">—</span>;
    return (
        <span className={`cms-status cms-status--${status}`}>
            <span className="cms-status__dot" aria-hidden="true" />
            {statusLabel(status)}
        </span>
    );
}

export default StatusBadge;
