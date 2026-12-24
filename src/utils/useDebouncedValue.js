import { useEffect, useState } from 'react';

/** `value`, once it has stayed the same for `delay` ms (for search requests while typing). */
export function useDebouncedValue(value, delay = 300) {
    const [settled, setSettled] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setSettled(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return settled;
}

export default useDebouncedValue;
