import './ds.scss';
import { useRef } from 'react';
import { Search, X } from 'lucide-react';

/**
 * Figma "Search Field": 48px pill with a magnifier, the value and a clear
 * button (shown once there is text). Filters as you type; Escape clears.
 */
function SearchField({ value, onChange, label, placeholder, clearLabel, disabled = false, className = '' }) {
    const inputRef = useRef(null);
    const clear = () => {
        onChange('');
        inputRef.current?.focus();
    };
    return (
        <div className={`ds-search${value ? ' has-value' : ''}${disabled ? ' is-disabled' : ''} ${className}`}>
            <Search size={22} strokeWidth={1.5} aria-hidden="true" />
            <input
                ref={inputRef}
                type="search"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape' && value) { e.preventDefault(); clear(); } }}
                aria-label={label}
                placeholder={placeholder}
                disabled={disabled}
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="search"
            />
            {value && !disabled && (
                <button type="button" className="ds-search__clear" onClick={clear} aria-label={clearLabel}>
                    <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
            )}
        </div>
    );
}

export default SearchField;
