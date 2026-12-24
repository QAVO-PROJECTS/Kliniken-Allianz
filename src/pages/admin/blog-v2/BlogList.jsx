import { useEffect, useMemo } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useGetAllNewspaperCategoriesQuery, useGetAllNewspaperQuery } from "../../../api/userApi.js";
import FilterSelect from "../../../components/admin/cms/FilterSelect.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import Pagination from "../../../components/admin/cms/Pagination.jsx";
import { PublishBadge, STATUS } from "../../../components/admin/cms/Publish.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import SearchBox from "../../../components/admin/cms/SearchBox.jsx";
import { ChevronRightIcon, PenIcon, PlusIcon, SearchIcon } from "../../../components/admin/CmsIcons.jsx";
import { pad2 } from "../countries/catalogModel.js";
import BlogTabs from "./BlogTabs.jsx";
import { toRow } from "./blogModel.js";
import "../clinics/clinics.scss";

const PAGE_SIZE = 10;
const STATUS_OPTIONS = [{ value: STATUS.PUBLISHED, label: "Dərc olunub" }, { value: STATUS.DRAFT, label: "Qaralama" }];
const bySortOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
const categoryName = (c) => c?.name || c?.nameEng || c?.slug || "";

/**
 * Figma "CMS — Bloq · Məqalələr" (238:46223 · tablet 238:47897 · mobile 238:48362).
 * The API searches, filters and pages (search, categoryId, status, page, pageSize) and
 * sends the posts in the site's order (pinned first, then the newest): no sorting here.
 */
