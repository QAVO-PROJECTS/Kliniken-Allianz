import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    ChevronDownIcon, ChevronRightIcon, CloseIcon, FilterIcon, SearchIcon, SortIcon,
} from "../../../components/admin/CmsIcons.jsx";
import FilterSelect from "../../../components/admin/cms/FilterSelect.jsx";
import Pagination from "../../../components/admin/cms/Pagination.jsx";
import SearchBox from "../../../components/admin/cms/SearchBox.jsx";
import StatusBadge from "./StatusBadge.jsx";
import { DATE_RANGES, STATUSES, formatDateTime, useInquiries } from "./inquiryModel.js";
import "./inquiries.scss";

const MOBILE = "(max-width: 767.98px)";
const useMedia = (query) => useSyncExternalStore(
    (cb) => { const m = window.matchMedia(query); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(query).matches,
);

const LIST_KEYS = ["status", "country", "specialty", "source", "lang"];
const DAY = 86400000;

const uniqueOptions = (items, key, label = (v) => v) =>
    [...new Set(items.map((i) => i[key]).filter(Boolean))]
        .sort((a, b) => String(a).localeCompare(String(b), "az"))
        .map((value) => ({ value, label: label(value) }));

/** Figma "CMS — Müraciətlər · Siyahı" (206:26653 · tablet 207:62229 · mobile 207:62577). */
function InquiryList() {
    const { inquiries, isLoading, isError, refetch } = useInquiries();
    const [params, setParams] = useSearchParams();
    const isMobile = useMedia(MOBILE);
    const [sheetOpen, setSheetOpen] = useState(false);
    const filtersButtonRef = useRef(null);

    // The design opens on the last 30 days; without dates in the API that would hide everything.
    const hasDates = inquiries.some((i) => i.date);
    const defaultDate = hasDates ? "30" : "all";

    const filters = {
        ...Object.fromEntries(LIST_KEYS.map((k) => [k, params.get(k) ? params.get(k).split(",") : []])),
        date: params.get("date") ?? defaultDate,
        q: params.get("q") ?? "",
        sort: params.get("sort") === "asc" ? "asc" : "desc",
    };
    const pageSize = isMobile ? 6 : 10;

    const update = (changes, { keepPage = false } = {}) => {
        setParams((prev) => {
            const next = new URLSearchParams(prev);
            for (const [key, value] of Object.entries(changes)) {
                const v = Array.isArray(value) ? value.join(",") : value;
                if (!v || (key === "date" && v === defaultDate) || (key === "sort" && v === "desc")) next.delete(key);
                else next.set(key, v);
            }
            if (!keepPage) next.delete("page");
            return next;
        }, { replace: true });
    };
    const resetAll = () => setParams({}, { replace: true });

    const options = useMemo(() => ({
        status: STATUSES,
        country: uniqueOptions(inquiries, "country"),
        specialty: uniqueOptions(inquiries, "specialty"),
        source: uniqueOptions(inquiries, "source"),
        lang: uniqueOptions(inquiries, "language", (v) => v.toUpperCase()),
    }), [inquiries]);

    const filtered = useMemo(() => {
        const q = filters.q.trim().toLowerCase();
        const since = filters.date === "all" ? null : Date.now() - Number(filters.date) * DAY;
        const list = inquiries.filter((i) =>
            (!filters.status.length || filters.status.includes(i.status)) &&
            (!filters.country.length || filters.country.includes(i.country)) &&
            (!filters.specialty.length || filters.specialty.includes(i.specialty)) &&
            (!filters.source.length || filters.source.includes(i.source)) &&
            (!filters.lang.length || filters.lang.includes(i.language)) &&
            (!since || (i.date && i.date.getTime() >= since)) &&
            (!q || [i.number, i.source, i.name, i.email, i.phone].some((v) => v.toLowerCase().includes(q))));
        return filters.sort === "asc" ? [...list].reverse() : list;
    }, [inquiries, params.toString(), defaultDate]); // eslint-disable-line react-hooks/exhaustive-deps

    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    const page = Math.min(pageCount, Math.max(1, Number(params.get("page")) || 1));
    const rows = filtered.slice((page - 1) * pageSize, page * pageSize);
    const goPage = (p) => {
        update({ page: p > 1 ? String(p) : "" }, { keepPage: true });
        window.scrollTo({ top: 0 });
    };

    const chips = [
        ...LIST_KEYS.flatMap((key) => filters[key].map((value) => ({
            key, value,
            text: `${FILTER_LABELS[key]}: ${options[key].find((o) => o.value === value)?.label ?? value}`,
        }))),
        ...(filters.date !== defaultDate ? [{ key: "date", value: filters.date, text: `Tarix: ${DATE_RANGES.find((d) => d.value === filters.date)?.label}` }] : []),
    ];
    const anyFilter = chips.length > 0 || filters.q;

    const subtitle = isLoading ? "Yüklənir…" : `${filtered.length} müraciət${anyFilter ? " · filtr tətbiq olunub" : ""}`;
    const summary = filtered.length
        ? `${(page - 1) * pageSize + 1}–${(page - 1) * pageSize + rows.length} / ${filtered.length} müraciət`
        : "";

    return (
        <div className="cms-inq">
            <title>Müraciətlər | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Müraciətlər</h1>
                    <p aria-live="polite">{subtitle}</p>
                </div>
                <SearchBox value={filters.q} onChange={(q) => update({ q })} placeholder="Nömrə və ya mənbə üzrə axtar" label="Müraciət axtar" />
            </div>

            {isMobile ? (
                <div className="cms-inq__mobile-tools">
                    <button
                        ref={filtersButtonRef}
                        type="button"
                        className={`cms-btn cms-btn--outline${chips.length ? " is-active" : ""}`}
                        onClick={() => setSheetOpen(true)}
                        aria-haspopup="dialog"
                    >
                        <FilterIcon size={20} />
                        Filtrlər{chips.length ? ` (${chips.length})` : ""}
                    </button>
                </div>
            ) : (
                <section className="cms-card cms-filters" aria-label="Filtrlər">
                    <div className="cms-filters__row">
                        <span className="cms-filters__title"><FilterIcon size={16} />Filtrlər</span>
                        <FilterSelect label="Status" options={options.status} value={filters.status} onChange={(v) => update({ status: v })} />
                        <FilterSelect
                            label="Tarix"
                            options={DATE_RANGES}
                            multiple={false}
                            value={[filters.date]}
                            defaultValue={[defaultDate]}
                            onChange={(v) => update({ date: v[0] ?? defaultDate })}
                        />
                        <FilterSelect label="Ölkə" options={options.country} value={filters.country} onChange={(v) => update({ country: v })} />
                        <FilterSelect label="İxtisas" options={options.specialty} value={filters.specialty} onChange={(v) => update({ specialty: v })} />
                        <FilterSelect label="Mənbə səhifə" options={options.source} value={filters.source} onChange={(v) => update({ source: v })} />
                        <FilterSelect label="Dil" options={options.lang} value={filters.lang} onChange={(v) => update({ lang: v })} />
                    </div>
                    {chips.length > 0 && (
                        <ul className="cms-chips" aria-label="Tətbiq olunmuş filtrlər">
                            {chips.map((chip) => (
                                <li key={`${chip.key}-${chip.value}`}>
                                    <button
                                        type="button"
                                        className="cms-chip"
                                        aria-label={`${chip.text} filtrini sil`}
                                        onClick={() => update({ [chip.key]: chip.key === "date" ? defaultDate : filters[chip.key].filter((v) => v !== chip.value) })}
                                    >
                                        {chip.text}
                                        <CloseIcon size={12} />
                                    </button>
                                </li>
                            ))}
                            <li><button type="button" className="cms-text-btn" onClick={resetAll}>Filtri sıfırla</button></li>
                        </ul>
                    )}
                </section>
            )}

            {isError ? (
                <div className="cms-card cms-empty">
                    <h2>Müraciətləri yükləmək alınmadı</h2>
                    <p>Bağlantını yoxlayın və yenidən cəhd edin.</p>
                    <button type="button" className="cms-btn cms-btn--outline" onClick={refetch}>Yenidən yüklə</button>
                </div>
            ) : isMobile ? (
                <MobileList rows={rows} loading={isLoading} empty={!isLoading && !filtered.length} anyFilter={anyFilter} onReset={resetAll} />
            ) : (
                <div className="cms-card cms-table-card">
                    <table className="cms-table">
                        <caption className="visually-hidden">Müraciətlər</caption>
                        <thead>
                            <tr>
                                <th scope="col" className="cms-col-id">Müraciət</th>
                                <th scope="col" aria-sort={filters.sort === "asc" ? "ascending" : "descending"}>
                                    <button type="button" className="cms-sort-btn" onClick={() => update({ sort: filters.sort === "asc" ? "desc" : "asc" })}>
                                        Tarix <SortIcon size={14} />
                                        <span className="visually-hidden">{filters.sort === "asc" ? ", köhnədən yeniyə" : ", yenidən köhnəyə"}</span>
                                    </button>
                                </th>
                                <th scope="col">Ölkə</th>
                                <th scope="col">İxtisas</th>
                                <th scope="col" className="cms-col-source">Mənbə səhifə</th>
                                <th scope="col" className="cms-col-lang">Dil</th>
                                <th scope="col">Status</th>
                                <th scope="col" className="cms-col-action"><span className="visually-hidden">Keçid</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading && Array.from({ length: 6 }, (_, i) => (
                                <tr key={`sk-${i}`} className="cms-table__skeleton" aria-hidden="true">
                                    <td colSpan={8}><span /></td>
                                </tr>
                            ))}
                            {rows.map((item) => (
                                <tr key={item.id}>
                                    <td className="cms-col-id"><strong>{item.number}</strong></td>
                                    <td className="is-nowrap">{formatDateTime(item.date) || <Missing />}</td>
                                    <td>{item.country || <Missing />}</td>
                                    <td><span className="cms-ellipsis" title={item.specialty}>{item.specialty || <Missing />}</span></td>
                                    <td className="cms-col-source is-muted"><span className="cms-ellipsis" title={item.source}>{item.source || <Missing />}</span></td>
                                    <td className="cms-col-lang is-muted">{item.language.toUpperCase() || <Missing />}</td>
                                    <td><StatusBadge status={item.status} /></td>
                                    <td className="cms-col-action">
                                        <Link to={`/admin/inquiries/${encodeURIComponent(item.id)}`} className="cms-more" aria-label={`${item.number} müraciətinə bax`}>
                                            <span className="cms-more__text">Bax</span>
                                            <ChevronRightIcon size={16} />
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {!isLoading && !filtered.length && <EmptyState anyFilter={anyFilter} onReset={resetAll} />}
                    {filtered.length > 0 && (
                        <div className="cms-table-card__foot">
                            <Pagination page={page} pageCount={pageCount} summary={summary} onPage={goPage} />
                        </div>
                    )}
                </div>
            )}

            {isMobile && filtered.length > 0 && (
                <Pagination compact page={page} pageCount={pageCount} summary={summary} onPage={goPage} />
            )}

            {isMobile && sheetOpen && (
                <FilterSheet
                    filters={filters}
                    options={options}
                    defaultDate={defaultDate}
                    onApply={(values) => update(values)}
                    onReset={resetAll}
                    onClose={() => { setSheetOpen(false); requestAnimationFrame(() => filtersButtonRef.current?.focus()); }}
                />
            )}
        </div>
    );
}

const FILTER_LABELS = { status: "Status", country: "Ölkə", specialty: "İxtisas", source: "Mənbə", lang: "Dil" };

const Missing = () => <span className="cms-missing" aria-label="məlumat yoxdur">—</span>;

function EmptyState({ anyFilter, onReset }) {
    return (
        <div className="cms-empty">
            <span className="cms-empty__icon" aria-hidden="true"><SearchIcon size={24} /></span>
            <h2>{anyFilter ? "Nəticə tapılmadı" : "Hələ müraciət yoxdur"}</h2>
            <p>{anyFilter ? "Axtarışa və filtrlərə uyğun müraciət yoxdur." : "Saytdan göndərilən müraciətlər burada görünəcək."}</p>
            {anyFilter && <button type="button" className="cms-btn cms-btn--outline" onClick={onReset}>Filtri sıfırla</button>}
        </div>
    );
}

/** Figma "Inquiry List Card" list (mobile). */
function MobileList({ rows, loading, empty, anyFilter, onReset }) {
    if (loading) return <div className="cms-inq__cards" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="cms-card cms-inq-card is-skeleton" />)}</div>;
    if (empty) return <div className="cms-card"><EmptyState anyFilter={anyFilter} onReset={onReset} /></div>;
    return (
        <ul className="cms-inq__cards">
            {rows.map((item) => (
                <li key={item.id}>
                    <Link to={`/admin/inquiries/${encodeURIComponent(item.id)}`} className="cms-card cms-inq-card">
                        <span className="cms-inq-card__top">
                            <strong>{item.number}</strong>
                            <StatusBadge status={item.status} />
                        </span>
                        <span className="cms-inq-card__title">{item.specialty || item.name || "Müraciət"}</span>
                        <span className="cms-inq-card__meta">
                            {[item.country, item.language.toUpperCase(), formatDateTime(item.date)].filter(Boolean).join(" · ") || "—"}
                        </span>
                        <span className="cms-inq-card__source">
                            <span>{item.source}</span>
                            <ChevronRightIcon size={16} />
                        </span>
                    </Link>
                </li>
            ))}
        </ul>
    );
}

/** Figma "Filtrlər paneli" (207:62722): bottom sheet; changes apply with "Tətbiq et". */
function FilterSheet({ filters, options, defaultDate, onApply, onReset, onClose }) {
    const [draft, setDraft] = useState({
        status: filters.status[0] ?? "", date: filters.date, country: filters.country[0] ?? "",
        specialty: filters.specialty[0] ?? "", source: filters.source[0] ?? "", lang: filters.lang[0] ?? "",
    });
    const sheetRef = useRef(null);

    useEffect(() => {
        const sheet = sheetRef.current;
        sheet.querySelector("button")?.focus();
        const onKey = (e) => {
            if (e.key === "Escape") onClose();
            if (e.key !== "Tab") return;
            const items = [...sheet.querySelectorAll("button, select")];
            if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); items.at(-1).focus(); }
            else if (!e.shiftKey && document.activeElement === items.at(-1)) { e.preventDefault(); items[0].focus(); }
        };
        document.addEventListener("keydown", onKey);
        document.documentElement.classList.add("cms-menu-open");
        return () => {
            document.removeEventListener("keydown", onKey);
            document.documentElement.classList.remove("cms-menu-open");
        };
    }, [onClose]);

    const rows = [
        ["status", "Status", options.status],
        ["date", "Tarix", DATE_RANGES],
        ["country", "Ölkə", options.country],
        ["specialty", "İxtisas", options.specialty],
        ["source", "Mənbə səhifə", options.source],
        ["lang", "Dil", options.lang],
    ];

    return (
        <>
            <div className="cms-backdrop" onClick={onClose} aria-hidden="true" />
            <div className="cms-sheet" role="dialog" aria-modal="true" aria-labelledby="cms-sheet-title" ref={sheetRef}>
                <div className="cms-sheet__head">
                    <h2 id="cms-sheet-title">Filtrlər</h2>
                    <button type="button" className="cms-round cms-round--sm" onClick={onClose} aria-label="Filtrləri bağla">
                        <CloseIcon size={16} />
                    </button>
                </div>
                <div className="cms-sheet__body">
                    {rows.map(([key, label, list]) => (
                        <label key={key} className={`cms-select-row${draft[key] && draft[key] !== (key === "date" ? defaultDate : "") ? " is-active" : ""}`}>
                            <span>{label}</span>
                            <select value={draft[key]} onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}>
                                {key !== "date" && <option value="">Hamısı</option>}
                                {list.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                            <ChevronDownIcon size={16} />
                        </label>
                    ))}
                </div>
                <div className="cms-sheet__foot">
                    <button type="button" className="cms-text-btn" onClick={() => { onReset(); onClose(); }}>Filtri sıfırla</button>
                    <button
                        type="button"
                        className="cms-btn cms-btn--primary"
                        onClick={() => {
                            onApply({
                                status: draft.status ? [draft.status] : [], date: draft.date,
                                country: draft.country ? [draft.country] : [], specialty: draft.specialty ? [draft.specialty] : [],
                                source: draft.source ? [draft.source] : [], lang: draft.lang ? [draft.lang] : [],
                            });
                            onClose();
                        }}
                    >
                        Tətbiq et
                    </button>
                </div>
            </div>
        </>
    );
}

export default InquiryList;
