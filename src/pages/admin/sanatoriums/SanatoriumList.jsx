import { useMemo } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useGetAllSanatoriumQuery } from "../../../api/userApi.js";
import { SANATORIUM_CARD_IMAGES } from "../../../config/mediaUrls.js";
import FilterSelect from "../../../components/admin/cms/FilterSelect.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import Pagination from "../../../components/admin/cms/Pagination.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import SearchBox from "../../../components/admin/cms/SearchBox.jsx";
import { ChevronRightIcon, PenIcon, PlusIcon, SearchIcon } from "../../../components/admin/CmsIcons.jsx";
import { activeRooms, readRooms, texts } from "./sanatoriumModel.js";
import "../clinics/clinics.scss";

const PAGE_SIZE = 10;

/** Figma "CMS — Sanatoriyalar · Siyahı" (232:38561 · tablet 232:40291 · mobile 232:40909). */
function SanatoriumList() {
    const { data, isLoading, isError, refetch } = useGetAllSanatoriumQuery();
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();
    const q = params.get("q") ?? "";

    const rows = useMemo(() => (Array.isArray(data?.data) ? data.data : []).map((raw) => ({
        id: raw.id,
        name: raw.name || raw.nameEng || "—",
        names: texts(raw, "name"),
        image: raw.sanatoriumCardImage,
        rooms: activeRooms(readRooms(raw)).length,
        services: (raw.services ?? []).length,
        country: raw.location || "Azərbaycan",
    })), [data]);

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
    const counts = (r) => [r.rooms ? `${r.rooms} otaq` : "", r.services ? `${r.services} xidmət` : ""].filter(Boolean).join(" · ");

    return (
        <div className="cms-page cms-clinics">
            <title>Sanatoriyalar | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Sanatoriyalar</h1>
                    <p aria-live="polite">{isLoading ? "Yüklənir…" : `${rows.length} sanatoriya · Azərbaycan`}</p>
                </div>
                <div className="cms-head__tools">
                    <SearchBox value={q} onChange={(v) => update({ q: v })} placeholder="Sanatoriya adı üzrə axtar" label="Sanatoriya axtar" />
                    <Link to="/admin/sanatoriums/new" className="cms-btn cms-btn--primary cms-btn--md"><PlusIcon size={20} />Yeni sanatoriya</Link>
                </div>
            </div>

            <SavedAlert text={state?.flash ?? ""} />

            <section className="cms-card cms-filters" aria-label="Filtrlər">
                <div className="cms-filters__row">
                    <span className="cms-filters__title cms-filters__title--always">Filtrlər</span>
                    {/* No city or publish status in the API yet. */}
                    <FilterSelect label="Şəhər" options={[]} value={[]} onChange={() => {}} />
                    <FilterSelect label="Status" options={[{ value: "published", label: "Dərc olunub" }]} value={[]} onChange={() => {}} />
                </div>
            </section>

            {isError ? (
                <div className="cms-card cms-empty">
                    <h2>Sanatoriyaları yükləmək alınmadı</h2>
                    <p>Bağlantını yoxlayın və yenidən cəhd edin.</p>
                    <button type="button" className="cms-btn cms-btn--outline" onClick={refetch}>Yenidən yüklə</button>
                </div>
            ) : (
                <div className="cms-card cms-table-card">
                    <table className="cms-table cms-clinic-table">
                        <caption className="visually-hidden">Sanatoriyalar</caption>
                        <thead>
                            <tr>
                                <th scope="col" className="cms-col-thumb"><span className="visually-hidden">Şəkil</span></th>
                                <th scope="col">Sanatoriya</th>
                                <th scope="col">Ölkə</th>
                                <th scope="col" className="cms-col-wide">Şəhər</th>
                                <th scope="col" className="cms-col-wide">Otaq / xidmət</th>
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
                                        <span className="cms-thumb">
                                            {row.image && <img src={SANATORIUM_CARD_IMAGES + row.image} alt="" loading="lazy" decoding="async" width="64" height="48" />}
                                        </span>
                                    </td>
                                    <td>
                                        <span className="cms-cell-title">{row.name}</span>
                                        <span className="cms-cell-sub" title={`/sanatoriums/${row.id}`}>/sanatoriums/{row.id}</span>
                                        <span className="cms-cell-meta">{[row.country, counts(row)].filter(Boolean).join(" · ")}</span>
                                    </td>
                                    <td className="cms-col-country">{row.country}</td>
                                    <td className="cms-col-wide"><span className="cms-missing" title="Backend-də şəhər sahəsi yoxdur">—</span></td>
                                    <td className="cms-col-wide">{counts(row) || <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-wide"><LocaleBadges values={row.names} /></td>
                                    <td className="cms-col-wide"><span className="cms-missing" title="Backend-də sıra sahəsi yoxdur">—</span></td>
                                    <td className="cms-col-status"><span className="cms-publish">Dərc olunub</span></td>
                                    <td className="cms-col-action">
                                        <Link to={`/admin/sanatoriums/${row.id}`} className="cms-more" aria-label={`${row.name}: redaktə et`}>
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
                            <h2>{q ? "Nəticə tapılmadı" : "Hələ sanatoriya yoxdur"}</h2>
                            <p>{q ? "Axtarışa uyğun sanatoriya yoxdur." : "İlk sanatoriyanı əlavə edin."}</p>
                            {q
                                ? <button type="button" className="cms-btn cms-btn--outline" onClick={() => setParams({}, { replace: true })}>Axtarışı sıfırla</button>
                                : <Link to="/admin/sanatoriums/new" className="cms-btn cms-btn--primary">Yeni sanatoriya</Link>}
                        </div>
                    )}
                    {filtered.length > PAGE_SIZE && (
                        <div className="cms-table-card__foot">
                            <Pagination
                                page={page}
                                pageCount={pageCount}
                                summary={`${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + pageRows.length} / ${filtered.length} sanatoriya`}
                                onPage={(p) => { update({ page: p > 1 ? String(p) : "" }); window.scrollTo({ top: 0 }); }}
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default SanatoriumList;
