import { useMemo } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useGetAllCustomerViewQuery } from "../../../api/userApi.js";
import { VIEW_CARD_IMAGES } from "../../../config/mediaUrls.js";
import i18n from "../../../i18n/index.js";
import FilterSelect from "../../../components/admin/cms/FilterSelect.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import Pagination from "../../../components/admin/cms/Pagination.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import SearchBox from "../../../components/admin/cms/SearchBox.jsx";
import { ChevronRightIcon, PenIcon, PlusIcon, SearchIcon } from "../../../components/admin/CmsIcons.jsx";
import { COUNTRY_KEYS, countryName } from "../clinics/clinicModel.js";
import { reviewCountry, reviewSpecialty, texts } from "./reviewModel.js";
import "../clinics/clinics.scss";
import "../../../components/ds/ds.scss";
import "../extras/extras.scss";

const PAGE_SIZE = 10;

/** Figma "CMS — Rəylər · Siyahı" (241:48187 · filter 241:48735 · tablet 241:49574 · mobile 241:50067). */
function ReviewList() {
    const { data, isLoading, isError, refetch } = useGetAllCustomerViewQuery();
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();
    const q = params.get("q") ?? "";
    const countries = params.get("country") ? params.get("country").split(",") : [];

    const rows = useMemo(() => (Array.isArray(data?.data) ? data.data : []).map((raw) => {
        const specialty = reviewSpecialty(raw);
        return {
            id: raw.id,
            name: raw.customerName || "—",
            texts: texts(raw),
            image: raw.profilImage,
            patientCountry: raw.country || "",
            country: reviewCountry(raw),
            specialty: specialty ? i18n.t(`specialties.${specialty}`, { defaultValue: specialty }) : "",
        };
    }), [data]);
    const filtered = useMemo(() => {
        const needle = q.trim().toLocaleLowerCase("az");
        return rows.filter((r) => (!countries.length || countries.includes(r.country)) &&
            (!needle || [r.name, ...Object.values(r.texts)].some((n) => n.toLocaleLowerCase("az").includes(needle))));
    }, [rows, params.toString()]); // eslint-disable-line react-hooks/exhaustive-deps
    const update = (changes) => setParams((prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([k, v]) => { const val = Array.isArray(v) ? v.join(",") : v; if (val) next.set(k, val); else next.delete(k); });
        if (!("page" in changes)) next.delete("page");
        return next;
    }, { replace: true });
    const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const page = Math.min(pageCount, Math.max(1, Number(params.get("page")) || 1));
    const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const anyFilter = countries.length > 0 || q;

    return (
        <div className="cms-page cms-clinics">
            <title>Rəylər | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Rəylər</h1>
                    <p aria-live="polite">{isLoading ? "Yüklənir…" : `${rows.length} rəy · saytda yalnız təsdiqlənmiş rəylər göstərilir`}</p>
                </div>
                <div className="cms-head__tools">
                    <SearchBox value={q} onChange={(v) => update({ q: v })} placeholder="Ad və ya mətn üzrə axtar" label="Rəy axtar" />
                    <Link to="/admin/reviews/new" className="cms-btn cms-btn--primary cms-btn--md"><PlusIcon size={20} />Yeni rəy</Link>
                </div>
            </div>

            {/* Type tabs: every API review is a text review (no video field yet). */}
            <nav className="ds-tabs cms-extras-tabs" aria-label="Rəy növü">
                <span className="ds-tabs__tab active" aria-current="page">Hamısı{isLoading ? "" : ` · ${rows.length}`}</span>
                <span className="ds-tabs__tab" aria-disabled="true">Mətn rəy{isLoading ? "" : ` · ${rows.length}`}</span>
                <span className="ds-tabs__tab" aria-disabled="true" title="Video rəy sahəsi backend-də əlavə olunanda">Video rəy · 0</span>
            </nav>
            <SavedAlert text={state?.flash ?? ""} />

            <section className="cms-card cms-filters" aria-label="Filtrlər">
                <div className="cms-filters__row">
                    <span className="cms-filters__title cms-filters__title--always">Filtrlər</span>
                    <FilterSelect label="Ölkə" options={COUNTRY_KEYS.map((k) => ({ value: k, label: countryName(k) }))} value={countries} onChange={(v) => update({ country: v })} />
                    {/* Specialty, type and status are not in the API yet. */}
                    <FilterSelect label="İstiqamət" options={[]} value={[]} onChange={() => {}} />
                    <FilterSelect label="Növ" options={[{ value: "text", label: "Mətn rəy" }]} value={[]} onChange={() => {}} />
                    <FilterSelect label="Status" options={[{ value: "published", label: "Dərc olunub" }]} value={[]} onChange={() => {}} />
                </div>
                <p className="cms-panel__hint">«Ölkə» müalicə ölkəsidir; backend bu sahəni əlavə edənə qədər ölkə seçəndə nəticə olmayacaq.</p>
            </section>

            {isError ? (
                <div className="cms-card cms-empty">
                    <h2>Rəyləri yükləmək alınmadı</h2>
                    <p>Bağlantını yoxlayın və yenidən cəhd edin.</p>
                    <button type="button" className="cms-btn cms-btn--outline" onClick={refetch}>Yenidən yüklə</button>
                </div>
            ) : (
                <div className="cms-card cms-table-card">
                    <table className="cms-table cms-clinic-table">
                        <caption className="visually-hidden">Rəylər</caption>
                        <thead>
                            <tr>
                                <th scope="col" className="cms-col-thumb"><span className="visually-hidden">Şəkil</span></th>
                                <th scope="col">Rəy · İstiqamət</th>
                                <th scope="col">Ölkə</th>
                                <th scope="col" className="cms-col-wide">Növ</th>
                                <th scope="col" className="cms-col-wide">Təsdiqli reytinq</th>
                                <th scope="col" className="cms-col-wide">Tərcümələr</th>
                                <th scope="col">Status</th>
                                <th scope="col" className="cms-col-action"><span className="visually-hidden">Keçid</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading && Array.from({ length: 6 }, (_, i) => (
                                <tr key={`sk-${i}`} className="cms-table__skeleton" aria-hidden="true"><td colSpan={8}><span /></td></tr>
                            ))}
                            {pageRows.map((row) => (
                                <tr key={row.id}>
                                    <td className="cms-col-thumb"><span className="cms-thumb">{row.image && <img src={VIEW_CARD_IMAGES + row.image} alt="" loading="lazy" decoding="async" width="64" height="48" />}</span></td>
                                    <td>
                                        <span className="cms-cell-title">{row.name}</span>
                                        <span className="cms-cell-sub">İstiqamət: {row.specialty || "—"}{row.patientCountry ? ` · Pasiyent: ${row.patientCountry}` : ""}</span>
                                        <span className="cms-cell-meta">{["Mətn rəy", row.patientCountry].filter(Boolean).join(" · ")}</span>
                                    </td>
                                    <td className="cms-col-country">{row.country ? countryName(row.country) : <span className="cms-missing" title="Müalicə ölkəsi backend-də əlavə olunmayıb">—</span>}</td>
                                    <td className="cms-col-wide">Mətn rəy</td>
                                    <td className="cms-col-wide"><span className="cms-missing" title="Təsdiqli reytinq yoxdur">—</span></td>
                                    <td className="cms-col-wide"><LocaleBadges values={row.texts} /></td>
                                    <td className="cms-col-status"><span className="cms-publish">Dərc olunub</span></td>
                                    <td className="cms-col-action">
                                        <Link to={`/admin/reviews/${row.id}`} className="cms-more" aria-label={`${row.name}: redaktə et`}>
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
                            <h2>{anyFilter ? "Nəticə tapılmadı" : "Hələ rəy yoxdur"}</h2>
                            <p>{anyFilter ? "Bu filtrə uyğun rəy yoxdur." : "İlk rəyi əlavə edin."}</p>
                            {anyFilter
                                ? <button type="button" className="cms-btn cms-btn--outline" onClick={() => setParams({}, { replace: true })}>Filtri sıfırla</button>
                                : <Link to="/admin/reviews/new" className="cms-btn cms-btn--primary">Yeni rəy</Link>}
                        </div>
                    )}
                    {filtered.length > PAGE_SIZE && (
                        <div className="cms-table-card__foot">
                            <Pagination page={page} pageCount={pageCount}
                                summary={`${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + pageRows.length} / ${filtered.length} rəy`}
                                onPage={(p) => { update({ page: p > 1 ? String(p) : "" }); window.scrollTo({ top: 0 }); }} />
                        </div>
                    )}
                </div>
            )}
            <p className="cms-panel__hint">Reytinq yalnız təsdiqlənmiş mənbə olduqda göstərilir; hazırda heç bir qeyddə təsdiqli reytinq yoxdur (—).</p>
        </div>
    );
}

export default ReviewList;
