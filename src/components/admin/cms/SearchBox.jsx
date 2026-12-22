import { useEffect, useState } from "react";
import { CloseIcon, SearchIcon } from "../CmsIcons.jsx";

/** Figma "Table Search": debounced, with a clear button. */
function SearchBox({ value, onChange, placeholder, label = "Axtar" }) {
    const [text, setText] = useState(value);
    useEffect(() => { setText(value); }, [value]);
    // Short debounce so the URL is not rewritten on every key.
    useEffect(() => {
        if (text === value) return undefined;
        const t = setTimeout(() => onChange(text.trim() ? text : ""), 250);
        return () => clearTimeout(t);
    }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <div className="cms-search" role="search">
            <SearchIcon size={16} />
            <input
                type="search"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={placeholder}
                aria-label={label}
                autoComplete="off"
                spellCheck={false}
            />
            {text && (
                <button type="button" onClick={() => { setText(""); onChange(""); }} aria-label="Axtarışı təmizlə">
                    <CloseIcon size={12} />
                </button>
            )}
        </div>
    );
}

export default SearchBox;
