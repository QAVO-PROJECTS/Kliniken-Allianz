import { useMemo } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useGetAllClinicQuery } from "../../../api/userApi.js";
import { CLINIC_CARD_IMAGES } from "../../../config/mediaUrls.js";
import FilterSelect from "../../../components/admin/cms/FilterSelect.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import Pagination from "../../../components/admin/cms/Pagination.jsx";
import SearchBox from "../../../components/admin/cms/SearchBox.jsx";
import { ChevronRightIcon, PenIcon, PlusIcon, SearchIcon } from "../../../components/admin/CmsIcons.jsx";
import { COUNTRY_KEYS, countryName, toRow } from "./clinicModel.js";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import { PublishBadge, STATUS } from "../../../components/admin/cms/Publish.jsx";
import "./clinics.scss";

const PAGE_SIZE = 10;
const OTHER = "other";
const STATUS_OPTIONS = [{ value: STATUS.PUBLISHED, label: "Dərc olunub" }, { value: STATUS.DRAFT, label: "Qaralama" }];

/** Figma "CMS — Klinikalar · Siyahı" (228:36285 · no results 228:36823 · tablet 228:37023 · mobile 228:37284). */
function ClinicList() {
    const { data, isLoading, isError, refetch } = useGetAllClinicQuery();
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();

    const rows = useMemo(() => (Array.isArray(data?.data) ? data.data.map(toRow) : []), [data]);
    const countries = params.get("country") ? params.get("country").split(",") : [];
    const cities = params.get("city") ? params.get("city").split(",") : [];
    const statuses = params.get("status") ? params.get("status").split(",") : [];
    const q = params.get("q") ?? "";

    const counts = useMemo(() => {
        const by = Object.fromEntries(COUNTRY_KEYS.map((k) => [k, 0]));
        let other = 0;
        rows.forEach((r) => { if (r.country) by[r.country] += 1; else other += 1; });
        return { by, other };
    }, [rows]);

    const filtered = useMemo(() => {
        const needle = q.trim().toLocaleLowerCase("az");
        return rows.filter((r) =>
            (!countries.length || countries.includes(r.country ?? OTHER)) &&
            (!cities.length || cities.includes(r.raw.cityId)) &&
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

    const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const page = Math.min(pageCount, Math.max(1, Number(params.get("page")) || 1));
    const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const anyFilter = countries.length > 0 || cities.length > 0 || statuses.length > 0 || q;

    const countryOptions = [
        ...COUNTRY_KEYS.map((k) => ({ value: k, label: countryName(k) })),
        ...(counts.other ? [{ value: OTHER, label: "Digər" }] : []),
    ];
    // City choices: the cities the clinics are in (of the chosen countries), A–Z.
    const cityOptions = useMemo(() => {
        const seen = new Map();
        rows.forEach((r) => {
            if (r.raw.cityId && r.city && (!countries.length || countries.includes(r.country ?? OTHER))) seen.set(r.raw.cityId, r.city);
        });
        return [...seen].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, "az"));
    }, [rows, params.get("country")]); // eslint-disable-line react-hooks/exhaustive-deps
    const subtitle = isLoading ? "Yüklənir…" : [
        `${rows.length} klinika`,
        ...COUNTRY_KEYS.map((k) => `${countryName(k)} ${counts.by[k]}`),
        ...(counts.other ? [`Digər ${counts.other}`] : []),
    ].join(" · ");

    return (
        <div className="cms-page cms-clinics">
            <title>Klinikalar | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Klinikalar</h1>
                    <p aria-live="polite">{subtitle}</p>
                </div>
                <div className="cms-head__tools">
                    <SearchBox value={q} onChange={(v) => update({ q: v })} placeholder="Klinika adı üzrə axtar" label="Klinika axtar" />
                    <Link to="/admin/clinics/new" className="cms-btn cms-btn--primary cms-btn--md">
                        <PlusIcon size={20} />Yeni klinika
                    </Link>
                </div>
            </div>

            <SavedAlert text={state?.flash ?? ""} />

            <section className="cms-card cms-filters" aria-label="Filtrlər">
                <div className="cms-filters__row">
                    <span className="cms-filters__title cms-filters__title--always">Filtrlər</span>
                    <FilterSelect label="Ölkə" options={countryOptions} value={countries} onChange={(v) => update({ country: v })} />
                    <FilterSelect label="Şəhər" options={cityOptions} value={cities} onChange={(v) => update({ city: v })} />
                    <FilterSelect label="Status" options={STATUS_OPTIONS} value={statuses} onChange={(v) => update({ status: v })} />
                </div>
            </section>

            {isError ? (
                <div className="cms-card cms-empty">
                    <h2>Klinikaları yükləmək alınmadı</h2>
                    <p>Bağlantını yoxlayın və yenidən cəhd edin.</p>
                    <button type="button" className="cms-btn cms-btn--outline" onClick={refetch}>Yenidən yüklə</button>
                </div>
            ) : (
                <div className="cms-card cms-table-card">
                    <table className="cms-table cms-clinic-table">
                        <caption className="visually-hidden">Klinikalar</caption>
                        <thead>
                            <tr>
                                <th scope="col" className="cms-col-thumb"><span className="visually-hidden">Şəkil</span></th>
                                <th scope="col">Klinika</th>
                                <th scope="col">Ölkə</th>
                                <th scope="col" className="cms-col-wide">Şəhər</th>
                                <th scope="col" className="cms-col-wide">Xidmətlər</th>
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
                                            {row.image && <img src={CLINIC_CARD_IMAGES + row.image} alt="" loading="lazy" decoding="async" width="64" height="48" />}
                                        </span>
                                    </td>
                                    <td>
                                        <span className="cms-cell-title">{row.name}</span>
                                        <span className="cms-cell-sub" title={row.path}>{row.path}</span>
                                        <span className="cms-cell-meta">
                                            {[row.country ? countryName(row.country) : row.location, row.city, row.services !== null ? `${row.services} xidmət` : ""].filter(Boolean).join(" · ")}
                                        </span>
                                    </td>
                                    <td className="cms-col-country">{row.country ? countryName(row.country) : row.location || <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-wide">{row.city || <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-wide">{row.services ? `${row.services} xidmət` : <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-wide"><LocaleBadges values={row.names} /></td>
                                    <td className="cms-col-wide">{row.sortOrder ?? <span className="cms-missing">—</span>}</td>
                                    <td className="cms-col-status"><PublishBadge status={row.status} /></td>
                                    <td className="cms-col-action">
                                        <Link to={`/admin/clinics/${row.id}`} className="cms-more" aria-label={`${row.name}: redaktə et`}>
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
                            <h2>{anyFilter ? "Nəticə tapılmadı" : "Hələ klinika yoxdur"}</h2>
                            <p>{anyFilter ? "Bu filtrə uyğun klinika yoxdur." : "İlk klinikanı əlavə edin."}</p>
                            {anyFilter
                                ? <button type="button" className="cms-btn cms-btn--outline" onClick={() => setParams({}, { replace: true })}>Filtri sıfırla</button>
                                : <Link to="/admin/clinics/new" className="cms-btn cms-btn--primary">Yeni klinika</Link>}
                        </div>
                    )}
                    {filtered.length > 0 && (
                        <div className="cms-table-card__foot">
                            <Pagination
                                page={page}
                                pageCount={pageCount}
                                summary={`${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + pageRows.length} / ${filtered.length} klinika`}
                                onPage={(p) => { update({ page: p > 1 ? String(p) : "" }); window.scrollTo({ top: 0 }); }}
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default ClinicList;
