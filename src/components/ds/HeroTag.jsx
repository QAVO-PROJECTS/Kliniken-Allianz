import './ds.scss';

/** Figma "Hero Tag": ringed dot + small label. tone: light | dark (on navy). */
function HeroTag({ children, tone = 'light' }) {
    return (
        <span className={`ds-hero-tag ds-hero-tag--${tone}`}>
            <span className="ds-hero-tag__dot" aria-hidden="true" />
            {children}
        </span>
    );
}

export default HeroTag;