function BlogList() {
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();
    const q = params.get("q") ?? "";
    const category = params.get("category") ?? "";
    const status = params.get("status") ?? "";
    const page = Math.max(1, Number(params.get("page")) || 1);
    const anyFilter = Boolean(q.trim() || category || status);

    const { data, isLoading, isFetching, isError, refetch } = useGetAllNewspaperQuery({
        page,
        pageSize: PAGE_SIZE,
        ...(q.trim() ? { search: q.trim() } : {}),
        ...(category ? { categoryId: category } : {}),
        ...(status ? { status } : {}),
    });
    // "8 məqalə": with a filter on, the count of all posts takes one more (one-row) request.
    const { data: allData } = useGetAllNewspaperQuery({ page: 1, pageSize: 1 }, { skip: !anyFilter });
    const { data: categoryData } = useGetAllNewspaperCategoriesQuery();

    const rows = useMemo(() => (Array.isArray(data?.data) ? data.data.map(toRow) : []), [data]);
    const categories = useMemo(() => (Array.isArray(categoryData?.data) ? [...categoryData.data].sort(bySortOrder) : null), [categoryData]);
    const found = data?.totalCount ?? rows.length;
    const total = anyFilter ? allData?.totalCount ?? null : data ? found : null;
    const pageCount = Math.max(1, Math.ceil(found / PAGE_SIZE));

    const update = (changes) => setParams((prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
        if (!("page" in changes)) next.delete("page");
        return next;
    }, { replace: true });

    // A page past the end (posts deleted, or an old link): go to the last one.
    useEffect(() => {
        if (data && !isFetching && page > pageCount) update({ page: pageCount > 1 ? String(pageCount) : "" });
    }, [data, isFetching, page, pageCount]); // eslint-disable-line react-hooks/exhaustive-deps

    const categoryOptions = (categories ?? []).map((c) => ({ value: c.id, label: categoryName(c) }));
    const subtitle = total === null
        ? "Yüklənir…"
        : [`${total} məqalə`, categories ? `${categories.length} kateqoriya` : ""].filter(Boolean).join(" · ");
    const first = (page - 1) * PAGE_SIZE + 1;

    return (
        <div className="cms-page cms-clinics">
            <title>Bloq | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Bloq</h1>
                    <p aria-live="polite">{subtitle}</p>
                </div>
                <div className="cms-head__tools">
                    <SearchBox value={q} onChange={(v) => update({ q: v })} placeholder="Məqalə başlığı üzrə axtar" label="Məqalə axtar" />
                    <Link to="/admin/blog/new" className="cms-btn cms-btn--primary cms-btn--md"><PlusIcon size={20} />Yeni məqalə</Link>
                </div>
            </div>
            <BlogTabs count={total} categoryCount={categories ? categories.length : null} />
            <SavedAlert text={state?.flash ?? ""} />

            {/* The API takes one value per filter, so both are single-choice. */}
            <section className="cms-card cms-filters" aria-label="Filtrlər">
                <div className="cms-filters__row">
                    <span className="cms-filters__title cms-filters__title--always">Filtrlər</span>
                    <FilterSelect label="Kateqoriya" multiple={false} options={categoryOptions} value={category ? [category] : []}
                        onChange={(v) => update({ category: v[0] ?? "" })} />
                    <FilterSelect label="Status" multiple={false} options={STATUS_OPTIONS} value={status ? [status] : []}
                        onChange={(v) => update({ status: v[0] ?? "" })} />
                </div>
            </section>

            {isError ? (
                <div className="cms-card cms-empty">
                    <h2>Məqalələri yükləmək alınmadı</h2>
                    <p>Bağlantını yoxlayın və yenidən cəhd edin.</p>
                    <button type="button" className="cms-btn cms-btn--outline" onClick={refetch}>Yenidən yüklə</button>
                </div>
            ) : (
                <div className="cms-card cms-table-card" aria-busy={isFetching || undefined}>
                    <table className="cms-table cms-clinic-table cms-wrap-table">
                        <caption className="visually-hidden">Məqalələr</caption>
                        <thead>
                            <tr>
                                <th scope="col" className="cms-col-thumb"><span className="visually-hidden">Şəkil</span></th>
                                <th scope="col">Məqalə</th>
                                <th scope="col">Kateqoriya</th>
                                <th scope="col" className="cms-col-wide">Tarix</th>
                                <th scope="col" className="cms-col-wide">Əlaqəli</th>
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
                                        <span className="cms-cell-title">{row.title}</span>
                                        <span className="cms-cell-sub" title={row.path}>{row.path}</span>
                                        <span className="cms-cell-meta">{[row.category, row.date].filter(Boolean).join(" · ")}</span>
                                    </td>
                                    <td className="cms-col-country">{row.category || <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-wide">{row.date || <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-wide">{row.related || <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-wide"><LocaleBadges values={row.titles} /></td>
                                    {/* sortOrder: 0 = not pinned (by date), 1, 2, … = pinned to that place. */}
                                    <td className="cms-col-wide">{row.sortOrder > 0 ? pad2(row.sortOrder) : <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-status"><PublishBadge status={row.status} /></td>
                                    <td className="cms-col-action">
                                        <Link to={`/admin/blog/${row.id}`} className="cms-more" aria-label={`${row.title}: redaktə et`}>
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
                            <h2>{anyFilter ? "Nəticə tapılmadı" : "Hələ məqalə yoxdur"}</h2>
                            <p>{anyFilter ? "Bu filtrə uyğun məqalə yoxdur." : "İlk məqaləni əlavə edin."}</p>
                            {anyFilter
                                ? <button type="button" className="cms-btn cms-btn--outline" onClick={() => setParams({}, { replace: true })}>Filtri sıfırla</button>
                                : <Link to="/admin/blog/new" className="cms-btn cms-btn--primary">Yeni məqalə</Link>}
                        </div>
                    )}
                    {rows.length > 0 && (
                        <div className="cms-table-card__foot">
                            <Pagination page={Math.min(page, pageCount)} pageCount={pageCount}
                                summary={`${first}–${first + rows.length - 1} / ${found} məqalə`}
                                onPage={(p) => { update({ page: p > 1 ? String(p) : "" }); window.scrollTo({ top: 0 }); }} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default BlogList;
