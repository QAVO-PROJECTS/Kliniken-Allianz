import './ds.scss';

/** Figma "Dot Chip": white pill with a navy dot, used over photos. */
function DotChip({ children }) {
    return (
        <span className="ds-dot-chip">
            <span className="ds-dot-chip__dot" aria-hidden="true" />
            {children}
        </span>
    );
}

export default DotChip;
