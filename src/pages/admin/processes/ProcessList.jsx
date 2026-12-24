import { Link } from "react-router-dom";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import { PublishBadge } from "../../../components/admin/cms/Publish.jsx";
import { ChevronRightIcon, PenIcon } from "../../../components/admin/CmsIcons.jsx";
import { pad2 } from "../countries/catalogModel.js";
import { LoadError, PreviewAlert } from "./ProcessFeedback.jsx";
import { useProcessList } from "./processModel.js";
import "../clinics/clinics.scss";

/** Figma "CMS — Proseslər · Siyahı" (236:42257 · tablet 236:43579 · mobile 236:44095). Rows: GET /Process/get-all-processes. */
function ProcessList() {
    const { rows, isError, isFetching, refetch } = useProcessList();
    const ready = Boolean(rows);

    return (
        <div className="cms-page cms-clinics">
            <title>Proseslər | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Proseslər</h1>
                    <p>{ready ? `${rows.length} proses qeydi · ` : ""}hamısı eyni ictimai addım şablonundan istifadə edir</p>
                </div>
            </div>

            <PreviewAlert />

            {!ready && isError ? (
                <LoadError title="Prosesləri yükləmək alınmadı" onRetry={refetch} busy={isFetching} />
            ) : (
                <div className="cms-card cms-table-card">
                    <table className="cms-table cms-clinic-table">
                        <caption className="visually-hidden">Proseslər</caption>
                        <thead>
                            <tr>
                                <th scope="col" className="cms-col-thumb"><span className="visually-hidden">Şəkil</span></th>
                                <th scope="col">Proses</th>
                                <th scope="col">İstiqamət</th>
                                <th scope="col" className="cms-col-wide">Addımlar</th>
                                <th scope="col" className="cms-col-wide">Şablon</th>
                                <th scope="col" className="cms-col-wide">Tərcümələr</th>
                                <th scope="col" className="cms-col-wide">Sıra</th>
                                <th scope="col">Status</th>
                                <th scope="col" className="cms-col-action"><span className="visually-hidden">Keçid</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {!ready && Array.from({ length: 3 }, (_, i) => (
                                <tr key={`sk-${i}`} className="cms-table__skeleton" aria-hidden="true"><td colSpan={9}><span /></td></tr>
                            ))}
                            {ready && rows.map((p) => (
                                <tr key={p.id}>
                                    <td className="cms-col-thumb"><span className="cms-thumb">{p.image && <img src={p.image} alt="" width="64" height="48" />}</span></td>
                                    <td>
                                        <span className="cms-cell-title">{p.titles.az}</span>
                                        <span className="cms-cell-sub">/az{p.path}</span>
                                        <span className="cms-cell-meta">{[p.country, `${p.stepCount} addım`].filter(Boolean).join(" · ")}</span>
                                    </td>
                                    <td className="cms-col-country">{p.country || "—"}</td>
                                    <td className="cms-col-wide">{p.stepCount} addım</td>
                                    <td className="cms-col-wide">Ortaq</td>
                                    <td className="cms-col-wide"><LocaleBadges values={p.titles} /></td>
                                    <td className="cms-col-wide">{p.sortOrder != null ? pad2(p.sortOrder) : "—"}</td>
                                    <td className="cms-col-status"><PublishBadge status={p.status} /></td>
                                    <td className="cms-col-action">
                                        <Link to={`/admin/processes/${p.key || p.id}`} className="cms-more" aria-label={`${p.titles.az}: redaktə et`}>
                                            <span className="cms-more__label">Redaktə et</span>
                                            <ChevronRightIcon size={16} className="cms-more__chevron" />
                                            <PenIcon className="cms-more__pen" />
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {ready && !rows.length && (
                        <div className="cms-empty">
                            <h2>Hələ proses yoxdur</h2>
                            <p>Yeni ölkə yaradılanda onun prosesi avtomatik əlavə olunur.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default ProcessList;
