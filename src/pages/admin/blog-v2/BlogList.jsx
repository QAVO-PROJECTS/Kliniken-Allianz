import { useMemo } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useGetAllNewspaperQuery } from "../../../api/userApi.js";
import { blogImageUrl, formatBlogDate, sortBlogs } from "../../public/Blogs/blogUtils.js";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import Pagination from "../../../components/admin/cms/Pagination.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import SearchBox from "../../../components/admin/cms/SearchBox.jsx";
import { ChevronRightIcon, PenIcon, PlusIcon, SearchIcon } from "../../../components/admin/CmsIcons.jsx";
import BlogTabs from "./BlogTabs.jsx";
import { texts } from "./blogModel.js";
import "../clinics/clinics.scss";

const PAGE_SIZE = 10;

/** Figma "CMS — Bloq · Məqalələr" (238:46223 · tablet 238:47897 · mobile 238:48362). */
function BlogList() {
    const { data, isLoading, isError, refetch } = useGetAllNewspaperQuery();
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();
    const q = params.get("q") ?? "";

    const rows = useMemo(() => sortBlogs(Array.isArray(data?.data) ? data.data : []).map((raw) => ({
        id: raw.id,
        title: raw.title || raw.titleEng || "—",
        titles: texts(raw, "title"),
        image: blogImageUrl(raw),
        date: formatBlogDate(raw.createDate, "az"),
    })), [data]);
    const filtered = useMemo(() => {
        const needle = q.trim().toLocaleLowerCase("az");
        return rows.filter((r) => !needle || Object.values(r.titles).some((n) => n.toLocaleLowerCase("az").includes(needle)));
    }, [rows, q]);
    const update = (changes) => setParams((prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
        if (!("page" in changes)) next.delete("page");
        return next;
    }, { replace: true });
    const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const page = Math.min(pageCount, Math.max(1, Number(params.get("page")) || 1));
    const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    return (
        <div className="cms-page cms-clinics">
            <title>Bloq | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Bloq</h1>
                    <p aria-live="polite">{isLoading ? "Yüklənir…" : `${rows.length} məqalə · ən yenisi əvvəldə`}</p>
                </div>
                <div className="cms-head__tools">
                    <SearchBox value={q} onChange={(v) => update({ q: v })} placeholder="Məqalə başlığı üzrə axtar" label="Məqalə axtar" />
                    <Link to="/admin/blog/new" className="cms-btn cms-btn--primary cms-btn--md"><PlusIcon size={20} />Yeni məqalə</Link>
                </div>
            </div>
            <BlogTabs count={isLoading ? null : rows.length} />
            <SavedAlert text={state?.flash ?? ""} />

            {isError ? (
                <div className="cms-card cms-empty">
                    <h2>Məqalələri yükləmək alınmadı</h2>
                    <p>Bağlantını yoxlayın və yenidən cəhd edin.</p>
                    <button type="button" className="cms-btn cms-btn--outline" onClick={refetch}>Yenidən yüklə</button>
                </div>
            ) : (
                <div className="cms-card cms-table-card">
                    <table className="cms-table cms-clinic-table">
                        <caption className="visually-hidden">Məqalələr</caption>
                        <thead>
                            <tr>
                                <th scope="col" className="cms-col-thumb"><span className="visually-hidden">Şəkil</span></th>
                                <th scope="col">Məqalə</th>
                                <th scope="col">Kateqoriya</th>
                                <th scope="col" className="cms-col-wide">Dərc tarixi</th>
                                <th scope="col" className="cms-col-wide">Tərcümələr</th>
                                <th scope="col">Status</th>
                                <th scope="col" className="cms-col-action"><span className="visually-hidden">Keçid</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading && Array.from({ length: 6 }, (_, i) => (
                                <tr key={`sk-${i}`} className="cms-table__skeleton" aria-hidden="true"><td colSpan={7}><span /></td></tr>
                            ))}
                            {pageRows.map((row) => (
                                <tr key={row.id}>
                                    <td className="cms-col-thumb"><span className="cms-thumb">{row.image && <img src={row.image} alt="" loading="lazy" decoding="async" width="64" height="48" />}</span></td>
                                    <td>
                                        <span className="cms-cell-title">{row.title}</span>
                                        <span className="cms-cell-sub" title={`/blog/news/${row.id}`}>/blog/news/{row.id}</span>
                                        <span className="cms-cell-meta">{["Xəbərlər", row.date].filter(Boolean).join(" · ")}</span>
                                    </td>
                                    <td className="cms-col-country">Xəbərlər</td>
                                    <td className="cms-col-wide">{row.date || <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-wide"><LocaleBadges values={row.titles} /></td>
                                    <td className="cms-col-status"><span className="cms-publish">Dərc olunub</span></td>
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
                    {!isLoading && !filtered.length && (
                        <div className="cms-empty">
                            <span className="cms-empty__icon" aria-hidden="true"><SearchIcon size={24} /></span>
                            <h2>{q ? "Nəticə tapılmadı" : "Hələ məqalə yoxdur"}</h2>
                            <p>{q ? "Axtarışa uyğun məqalə yoxdur." : "İlk məqaləni əlavə edin."}</p>
                            {q
                                ? <button type="button" className="cms-btn cms-btn--outline" onClick={() => setParams({}, { replace: true })}>Axtarışı sıfırla</button>
                                : <Link to="/admin/blog/new" className="cms-btn cms-btn--primary">Yeni məqalə</Link>}
                        </div>
                    )}
                    {filtered.length > PAGE_SIZE && (
                        <div className="cms-table-card__foot">
                            <Pagination page={page} pageCount={pageCount}
                                summary={`${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + pageRows.length} / ${filtered.length} məqalə`}
                                onPage={(p) => { update({ page: p > 1 ? String(p) : "" }); window.scrollTo({ top: 0 }); }} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default BlogList;
