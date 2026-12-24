import { useMemo } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useGetAllSanatoriumQuery } from "../../../api/userApi.js";
import { SANATORIUM_CARD_IMAGES } from "../../../config/mediaUrls.js";
import FilterSelect from "../../../components/admin/cms/FilterSelect.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import Pagination from "../../../components/admin/cms/Pagination.jsx";
import { PublishBadge, STATUS } from "../../../components/admin/cms/Publish.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import SearchBox from "../../../components/admin/cms/SearchBox.jsx";
import { ChevronRightIcon, PenIcon, PlusIcon, SearchIcon } from "../../../components/admin/CmsIcons.jsx";
import { toRow } from "./sanatoriumModel.js";
import "../clinics/clinics.scss";

const PAGE_SIZE = 10;
const COUNTRY = "Azərbaycan";
const STATUS_OPTIONS = [{ value: STATUS.PUBLISHED, label: "Dərc olunub" }, { value: STATUS.DRAFT, label: "Qaralama" }];

/** Figma "CMS — Sanatoriyalar · Siyahı" (232:38561 · tablet 232:40291 · mobile 232:40909). */
function SanatoriumList() {
    const { data, isLoading, isError, refetch } = useGetAllSanatoriumQuery();
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();
    const q = params.get("q") ?? "";
    const cities = params.get("city") ? params.get("city").split(",") : [];
    const statuses = params.get("status") ? params.get("status").split(",") : [];

    const rows = useMemo(() => (Array.isArray(data?.data) ? data.data.map(toRow) : []), [data]);

    const filtered = useMemo(() => {
        const needle = q.trim().toLocaleLowerCase("az");
        return rows.filter((r) =>
            (!cities.length || cities.includes(r.raw.cityId)) &&
            (!statuses.length || statuses.includes(r.status)) &&
            (!needle || Object.values(r.names).some((n) => n.toLocaleLowerCase("az").includes(needle))));
    }, [rows, params.toString()]); // eslint-disable-line react-hooks/exhaustive-deps

    // City choices: the cities the sanatoriums are in, A–Z.
    const cityOptions = useMemo(() => {
        const seen = new Map();
        rows.forEach((r) => { if (r.raw.cityId && r.city) seen.set(r.raw.cityId, r.city); });
        return [...seen].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, "az"));
    }, [rows]);

    const update = (changes) => setParams((prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([k, v]) => {
            const value = Array.isArray(v) ? v.join(",") : v;
            if (value) next.set(k, value); else next.delete(k);
        });
        if (!("page" in changes)) next.delete("page");
        return next;
    }, { replace: true });

    const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const page = Math.min(pageCount, Math.max(1, Number(params.get("page")) || 1));
    const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const anyFilter = cities.length > 0 || statuses.length > 0 || q;
    const counts = (r) => [r.rooms ? `${r.rooms} otaq` : "", r.services ? `${r.services} xidmət` : ""].filter(Boolean).join(" · ");

    return (
        <div className="cms-page cms-clinics">
            <title>Sanatoriyalar | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Sanatoriyalar</h1>
                    <p aria-live="polite">{isLoading ? "Yüklənir…" : `${rows.length} sanatoriya · ${COUNTRY}`}</p>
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
                    <FilterSelect label="Şəhər" options={cityOptions} value={cities} onChange={(v) => update({ city: v })} />
                    <FilterSelect label="Status" options={STATUS_OPTIONS} value={statuses} onChange={(v) => update({ status: v })} />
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
                                        <span className="cms-cell-sub" title={row.path}>{row.path}</span>
                                        {/* Figma mobile meta: "Azərbaycan · Sıra 01 · 3 otaq · 4 xidmət". */}
                                        <span className="cms-cell-meta">
                                            {[COUNTRY, row.sortOrder ? `Sıra ${String(row.sortOrder).padStart(2, "0")}` : "", counts(row)].filter(Boolean).join(" · ")}
                                        </span>
                                    </td>
                                    <td className="cms-col-country">{COUNTRY}</td>
                                    <td className="cms-col-wide">{row.city || <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-wide">{counts(row) || <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-wide"><LocaleBadges values={row.names} /></td>
                                    <td className="cms-col-wide">{row.sortOrder ?? <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-status"><PublishBadge status={row.status} /></td>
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
                            <h2>{anyFilter ? "Nəticə tapılmadı" : "Hələ sanatoriya yoxdur"}</h2>
                            <p>{anyFilter ? "Bu filtrə uyğun sanatoriya yoxdur." : "İlk sanatoriyanı əlavə edin."}</p>
                            {anyFilter
                                ? <button type="button" className="cms-btn cms-btn--outline" onClick={() => setParams({}, { replace: true })}>Filtri sıfırla</button>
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
