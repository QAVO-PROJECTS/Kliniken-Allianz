import './ds.scss';

/** 44px round outlined icon button (carousel / journey controls). */
function RoundButton({ label, children, className = '', ...rest }) {
    return (
        <button type="button" className={`ds-round-btn ${className}`} aria-label={label} {...rest}>
            {children}
        </button>
    );
}

export default RoundButton;
