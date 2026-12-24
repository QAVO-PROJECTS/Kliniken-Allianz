import { Link } from "react-router-dom";
import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { moveItem, useSortable } from "../../../components/admin/cms/useSortable.js";
import { ChevronDownSmIcon, ChevronUpIcon, PenIcon, ReorderIcon } from "../../../components/admin/CmsIcons.jsx";
import { breakable, catalog, countryPath, pad2, specialtyCount, useCatalog } from "./catalogModel.js";
import { LoadError, PreviewAlert, SavedAlert } from "./SaveFeedback.jsx";
import { useCatalogSave } from "./useCatalogSave.jsx";
import "./countries.scss";

/** Figma "CMS — Ölkələr · Siyahı" (221:30388 · unsaved 221:30658 · tablet 225:34970 · mobile 225:35117). */
function CountryList() {
    const { draft, ready, failed, refetch, retrying } = useCatalog();
    const { bar, saved } = useCatalogSave();

    const move = (from, to) => {
        if (to < 0 || to >= draft.length) return;
        const name = draft[from].names.az;
        catalog.update((d) => moveItem(d, from, to), `${name} → sıra ${pad2(to + 1)}. İstiqamətlər menyusu bu sıraya görə dəyişəcək.`);
    };
    const toggle = (index, active) => {
        const name = draft[index].names.az;
        catalog.update((d) => { d[index].active = active; return d; },
            active
                ? `${name} aktiv edildi — yadda saxladıqdan sonra saytda İstiqamətlər menyusunda göstəriləcək.`
                : `${name} deaktiv edildi — yadda saxladıqdan sonra saytda İstiqamətlər menyusunda göstərilməyəcək.`);
    };
    const { dragging, handleProps } = useSortable(move);

    return (
        <div className="cms-page">
            <title>Ölkələr | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Ölkələr</h1>
                    <p>{ready ? `${draft.length} ölkə · ` : ""}İstiqamətlər menyusu və müraciət formasındakı ölkə seçimi bu sıraya əsaslanır</p>
                </div>
            </div>

            <PreviewAlert />
            <SavedAlert text={saved} />

            <section className="cms-card cms-panel" aria-labelledby="countries-title">
                <div className="cms-panel__titles">
                    <h2 id="countries-title">Ölkə siyahısı</h2>
                    <p className="cms-panel__hint">Sıranı dəyişmək üçün tutacaqdan sürüşdürün və ya ↑ / ↓ düymələrindən istifadə edin. Redaktə üçün ✎ seçin.</p>
                </div>

                {!ready ? (
                    failed ? <LoadError onRetry={refetch} busy={retrying} /> : <div className="cms-sort-skeleton" aria-busy="true" />
                ) : (
                    <div className="cms-sort" data-sort-list role="table" aria-label="Ölkələr">
                        <div className="cms-sort__head" role="row">
                            <span role="columnheader" className="cms-sort__c-handle"><span className="visually-hidden">Tutacaq</span></span>
                            <span role="columnheader" className="cms-sort__c-order">Sıra</span>
                            <span role="columnheader" className="cms-sort__c-name">Ölkə</span>
                            <span role="columnheader" className="cms-sort__c-slug">Slug</span>
                            <span role="columnheader" className="cms-sort__c-info">İxtisaslar</span>
                            <span role="columnheader" className="cms-sort__c-locales">Tərcümələr</span>
                            <span role="columnheader" className="cms-sort__c-active">Aktiv</span>
                            <span role="columnheader" className="cms-sort__c-actions">Əməliyyatlar</span>
                        </div>
                        {draft.map((country, i) => (
                            <div key={country.key} role="row" data-sort-item className={`cms-sort__row${dragging === i ? " is-dragging" : ""}${country.active ? "" : " is-off"}`}>
                                <span role="cell" className="cms-sort__c-handle">
                                    <button type="button" className="cms-handle" aria-label={`${country.names.az}: sürüşdürərək və ya ↑ / ↓ ilə sıranı dəyiş`} {...handleProps(i)}>
                                        <ReorderIcon size={20} />
                                    </button>
                                </span>
                                <span role="cell" className="cms-sort__c-order">{pad2(i + 1)}</span>
                                <span role="cell" className="cms-sort__c-name">{country.names.az}</span>
                                <span role="cell" className="cms-sort__c-slug">{countryPath(country)}</span>
                                <span role="cell" className="cms-sort__c-info">{specialtyCount(country)}</span>
                                <span role="cell" className="cms-sort__c-locales"><LocaleBadges values={country.names} /></span>
                                <span role="cell" className="cms-sort__c-meta">
                                    {[countryPath(country), specialtyCount(country), missingLocales(country.names)].filter(Boolean).map(breakable).join(" · ")}
                                </span>
                                <span role="cell" className="cms-sort__c-active">
                                    <CmsToggle checked={country.active} onChange={(v) => toggle(i, v)} label={country.active ? "Aktiv" : "Deaktiv"} srLabel={`${country.names.az} aktivdir`} />
                                </span>
                                <span role="cell" className="cms-sort__c-actions">
                                    <button type="button" className="cms-icon-btn cms-only-wide" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`${country.names.az}: yuxarı köçür`}>
                                        <ChevronUpIcon />
                                    </button>
                                    <button type="button" className="cms-icon-btn cms-only-wide" onClick={() => move(i, i + 1)} disabled={i === draft.length - 1} aria-label={`${country.names.az}: aşağı köçür`}>
                                        <ChevronDownSmIcon />
                                    </button>
                                    <Link to={`/admin/countries/${country.key}`} className="cms-icon-btn" aria-label={`${country.names.az}: redaktə et`}>
                                        <PenIcon />
                                    </Link>
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </section>
            {bar}
        </div>
    );
}

export default CountryList;
