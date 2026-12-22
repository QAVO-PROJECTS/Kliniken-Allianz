import { Link } from "react-router-dom";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import { AlertIcon, ChevronRightIcon, PenIcon } from "../../../components/admin/CmsIcons.jsx";
import { pad2 } from "../countries/catalogModel.js";
import { PAGES, usePages } from "./pagesModel.js";
import "../clinics/clinics.scss";

/** Figma "CMS — Səhifələr · Siyahı" (243:51024 · tablet 246:54074 · mobile 246:54977). */
function PagesList() {
    const { draft, ready } = usePages();

    return (
        <div className="cms-page cms-clinics">
            <title>Səhifələr | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Səhifələr</h1>
                    <p>{PAGES.length} statik səhifə · ayrıca redaktorlar · yeni səhifə yaradılmır</p>
                </div>
            </div>
            <div className="cms-alert cms-alert--warning">
                <AlertIcon size={18} />
                <div>
                    <strong>Yalnız önizləmə</strong>
                    <p>Səhifələrin API-si backend-də hələ yoxdur. Mətnlər saytın hazırkı məzmunundandır; dəyişiklikləri sınaya bilərsiniz, amma onlar yadda saxlanmır.</p>
                </div>
            </div>
            <div className="cms-card cms-table-card">
                <table className="cms-table cms-clinic-table no-thumb">
                    <caption className="visually-hidden">Səhifələr</caption>
                    <thead>
                        <tr>
                            <th scope="col">Səhifə · Route</th>
                            <th scope="col">Struktur</th>
                            <th scope="col" className="cms-col-wide">Tərcümələr</th>
                            <th scope="col" className="cms-col-wide">Sıra</th>
                            <th scope="col">Status</th>
                            <th scope="col" className="cms-col-action"><span className="visually-hidden">Keçid</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        {PAGES.map((p, i) => (
                            <tr key={p.key}>
                                <td>
                                    <span className="cms-cell-title">{p.title}</span>
                                    <span className="cms-cell-sub">{p.path}</span>
                                    <span className="cms-cell-meta">{p.structure}</span>
                                </td>
                                <td className="cms-col-country">{p.structure}</td>
                                <td className="cms-col-wide">{ready ? <LocaleBadges values={draft[p.key].titles} /> : "…"}</td>
                                <td className="cms-col-wide">{pad2(i + 1)}</td>
                                <td className="cms-col-status"><span className="cms-publish">Dərc olunub</span></td>
                                <td className="cms-col-action">
                                    <Link to={`/admin/pages/${p.key}`} className="cms-more" aria-label={`${p.title}: redaktə et`}>
                                        <span className="cms-more__label">Redaktə et</span>
                                        <ChevronRightIcon size={16} className="cms-more__chevron" />
                                        <PenIcon className="cms-more__pen" />
                                    </Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="cms-panel__hint">«Əsas səhifə» CMS-də daxili addır; ictimai menyu və footerdə ayrıca keçid kimi göstərilmir (loqo /az-a aparır).</p>
        </div>
    );
}

export default PagesList;
