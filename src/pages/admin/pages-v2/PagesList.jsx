import { Link } from "react-router-dom";
import { useGetAllPagesQuery } from "../../../api/userApi.js";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import { PublishBadge } from "../../../components/admin/cms/Publish.jsx";
import { ChevronRightIcon, PenIcon } from "../../../components/admin/CmsIcons.jsx";
import { pad2 } from "../countries/catalogModel.js";
import { PAGES, formatDay, structureText } from "./pagesModel.js";
import "../clinics/clinics.scss";

/**
 * Figma "CMS — Səhifələr · Siyahı" (243:51024 · tablet 246:54074 · mobile 246:54977).
 * The four pages the site is built on; status, translations and the last edit come
 * from GET /Page/get-all-pages (the contact row also covers the contact details).
 * Pages added through the API have no route on the site and are not listed.
 */
function PagesList() {
    const { data, isLoading, isError, isFetching, refetch } = useGetAllPagesQuery(undefined, { refetchOnMountOrArgChange: true });
    const rows = Array.isArray(data?.data) ? data.data : null;

    return (
        <div className="cms-page cms-clinics">
            <title>Səhifələr | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Səhifələr</h1>
                    <p>{PAGES.length} statik səhifə · ayrıca redaktorlar · yeni səhifə yaradılmır</p>
                </div>
            </div>
            {isError && !rows ? (
                <div className="cms-card cms-empty">
                    <h2>Səhifələri yükləmək alınmadı</h2>
                    <p>Bağlantını yoxlayın və yenidən cəhd edin.</p>
                    <button type="button" className="cms-btn cms-btn--outline" onClick={() => refetch()} disabled={isFetching}>Yenidən yüklə</button>
                </div>
            ) : (
                <div className="cms-card cms-table-card">
                    <table className="cms-table cms-clinic-table no-thumb">
                        <caption className="visually-hidden">Səhifələr</caption>
                        <thead>
                            <tr>
                                <th scope="col">Səhifə · Route</th>
                                <th scope="col">Struktur</th>
                                <th scope="col" className="cms-col-wide">Son redaktə</th>
                                <th scope="col" className="cms-col-wide">Tərcümələr</th>
                                <th scope="col" className="cms-col-wide">Sıra</th>
                                <th scope="col">Status</th>
                                <th scope="col" className="cms-col-action"><span className="visually-hidden">Keçid</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {PAGES.map((p, i) => {
                                const row = rows?.find((r) => r.key === p.key);
                                const structure = structureText(p.key, row?.sectionCount);
                                const missing = isLoading || !rows ? "…" : "—";
                                return (
                                    <tr key={p.key}>
                                        <td>
                                            <span className="cms-cell-title">{p.title}</span>
                                            <span className="cms-cell-sub">{p.path}</span>
                                            <span className="cms-cell-meta">{structure}</span>
                                        </td>
                                        <td className="cms-col-country">{structure}</td>
                                        <td className="cms-col-wide">
                                            {row ? formatDay(row.lastUpdatedDate) || "—" : missing}
                                            {row?.lastUpdatedBy && <span className="cms-cell-sub">{row.lastUpdatedBy}</span>}
                                        </td>
                                        <td className="cms-col-wide">{row?.translations ? <LocaleBadges status={row.translations} /> : missing}</td>
                                        <td className="cms-col-wide">{pad2(i + 1)}</td>
                                        <td className="cms-col-status">{row ? <PublishBadge status={row.status} /> : missing}</td>
                                        <td className="cms-col-action">
                                            <Link to={`/admin/pages/${p.key}`} className="cms-more" aria-label={`${p.title}: redaktə et`}>
                                                <span className="cms-more__label">Redaktə et</span>
                                                <ChevronRightIcon size={16} className="cms-more__chevron" />
                                                <PenIcon className="cms-more__pen" />
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
            <p className="cms-panel__hint">«Əsas səhifə» CMS-də daxili addır; ictimai menyu və footerdə ayrıca keçid kimi göstərilmir (loqo /az-a aparır).</p>
        </div>
    );
}

export default PagesList;
