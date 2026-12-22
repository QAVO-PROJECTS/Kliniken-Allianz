import { useRef, useState } from "react";

/**
 * Pointer drag (mouse and touch) for a vertical list. Rows carry
 * `data-sort-item`; the handle gets `handleProps(index)`. While dragging,
 * `onMove(from, to)` fires each time the pointer crosses a row's middle.
 * ↑ / ↓ on a focused handle move the row by one: the keyboard alternative.
 */
export function useSortable(onMove, { disabled = false } = {}) {
    const [dragging, setDragging] = useState(null);
    const current = useRef(null);

    const handleProps = (index) => ({
        onPointerDown: (e) => {
            if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            current.current = index;
            setDragging(index);
        },
        onPointerMove: (e) => {
            if (current.current === null) return;
            const container = e.currentTarget.closest("[data-sort-list]");
            const rows = [...container.querySelectorAll(":scope [data-sort-item]")];
            const target = rows.findIndex((row) => {
                const r = row.getBoundingClientRect();
                return e.clientY >= r.top && e.clientY <= r.bottom;
            });
            if (target === -1 || target === current.current) return;
            const r = rows[target].getBoundingClientRect();
            const pastMiddle = target > current.current ? e.clientY > r.top + r.height / 2 : e.clientY < r.top + r.height / 2;
            if (!pastMiddle) return;
            onMove(current.current, target);
            current.current = target;
            setDragging(target);
        },
        onPointerUp: () => { current.current = null; setDragging(null); },
        onPointerCancel: () => { current.current = null; setDragging(null); },
        onKeyDown: (e) => {
            if (disabled) return;
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                e.preventDefault();
                const to = index + (e.key === "ArrowUp" ? -1 : 1);
                onMove(index, to);
                // The row re-renders at its new place; keep the focus on its handle.
                const list = e.currentTarget.closest("[data-sort-list]");
                requestAnimationFrame(() => list?.querySelectorAll(":scope [data-sort-handle]")[to]?.focus());
            }
        },
        "data-sort-handle": "",
    });

    return { dragging, handleProps };
}

/** Immutable move inside an array; out-of-range targets are ignored. */
export const moveItem = (list, from, to) => {
    if (to < 0 || to >= list.length || from === to) return list;
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
};
