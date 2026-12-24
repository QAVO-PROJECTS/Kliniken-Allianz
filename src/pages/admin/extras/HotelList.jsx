import { useMemo } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useGetAllOtelsQuery } from "../../../api/userApi.js";
import { OTEL_CARD_IMAGES } from "../../../config/mediaUrls.js";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import Pagination from "../../../components/admin/cms/Pagination.jsx";
import { PublishBadge } from "../../../components/admin/cms/Publish.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import SearchBox from "../../../components/admin/cms/SearchBox.jsx";
import { ChevronRightIcon, PenIcon, PlusIcon, SearchIcon } from "../../../components/admin/CmsIcons.jsx";
import ExtrasTabs from "./ExtrasTabs.jsx";
import { linkState, toRow } from "./hotelModel.js";
import "../clinics/clinics.scss";
import "./extras.scss";

const PAGE_SIZE = 10;
/** Figma "Media": the main photo and the 3 gallery frames. */
const MEDIA_SLOTS = 4;

/** Figma "CMS — Əlavə xidmətlər · Otellər" (237:44668 · mobile 237:46547). */
function HotelList() {
    const { data, isLoading, isError, refetch } = useGetAllOtelsQuery();
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();
    const q = params.get("q") ?? "";

    const rows = useMemo(() => (Array.isArray(data?.data) ? data.data.map(toRow) : []), [data]);
    const filtered = useMemo(() => {
        const needle = q.trim().toLocaleLowerCase("az");
        return rows.filter((r) => !needle || Object.values(r.names).some((n) => n.toLocaleLowerCase("az").includes(needle)));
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
            <title>Otellər | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Otellər</h1>
                    <p aria-live="polite">{isLoading ? "Yüklənir…" : `${rows.length} otel · /az/services/additional səhifəsində göstərilir`}</p>
                </div>
                <div className="cms-head__tools">
                    <SearchBox value={q} onChange={(v) => update({ q: v })} placeholder="Otel adı üzrə axtar" label="Otel axtar" />
                    <Link to="/admin/hotels/new" className="cms-btn cms-btn--primary cms-btn--md"><PlusIcon size={20} />Yeni otel</Link>
                </div>
            </div>
            <ExtrasTabs />
            <SavedAlert text={state?.flash ?? ""} />

            {isError ? (
                <div className="cms-card cms-empty">
                    <h2>Otelləri yükləmək alınmadı</h2>
                    <p>Bağlantını yoxlayın və yenidən cəhd edin.</p>
                    <button type="button" className="cms-btn cms-btn--outline" onClick={refetch}>Yenidən yüklə</button>
                </div>
            ) : (
                <div className="cms-card cms-table-card">
                    <table className="cms-table cms-clinic-table">
                        <caption className="visually-hidden">Otellər</caption>
                        <thead>
                            <tr>
                                <th scope="col" className="cms-col-thumb"><span className="visually-hidden">Şəkil</span></th>
                                <th scope="col">Otel</th>
                                <th scope="col">Şəhər</th>
                                <th scope="col" className="cms-col-wide">Xarici keçid</th>
                                <th scope="col" className="cms-col-wide">Media</th>
                                {/* "Ulduz": not in the Figma list (237:44668); the column is hidden with the form field.
                                <th scope="col" className="cms-col-wide">Ulduz</th> */}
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
                            {pageRows.map((row) => (
                                <tr key={row.id}>
                                    <td className="cms-col-thumb">
                                        <span className="cms-thumb">{row.image && <img src={OTEL_CARD_IMAGES + row.image} alt="" loading="lazy" decoding="async" width="64" height="48" />}</span>
                                    </td>
                                    <td>
                                        <span className="cms-cell-title">{row.name}</span>
                                        {row.slug && <span className="cms-cell-sub" title={`/${row.slug}`}>/{row.slug}</span>}
                                        {/* Figma mobile meta: "Xarici keçid: yoxlanılıb · Sıra 01". */}
                                        <span className="cms-cell-meta">
                                            {[`Xarici keçid: ${linkState(row).toLocaleLowerCase("az")}`, row.sortOrder ? `Sıra ${String(row.sortOrder).padStart(2, "0")}` : ""].filter(Boolean).join(" · ")}
                                        </span>
                                    </td>
                                    <td className="cms-col-country">{row.city || <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-wide">{row.link ? <a href={row.link} target="_blank" rel="noopener noreferrer" className="cms-ext-link">{linkState(row)}<span className="visually-hidden"> (yeni pəncərədə)</span></a> : linkState(row)}</td>
                                    <td className="cms-col-wide">{`${row.media} / ${MEDIA_SLOTS}`}</td>
                                    <td className="cms-col-wide"><LocaleBadges values={row.names} /></td>
                                    <td className="cms-col-wide">{row.sortOrder ?? <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-status"><PublishBadge status={row.status} /></td>
                                    <td className="cms-col-action">
                                        <Link to={`/admin/hotels/${row.id}`} className="cms-more" aria-label={`${row.name}: redaktə et`}>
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
                            <h2>{q ? "Nəticə tapılmadı" : "Hələ otel yoxdur"}</h2>
                            <p>{q ? "Axtarışa uyğun otel yoxdur." : "İlk oteli əlavə edin."}</p>
                            {q
                                ? <button type="button" className="cms-btn cms-btn--outline" onClick={() => setParams({}, { replace: true })}>Axtarışı sıfırla</button>
                                : <Link to="/admin/hotels/new" className="cms-btn cms-btn--primary">Yeni otel</Link>}
                        </div>
                    )}
                    {filtered.length > PAGE_SIZE && (
                        <div className="cms-table-card__foot">
                            <Pagination page={page} pageCount={pageCount}
                                summary={`${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + pageRows.length} / ${filtered.length} otel`}
                                onPage={(p) => { update({ page: p > 1 ? String(p) : "" }); window.scrollTo({ top: 0 }); }} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default HotelList;
