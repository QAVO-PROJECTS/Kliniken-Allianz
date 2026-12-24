import { useSyncExternalStore } from 'react';

// Masonry column count from the layout breakpoints: 3 from 1200, 2 from 768,
// otherwise 1. SSR-safe: the server snapshot is the desktop count.
const QUERIES = [['(min-width: 1200px)', 3], ['(min-width: 768px)', 2]];

const subscribe = (onChange) => {
    const lists = QUERIES.map(([q]) => window.matchMedia(q));
    lists.forEach((l) => l.addEventListener('change', onChange));
    return () => lists.forEach((l) => l.removeEventListener('change', onChange));
};
const getColumns = () => QUERIES.find(([q]) => window.matchMedia(q).matches)?.[1] ?? 1;

export function useColumnCount() {
    return useSyncExternalStore(subscribe, getColumns, () => 3);
}

/** Splits items into n columns, item i going to column i % n (Figma's placement). */
export function toColumns(items, n) {
    const cols = Array.from({ length: n }, () => []);
    items.forEach((item, i) => cols[i % n].push(item));
    return cols;
}
