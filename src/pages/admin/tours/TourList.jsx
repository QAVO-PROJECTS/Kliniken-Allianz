import { useMemo } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useGetAllToursQuery } from "../../../api/userApi.js";
import { TOUR_CARD_IMG } from "../../../config/mediaUrls.js";
import FilterSelect from "../../../components/admin/cms/FilterSelect.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import Pagination from "../../../components/admin/cms/Pagination.jsx";
import { PublishBadge, STATUS } from "../../../components/admin/cms/Publish.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import SearchBox from "../../../components/admin/cms/SearchBox.jsx";
import { ChevronRightIcon, PenIcon, PlusIcon, SearchIcon } from "../../../components/admin/CmsIcons.jsx";
import { TOUR_TYPES, toRow, typeLabel } from "./tourModel.js";
import "../clinics/clinics.scss";

const PAGE_SIZE = 10;
/** Older tours have no type yet: "none" finds them. */
const NO_TYPE = "none";
const TYPE_OPTIONS = [...TOUR_TYPES, { value: NO_TYPE, label: "Tip seçilməyib" }];
const STATUS_OPTIONS = [{ value: STATUS.PUBLISHED, label: "Dərc olunub" }, { value: STATUS.DRAFT, label: "Qaralama" }];
const order = (n) => `Sıra ${String(n).padStart(2, "0")}`;

