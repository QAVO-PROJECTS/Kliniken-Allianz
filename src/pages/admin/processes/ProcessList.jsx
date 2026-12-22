import { Link } from "react-router-dom";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import { ChevronRightIcon, PenIcon } from "../../../components/admin/CmsIcons.jsx";
import { countryName } from "../clinics/clinicModel.js";
import { pad2 } from "../countries/catalogModel.js";
import { PreviewAlert } from "./ProcessFeedback.jsx";
import { useProcesses } from "./processModel.js";
import "../clinics/clinics.scss";

/** Figma "CMS — Proseslər · Siyahı" (236:42257 · tablet 236:43579 · mobile 236:44095). */
function ProcessList() {
    const { draft, ready } = useProcesses();

    return (
        <div className="cms-page cms-clinics">
            <title>Proseslər | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Proseslər</h1>
                    <p>{ready ? `${draft.length} proses qeydi · ` : ""}hamısı eyni ictimai addım şablonundan istifadə edir</p>
                </div>
            </div>

            <PreviewAlert />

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
                        {ready && draft.map((p, i) => {
                            const active = p.steps.filter((s) => s.active).length;
                            return (
                                <tr key={p.key}>
                                    <td className="cms-col-thumb"><span className="cms-thumb"><img src={p.image} alt="" width="64" height="48" /></span></td>
                                    <td>
                                        <span className="cms-cell-title">{p.titles.az}</span>
                                        <span className="cms-cell-sub">/az{p.path}</span>
                                        <span className="cms-cell-meta">{countryName(p.key)} · {active} addım</span>
                                    </td>
                                    <td className="cms-col-country">{countryName(p.key)}</td>
                                    <td className="cms-col-wide">{active} addım</td>
                                    <td className="cms-col-wide">Ortaq</td>
                                    <td className="cms-col-wide"><LocaleBadges values={p.titles} /></td>
                                    <td className="cms-col-wide">{pad2(i + 1)}</td>
                                    <td className="cms-col-status"><span className="cms-publish">Dərc olunub</span></td>
                                    <td className="cms-col-action">
                                        <Link to={`/admin/processes/${p.key}`} className="cms-more" aria-label={`${p.titles.az}: redaktə et`}>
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
        </div>
    );
}

export default ProcessList;
