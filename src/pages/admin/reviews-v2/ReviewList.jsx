import { useEffect, useMemo } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
    useCountCustomerViewsQuery, useGetAllCountriesQuery, useGetAllToursQuery, useGetCustomerViewsByPagingQuery,
} from "../../../api/userApi.js";
import FilterSelect from "../../../components/admin/cms/FilterSelect.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import Pagination from "../../../components/admin/cms/Pagination.jsx";
import { PublishBadge, STATUS } from "../../../components/admin/cms/Publish.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import SearchBox from "../../../components/admin/cms/SearchBox.jsx";
import { ChevronRightIcon, PenIcon, PlusIcon, SearchIcon } from "../../../components/admin/CmsIcons.jsx";
import { pad2 } from "../countries/catalogModel.js";
import { TOUR_COUNTRY, TYPE, TYPE_LABEL, orderedSpecialties, splitDirection, toRow } from "./reviewModel.js";
import "../clinics/clinics.scss";
import "../../../components/ds/ds.scss";
import "../extras/extras.scss";

const PAGE_SIZE = 10;
const TYPE_OPTIONS = [TYPE.TEXT, TYPE.VIDEO].map((t) => ({ value: t, label: TYPE_LABEL[t] }));
const STATUS_OPTIONS = [
    { value: STATUS.PUBLISHED, label: "Dərc olunub" },
    { value: STATUS.DRAFT, label: "Qaralama" },
    { value: STATUS.DEACTIVATED, label: "Deaktiv" },
];
const bySortOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);

/**
 * Figma "CMS — Rəylər · Siyahı" (241:48187 · filter 241:48735 · tablet 241:49574 · mobile 241:50067).
 * The API searches, filters and pages; the tab counts come from count-customer-views (byType)
 * with the same filters. Every filter is single-choice: the API takes one value each.
 */