/** Figma "CMS — Sağlamlıq turizmi · Siyahı" (234:40555 · tablet 234:42042 · mobile 234:42564). */
function TourList() {
    const { data, isLoading, isError, refetch } = useGetAllToursQuery();
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();
    const q = params.get("q") ?? "";
    const types = params.get("type") ? params.get("type").split(",") : [];
    const statuses = params.get("status") ? params.get("status").split(",") : [];

    const rows = useMemo(() => (Array.isArray(data?.data) ? data.data.map(toRow) : []), [data]);

    const filtered = useMemo(() => {
        const needle = q.trim().toLocaleLowerCase("az");
        return rows.filter((r) =>
            (!types.length || types.includes(r.type || NO_TYPE)) &&
            (!statuses.length || statuses.includes(r.status)) &&
            (!needle || Object.values(r.names).some((n) => n.toLocaleLowerCase("az").includes(needle))));
    }, [rows, params.toString()]); // eslint-disable-line react-hooks/exhaustive-deps

    const update = (changes) => setParams((prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([k, v]) => {
            const value = Array.isArray(v) ? v.join(",") : v;
            if (value) next.set(k, value); else next.delete(k);
        });
        if (!("page" in changes)) next.delete("page");
        return next;
    }, { replace: true });
    const anyFilter = types.length > 0 || statuses.length > 0 || q;

    const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const page = Math.min(pageCount, Math.max(1, Number(params.get("page")) || 1));
    const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    return (
        <div className="cms-page cms-clinics">
            <title>Sağlamlıq turizmi | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Sağlamlıq turizmi</h1>
                    <p aria-live="polite">{isLoading ? "Yüklənir…" : `${rows.length} qeyd · sanatoriya səfərləri, Naftalan turu və rayon turları`}</p>
                </div>
                <div className="cms-head__tools">
                    <SearchBox value={q} onChange={(v) => update({ q: v })} placeholder="Tur adı üzrə axtar" label="Tur axtar" />
                    <Link to="/admin/wellness/new" className="cms-btn cms-btn--primary cms-btn--md"><PlusIcon size={20} />Yeni tur</Link>
                </div>
            </div>

            <SavedAlert text={state?.flash ?? ""} />

            <section className="cms-card cms-filters" aria-label="Filtrlər">
                <div className="cms-filters__row">
                    <span className="cms-filters__title cms-filters__title--always">Filtrlər</span>
                    <FilterSelect label="Tip" options={TYPE_OPTIONS} value={types} onChange={(v) => update({ type: v })} />
                    <FilterSelect label="Status" options={STATUS_OPTIONS} value={statuses} onChange={(v) => update({ status: v })} />
                </div>
                {/* Not in Figma (234:40555), and no longer true: every tour type is managed here now.
                <p className="cms-panel__hint">Sanatoriya səfəri, Naftalan turu və şəhər turu saytda sabit bölmələrdir; burada yalnız API-dəki rayon turları idarə olunur.</p> */}
            </section>

            {isError ? (
                <div className="cms-card cms-empty">
                    <h2>Turları yükləmək alınmadı</h2>
                    <p>Bağlantını yoxlayın və yenidən cəhd edin.</p>
                    <button type="button" className="cms-btn cms-btn--outline" onClick={refetch}>Yenidən yüklə</button>
                </div>
            ) : (
                <div className="cms-card cms-table-card">
                    <table className="cms-table cms-clinic-table">
                        <caption className="visually-hidden">Turlar</caption>
                        <thead>
                            <tr>
                                <th scope="col" className="cms-col-thumb"><span className="visually-hidden">Şəkil</span></th>
                                <th scope="col">Tur / səfər</th>
                                <th scope="col">Tip</th>
                                <th scope="col" className="cms-col-wide">Müddət</th>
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
                            {pageRows.map((row) => (
                                <tr key={row.id}>
                                    <td className="cms-col-thumb">
                                        <span className="cms-thumb">
                                            {row.image && <img src={TOUR_CARD_IMG + row.image} alt="" loading="lazy" decoding="async" width="64" height="48" />}
                                        </span>
                                    </td>
                                    <td>
                                        <span className="cms-cell-title">{row.name}</span>
                                        <span className="cms-cell-sub" title={`/${row.slug}`}>/{row.slug}</span>
                                        {/* Figma mobile meta: "Naftalan turu · 1–3 gün · Sıra 03". */}
                                        <span className="cms-cell-meta">
                                            {[typeLabel(row.type), row.duration, row.sortOrder ? order(row.sortOrder) : ""].filter(Boolean).join(" · ")}
                                        </span>
                                    </td>
                                    <td className="cms-col-country">{typeLabel(row.type) || <span className="cms-missing" title="Tip seçilməyib">—</span>}</td>
                                    <td className="cms-col-wide">{row.duration || <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-wide">
                                        {/* Figma shows the kind only ("Sanatoriya"); the record's name is in the tooltip. */}
                                        {row.linked
                                            ? <span title={row.linked.name || undefined}>{row.linked.kind}</span>
                                            : <span className="cms-missing">—</span>}
                                    </td>
                                    <td className="cms-col-wide"><LocaleBadges values={row.names} /></td>
                                    <td className="cms-col-wide">{row.sortOrder ?? <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-status"><PublishBadge status={row.status} /></td>
                                    <td className="cms-col-action">
                                        <Link to={`/admin/wellness/${row.id}`} className="cms-more" aria-label={`${row.name}: redaktə et`}>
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
                            <h2>{anyFilter ? "Nəticə tapılmadı" : "Hələ tur yoxdur"}</h2>
                            <p>{anyFilter ? "Bu filtrə uyğun tur yoxdur." : "İlk turu əlavə edin."}</p>
                            {anyFilter
                                ? <button type="button" className="cms-btn cms-btn--outline" onClick={() => setParams({}, { replace: true })}>Filtri sıfırla</button>
                                : <Link to="/admin/wellness/new" className="cms-btn cms-btn--primary">Yeni tur</Link>}
                        </div>
                    )}
                    {filtered.length > PAGE_SIZE && (
                        <div className="cms-table-card__foot">
                            <Pagination
                                page={page}
                                pageCount={pageCount}
                                summary={`${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + pageRows.length} / ${filtered.length} tur`}
                                onPage={(p) => { update({ page: p > 1 ? String(p) : "" }); window.scrollTo({ top: 0 }); }}
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default TourList;
