import { NextIcon, PrevIcon } from "../CmsIcons.jsx";

/** 1 2 3 … 9 style page list around the current page. */
const pageList = (page, total) => {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const start = Math.max(2, Math.min(page - 1, total - 4));
    const end = Math.min(total - 1, Math.max(page + 1, 5));
    return [1, ...(start > 2 ? ["…"] : []), ...Array.from({ length: end - start + 1 }, (_, i) => start + i), ...(end < total - 1 ? ["…"] : []), total];
};

/** Figma "Pagination": summary + pages; `compact` (mobile) shows "Səhifə 1 / 8" and the arrows only. */
function Pagination({ page, pageCount, summary, onPage, compact = false }) {
    return (
        <div className="cms-pager">
            <p className="cms-pager__summary">{compact ? `Səhifə ${page} / ${pageCount}` : summary}</p>
            <nav className="cms-pager__pages" aria-label="Səhifələmə">
                <button type="button" className="cms-pager__arrow" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Əvvəlki səhifə">
                    <PrevIcon />
                </button>
                {!compact && pageList(page, pageCount).map((p, i) =>
                    p === "…" ? (
                        <span key={`gap-${i}`} className="cms-pager__page" aria-hidden="true">…</span>
                    ) : (
                        <button
                            key={p}
                            type="button"
                            className={`cms-pager__page${p === page ? " is-current" : ""}`}
                            aria-current={p === page ? "page" : undefined}
                            aria-label={`Səhifə ${p}`}
                            onClick={() => onPage(p)}
                        >
                            {p}
                        </button>
                    ),
                )}
                <button type="button" className="cms-pager__arrow" onClick={() => onPage(page + 1)} disabled={page >= pageCount} aria-label="Növbəti səhifə">
                    <NextIcon />
                </button>
            </nav>
        </div>
    );
}

export default Pagination;