function ReviewList() {
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();
    const q = params.get("q") ?? "";
    const country = params.get("country") ?? "";
    const direction = params.get("direction") ?? "";
    const type = params.get("type") ?? "";
    const status = params.get("status") ?? "";
    const page = Math.max(1, Number(params.get("page")) || 1);

    // Specialties go by key ("s:cardiology"): with a country the API narrows it to that country.
    const { specialtyId, tourId } = splitDirection(direction);
    const filters = {
        ...(q.trim() ? { search: q.trim() } : {}),
        ...(country ? { countryId: country } : {}),
        ...(specialtyId ? { specialtyId } : {}),
        ...(tourId ? { tourId } : {}),
        ...(status ? { status } : {}),
    };
    const anyFilter = Object.keys(filters).length > 0;
    const { data, isLoading, isFetching, isError, refetch } = useGetCustomerViewsByPagingQuery({
        page, pageSize: PAGE_SIZE, ...filters, ...(type ? { type } : {}),
    });
    // Tabs: the counts under the other filters (the API ignores `type` here). Head: all reviews.
    const { data: countData } = useCountCustomerViewsQuery(filters);
    const { data: allCount } = useCountCustomerViewsQuery({}, { skip: !anyFilter });
    const { data: countryData } = useGetAllCountriesQuery({ includeSpecialties: true });
    const { data: tourData } = useGetAllToursQuery({ status: STATUS.PUBLISHED }, { skip: Boolean(country) && country !== TOUR_COUNTRY });

    const rows = useMemo(() => (Array.isArray(data?.data) ? data.data.map(toRow) : []), [data]);
    const found = data?.totalCount ?? rows.length;
    const pageCount = Math.max(1, Math.ceil(found / PAGE_SIZE));
    const total = anyFilter ? allCount?.data ?? null : countData?.data ?? null;
    const byType = countData?.byType;

    const countries = useMemo(() => [...(countryData?.data ?? [])].sort(bySortOrder), [countryData]);
    const directionOptions = useMemo(() => {
        const pool = country ? countries.filter((c) => c.key === country) : countries;
        const seen = new Map();
        pool.forEach((c) => orderedSpecialties(c).forEach((s) => {
            if (!seen.has(s.key)) seen.set(s.key, { value: `s:${s.key}`, label: s.name });
        }));
        const tours = !country || country === TOUR_COUNTRY ? (tourData?.data ?? []) : [];
        return [...seen.values(), ...tours.map((t) => ({ value: `t:${t.id}`, label: t.name }))];
    }, [countries, country, tourData]);

    const update = (changes) => setParams((prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
        if (!("page" in changes)) next.delete("page");
        return next;
    }, { replace: true });
    // A tour belongs to Azerbaijan: another country drops it.
    const pickCountry = (key) => update({ country: key, ...(tourId && key && key !== TOUR_COUNTRY ? { direction: "" } : {}) });

    // A page past the end (reviews deleted, or an old link): go to the last one.
    useEffect(() => {
        if (data && !isFetching && page > pageCount) update({ page: pageCount > 1 ? String(pageCount) : "" });
    }, [data, isFetching, page, pageCount]); // eslint-disable-line react-hooks/exhaustive-deps

    const tabs = [
        { value: "", label: "Hamısı", count: countData?.data },
        { value: TYPE.TEXT, label: TYPE_LABEL[TYPE.TEXT], count: byType?.text },
        { value: TYPE.VIDEO, label: TYPE_LABEL[TYPE.VIDEO], count: byType?.video },
    ];
    const first = (page - 1) * PAGE_SIZE + 1;
    const filtered = anyFilter || Boolean(type);

    return (
        <div className="cms-page cms-clinics">
            <title>Rəylər | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Rəylər</h1>
                    <p aria-live="polite">{total === null ? "Yüklənir…" : `${total} rəy · saytda yalnız təsdiqlənmiş rəylər göstərilir`}</p>
                </div>
                <div className="cms-head__tools">
                    <SearchBox value={q} onChange={(v) => update({ q: v })} placeholder="Ad və ya mətn üzrə axtar" label="Rəy axtar" />
                    <Link to="/admin/reviews/new" className="cms-btn cms-btn--primary cms-btn--md"><PlusIcon size={20} />Yeni rəy</Link>
                </div>
            </div>

            <nav className="ds-tabs cms-extras-tabs" aria-label="Rəy növü">
                {tabs.map((t) => (
                    <button key={t.value || "all"} type="button" className={`ds-tabs__tab${type === t.value ? " active" : ""}`}
                        aria-pressed={type === t.value} onClick={() => update({ type: t.value })}>
                        {t.label}{t.count == null ? "" : ` · ${t.count}`}
                    </button>
                ))}
            </nav>
            <SavedAlert text={state?.flash ?? ""} />

            <section className="cms-card cms-filters" aria-label="Filtrlər">
                <div className="cms-filters__row">
                    <span className="cms-filters__title cms-filters__title--always">Filtrlər</span>
                    <FilterSelect label="Ölkə" multiple={false} options={countries.map((c) => ({ value: c.key, label: c.name }))}
                        value={country ? [country] : []} onChange={(v) => pickCountry(v[0] ?? "")} />
                    <FilterSelect label="İstiqamət" multiple={false} options={directionOptions}
                        value={direction ? [direction] : []} onChange={(v) => update({ direction: v[0] ?? "" })} />
                    <FilterSelect label="Növ" multiple={false} options={TYPE_OPTIONS}
                        value={type ? [type] : []} onChange={(v) => update({ type: v[0] ?? "" })} />
                    <FilterSelect label="Status" multiple={false} options={STATUS_OPTIONS}
                        value={status ? [status] : []} onChange={(v) => update({ status: v[0] ?? "" })} />
                </div>
            </section>

            {isError ? (
                <div className="cms-card cms-empty">
                    <h2>Rəyləri yükləmək alınmadı</h2>
                    <p>Bağlantını yoxlayın və yenidən cəhd edin.</p>
                    <button type="button" className="cms-btn cms-btn--outline" onClick={refetch}>Yenidən yüklə</button>
                </div>
            ) : (
                <div className="cms-card cms-table-card" aria-busy={isFetching || undefined}>
                    <table className="cms-table cms-clinic-table cms-wrap-table">
                        <caption className="visually-hidden">Rəylər</caption>
                        <thead>
                            <tr>
                                <th scope="col" className="cms-col-thumb"><span className="visually-hidden">Şəkil</span></th>
                                <th scope="col">Rəy · İstiqamət</th>
                                <th scope="col">Ölkə</th>
                                <th scope="col" className="cms-col-wide">Növ</th>
                                <th scope="col" className="cms-col-wide">Təsdiqli reytinq</th>
                                <th scope="col" className="cms-col-wide">Tərcümələr</th>
                                <th scope="col" className="cms-col-wide">Sıra</th>
                                <th scope="col">Status</th>
                                <th scope="col" className="cms-col-action"><span className="visually-hidden">Keçid</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading && Array.from({ length: 6 }, (_, i) => (
                                <tr key={`sk-${i}`} className="cms-table__skeleton" aria-hidden="true"><td colSpan={9}><span /></td></tr>
                            ))}
                            {rows.map((row) => (
                                <tr key={row.id}>
                                    <td className="cms-col-thumb"><span className="cms-thumb">{row.image && <img src={row.image} alt="" loading="lazy" decoding="async" width="64" height="48" />}</span></td>
                                    <td>
                                        <span className="cms-cell-title">{row.name}</span>
                                        <span className="cms-cell-sub">İstiqamət: {row.direction || "—"}</span>
                                        <span className="cms-cell-meta">{[TYPE_LABEL[row.type], row.country].filter(Boolean).join(" · ")}</span>
                                    </td>
                                    <td className="cms-col-country">{row.country || <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-wide">{TYPE_LABEL[row.type]}</td>
                                    <td className="cms-col-wide">{row.rating ? `${row.rating}/5` : <span className="cms-missing" title="Təsdiqli reytinq yoxdur">—</span>}</td>
                                    <td className="cms-col-wide"><LocaleBadges values={row.texts} /></td>
                                    {/* sortOrder: 0 = not pinned (newest first), 1, 2, … = pinned to that place. */}
                                    <td className="cms-col-wide">{row.sortOrder > 0 ? pad2(row.sortOrder) : <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-status"><PublishBadge status={row.status} /></td>
                                    <td className="cms-col-action">
                                        <Link to={`/admin/reviews/${row.id}`} className="cms-more" aria-label={`${row.name}: redaktə et`}>
                                            <span className="cms-more__label">Redaktə et</span>
                                            <ChevronRightIcon size={16} className="cms-more__chevron" />
                                            <PenIcon className="cms-more__pen" />
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {!isLoading && !rows.length && (
                        <div className="cms-empty">
                            <span className="cms-empty__icon" aria-hidden="true"><SearchIcon size={24} /></span>
                            <h2>{filtered ? "Nəticə tapılmadı" : "Hələ rəy yoxdur"}</h2>
                            <p>{filtered ? "Bu filtrə uyğun rəy yoxdur." : "İlk rəyi əlavə edin."}</p>
                            {filtered
                                ? <button type="button" className="cms-btn cms-btn--outline" onClick={() => setParams({}, { replace: true })}>Filtri sıfırla</button>
                                : <Link to="/admin/reviews/new" className="cms-btn cms-btn--primary">Yeni rəy</Link>}
                        </div>
                    )}
                    {rows.length > 0 && (
                        <div className="cms-table-card__foot">
                            <Pagination page={Math.min(page, pageCount)} pageCount={pageCount}
                                summary={`${first}–${first + rows.length - 1} / ${found} rəy`}
                                onPage={(p) => { update({ page: p > 1 ? String(p) : "" }); window.scrollTo({ top: 0 }); }} />
                        </div>
                    )}
                </div>
            )}
            <p className="cms-panel__hint">Reytinq yalnız təsdiqlənmiş mənbə olduqda göstərilir; reytinqi olmayan qeydlərdə «—» yazılır. Saytda reytinq göstərilmir.</p>
        </div>
    );
}

export default ReviewList;
