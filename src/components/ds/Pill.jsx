import './ds.scss';

/** Figma "Pill": 32px uppercase label. tone: soft (blue) | white. */
function Pill({ children, tone = 'soft' }) {
    return <span className={`ds-pill ds-pill--${tone}`}>{children}</span>;
}

export default Pill;
