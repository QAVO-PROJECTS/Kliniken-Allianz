import './ds.scss';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

/** Figma "Arrow Dot": 28px soft-blue circle with an arrow (→ or ↗), mirrored in RTL. */
function ArrowDot({ direction = 'right', tone = 'soft' }) {
    const Icon = direction === 'up-right' ? ArrowUpRight : ArrowRight;
    return (
        <span className={`ds-arrow-dot ds-arrow-dot--${tone}`} aria-hidden="true">
            <Icon className="flip-rtl" size={16} strokeWidth={1.75} />
        </span>
    );
}

export default ArrowDot;
