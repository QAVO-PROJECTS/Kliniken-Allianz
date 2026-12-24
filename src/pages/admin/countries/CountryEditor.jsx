import { useId, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import { useReorderSpecialtiesMutation } from "../../../api/userApi.js";
import ConfirmDialog from "../../../components/admin/ConfirmDialog/index.jsx";
import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import { missingLocales } from "../../../components/admin/cms/locales.js";
import { moveItem } from "../../../components/admin/cms/useSortable.js";
import { AlertIcon, ArrowLeftIcon } from "../../../components/admin/CmsIcons.jsx";
import { SLUG_PATTERN, catalog, catalogErrorText, countryPath, differsFromIa, pad2, specialtyCount, useCatalog } from "./catalogModel.js";
import { LoadError, PreviewAlert, SavedAlert } from "./SaveFeedback.jsx";
import { useCatalogSave } from "./useCatalogSave.jsx";
import SpecialtyDrawer from "./SpecialtyDrawer.jsx";
import SpecialtyTable from "./SpecialtyTable.jsx";
import "./countries.scss";

const LANG_LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

/** Figma "CMS — Ölkə redaktoru" (222:30895 · Azerbaijan 223:33164 · tablet 225:35193 · mobile 225:35533). */
function CountryEditor() {
    const { key } = useParams();
    const { draft, saved, ready, dirty, failed, refetch, retrying } = useCatalog();
    const { bar, saved: savedText } = useCatalogSave();
    const [lng, setLng] = useState("az");
    const [drawer, setDrawer] = useState(null);
    const [reorderSpecialties, { isLoading: restoring }] = useReorderSpecialtiesMutation();
    // "İlkin sıranı bərpa et" waiting for a yes (there are unsaved edits): { listKey, label }.
    const [confirmRestore, setConfirmRestore] = useState(null);
    const [restoreNote, setRestoreNote] = useState({ ok: "", error: "" });
    const id = useId();

    if (!ready) {
        return (
            <div className="cms-page">
                {failed ? <LoadError card onRetry={refetch} busy={retrying} /> : <div className="cms-card cms-sort-skeleton" aria-busy="true" />}
            </div>
        );
    }

    const index = draft.findIndex((c) => c.key === key);
    const country = draft[index];
    if (!country) {
        return (
            <div className="cms-page">
                <div className="cms-card cms-empty">
                    <h1>Ölkə tapılmadı</h1>
                    <p>Bu ünvanda ölkə yoxdur.</p>
                    <Link to="/admin/countries" className="cms-btn cms-btn--outline">Siyahıya qayıt</Link>
                </div>
            </div>
        );
    }
    const savedCountry = saved.find((c) => c.key === key);
    const name = country.names.az || savedCountry?.names.az || "Ölkə";

    const edit = (fn, change = `${name} məlumatları dəyişdirildi.`) =>
        catalog.update((d) => { fn(d.find((c) => c.key === key), d); return d; }, change);

    const slugError = !country.slug.trim() ? "Slug daxil edin."
        : !SLUG_PATTERN.test(country.slug) ? "Yalnız kiçik latın hərfləri, rəqəm və tire istifadə edin."
            : draft.some((c) => c.key !== key && c.slug === country.slug) ? "Bu slug artıq istifadə olunur." : "";
    const nameError = country.names.az.trim() ? "" : "Ölkə adını daxil edin.";

    const moveCountry = (to) => {
        const target = Math.min(draft.length, Math.max(1, Number(to) || 1)) - 1;
        if (target === index) return;
        catalog.update((d) => moveItem(d, index, target), `${name} → sıra ${pad2(target + 1)}. İstiqamətlər menyusu bu sıraya görə dəyişəcək.`);
    };

    // The design's IA v1.0 order, written at once (PUT /Specialty/reorder-specialties with resetToDefault),
    // then the catalog is loaded again; unsaved edits were confirmed away before.
    const restore = async ({ listKey, label }) => {
        if (restoring) return;
        setRestoreNote({ ok: "", error: "" });
        try {
            await reorderSpecialties({ countryId: key, resetToDefault: true, group: listKey === "other" ? "Other" : "Main" }).unwrap();
            const fresh = await refetch();
            if (!fresh.isError && Array.isArray(fresh.data?.data)) {
                catalog.replace(fresh.data.data);
                setRestoreNote({ ok: `${label}: ilkin (IA v1.0) sıra bərpa edildi.`, error: "" });
            } else {
                setRestoreNote({ ok: "", error: "Sıra bərpa edildi, amma siyahını yenidən yükləmək alınmadı. Səhifəni yeniləyin." });
            }
        } catch (error) {
            setRestoreNote({ ok: "", error: catalogErrorText(error, draft) });
        } finally {
            setConfirmRestore(null);
        }
    };

    const listHandlers = (listKey, label) => ({
        onMove: (from, to) => {
            const list = country[listKey];
            if (to < 0 || to >= list.length) return;
            edit((c) => { c[listKey] = moveItem(c[listKey], from, to); }, `${list[from].names.az} → sıra ${pad2(to + 1)} (${label}).`);
        },
        onToggle: (i, active, fixed) => {
            if (fixed) {
                edit((c) => { c.otherGroup.active = active; }, `«Digər» qrupu ${active ? "aktiv" : "deaktiv"} edildi.`);
                return;
            }
            const item = country[listKey][i];
            edit((c) => { c[listKey][i].active = active; }, `${item.names.az} ${active ? "aktiv edildi — saytda göstəriləcək" : "deaktiv edildi — saytda göstərilməyəcək"}.`);
        },
        onEdit: (i, fixed) => setDrawer(fixed ? { listKey: "otherGroup", groupOnly: true } : { listKey, index: i }),
        onAdd: () => setDrawer({ listKey, index: null }),
        // Figma 222:32158: shown once the saved order is not the IA one (an unsaved move is undone with "Ləğv et").
        onRestore: differsFromIa(key, listKey, savedCountry?.[listKey])
            ? () => (dirty ? setConfirmRestore({ listKey, label }) : restore({ listKey, label }))
            : undefined,
    });

    const saveDrawer = (value, position) => {
        const { listKey, index: i, groupOnly } = drawer;
        if (groupOnly) {
            edit((c) => { c.otherGroup = { ...c.otherGroup, names: value.names, active: value.active }; }, "«Digər» qrupu yeniləndi.");
        } else if (i === null) {
            edit((c) => {
                const item = { id: `new-${Date.now()}`, ...value, isNew: true };
                c[listKey] = moveItem([...c[listKey], item], c[listKey].length, position);
            }, `Yeni ixtisas əlavə edildi: ${value.names.az} (sıra ${pad2(position + 1)}).`);
        } else {
            edit((c) => {
                c[listKey][i] = { ...c[listKey][i], ...value };
                c[listKey] = moveItem(c[listKey], i, position);
            }, `${value.names.az} yeniləndi.`);
        }
        setDrawer(null);
    };

    const drawerItem = drawer && (drawer.groupOnly
        ? { id: "other", slug: "", ...country.otherGroup }
        : drawer.index === null ? null : country[drawer.listKey][drawer.index]);
    const groupLabel = drawer?.listKey === "other" ? "Digər qrupu" : drawer?.groupOnly ? "Qrup" : country.other ? "Əsas ixtisaslar" : "İxtisaslar";
    const tail = country.other ? { id: "other-group", slug: "other", note: `Qrup · ${country.other.length} ixtisas`, ...country.otherGroup } : null;

    return (
        <div className="cms-page">
            <title>{`${name} | Ölkələr | Kliniken Allianz CMS`}</title>
            <nav className="cms-crumbs" aria-label="Breadcrumb">
                <ol>
                    <li><Link to="/admin/countries">Ölkələr</Link></li>
                    <li aria-current="page">{name}</li>
                </ol>
            </nav>

            <div className="cms-head cms-head--top">
                <div className="cms-head__text">
                    <div className="cms-head__title">
                        <h1>{name}</h1>
                        <CmsToggle
                            checked={country.active}
                            onChange={(v) => edit((c) => { c.active = v; }, `${name} ${v ? "aktiv edildi — saytda İstiqamətlər menyusunda göstəriləcək" : "deaktiv edildi — saytda İstiqamətlər menyusunda göstərilməyəcək"}.`)}
                            label={country.active ? "Aktiv" : "Deaktiv"}
                            srLabel={`${name} aktivdir`}
                        />
                    </div>
                    <p>Ölkə redaktoru · {countryPath(country)} · {specialtyCount(country)}</p>
                </div>
                <Link to="/admin/countries" className="cms-btn cms-btn--outline">
                    <ArrowLeftIcon size={20} />Siyahıya qayıt
                </Link>
            </div>

            <PreviewAlert />
            <SavedAlert text={restoreNote.ok || savedText} />
            {restoreNote.error && (
                <div className="cms-alert cms-alert--danger" role="alert">
                    <AlertIcon size={18} />
                    <div>
                        <strong>İlkin sıranı bərpa etmək alınmadı</strong>
                        <p>{restoreNote.error}</p>
                    </div>
                </div>
            )}

            <div className="cms-country-grid">
                <section className="cms-card cms-panel" aria-labelledby={`${id}-info`}>
                    <h2 id={`${id}-info`}>Ölkə məlumatları</h2>
                    <div className="cms-form">
                        <div className="cms-input">
                            <label htmlFor={`${id}-name`}>Ad (AZ) <span className="cms-req" aria-hidden="true">*</span></label>
                            <input id={`${id}-name`} value={country.names.az} onChange={(e) => edit((c) => { c.names.az = e.target.value; })}
                                aria-required aria-invalid={nameError ? true : undefined} aria-describedby={`${id}-name-hint`} />
                            {nameError
                                ? <p className="cms-field-error" id={`${id}-name-hint`}><AlertIcon size={16} />{nameError}</p>
                                : <p className="cms-input__hint" id={`${id}-name-hint`}>İctimai saytda göstərilən ad</p>}
                        </div>
                        <div className="cms-input">
                            <label htmlFor={`${id}-slug`}>Slug <span className="cms-req" aria-hidden="true">*</span></label>
                            <input id={`${id}-slug`} value={country.slug} spellCheck={false} autoCapitalize="none"
                                onChange={(e) => edit((c) => { c.slug = e.target.value.toLowerCase(); })}
                                aria-required aria-invalid={slugError ? true : undefined} aria-describedby={`${id}-slug-hint`} />
                            {slugError
                                ? <p className="cms-field-error" id={`${id}-slug-hint`}><AlertIcon size={16} />{slugError}</p>
                                : <p className="cms-input__hint" id={`${id}-slug-hint`}>URL: {countryPath(country)} · kiçik hərf, tire ilə</p>}
                        </div>
                        <div className="cms-input">
                            <label htmlFor={`${id}-order`}>Sıra</label>
                            <input id={`${id}-order`} key={index} type="number" inputMode="numeric" min={1} max={draft.length}
                                defaultValue={index + 1} onBlur={(e) => moveCountry(e.target.value)}
                                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); moveCountry(e.currentTarget.value); } }}
                                aria-describedby={`${id}-order-hint`} />
                            <p className="cms-input__hint" id={`${id}-order-hint`}>İstiqamətlər menyusunda mövqe (1–{draft.length})</p>
                        </div>
                        <div className="cms-only-wide">
                            <CmsToggle
                                checked={country.active}
                                onChange={(v) => edit((c) => { c.active = v; }, `${name} ${v ? "aktiv" : "deaktiv"} edildi.`)}
                                label="Aktiv — saytda və müraciət formasında göstərilir"
                            />
                        </div>
                    </div>
                </section>

                <section className="cms-card cms-panel" aria-labelledby={`${id}-tr`}>
                    <h2 id={`${id}-tr`}>Tərcümələr</h2>
                    <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(country.names[l]?.trim())}>
                        <div className="cms-form">
                            <div className="cms-input">
                                <label htmlFor={`${id}-tr-name-${lng}`}>Ölkə adı ({LANG_LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                <input id={`${id}-tr-name-${lng}`} value={country.names[lng] ?? ""} dir={lng === "ar" ? "rtl" : undefined}
                                    onChange={(e) => edit((c) => { c.names[lng] = e.target.value; })} />
                            </div>
                            <div className="cms-input">
                                <label htmlFor={`${id}-tr-desc-${lng}`}>Qısa təsvir ({LANG_LABEL[lng]})</label>
                                <textarea id={`${id}-tr-desc-${lng}`} rows={3} value={country.descriptions[lng] ?? ""} dir={lng === "ar" ? "rtl" : undefined}
                                    onChange={(e) => edit((c) => { c.descriptions[lng] = e.target.value; })} aria-describedby={`${id}-tr-hint`} />
                                <p className="cms-input__hint" id={`${id}-tr-hint`}>Ölkə səhifəsinin başlığı üstündəki qısa mətn</p>
                            </div>
                            <div className="cms-locale-row">
                                <LocaleBadges values={country.names} />
                                <span>{missingLocales(country.names) || "Bütün dillər doldurulub"}</span>
                            </div>
                        </div>
                    </LangTabs>
                </section>
            </div>

            <SpecialtyTable
                id={`${id}-main`}
                title={country.other ? "Əsas ixtisaslar" : "İxtisaslar"}
                hint={country.other
                    ? `${country.main.length} ixtisas + «Digər» qrupu (həmişə sonuncu). Tutacaqla sürüşdürün və ya ↑ / ↓ istifadə edin.`
                    : `${country.main.length} ixtisas · təkrarlanan kateqoriya yoxdur. Tutacaqla sürüşdürün və ya ↑ / ↓ istifadə edin.`}
                items={country.main}
                showNote={Boolean(country.other)}
                tail={tail}
                {...listHandlers("main", country.other ? "Əsas ixtisaslar" : "İxtisaslar")}
            />

            {country.other && (
                <SpecialtyTable
                    id={`${id}-other`}
                    title="Digər qrupu"
                    hint={`Ayrıca qrup — saytda «Digər» açıldıqda göstərilir · ${country.other.length} ixtisas · əsas siyahı ilə təkrarlanmır.`}
                    items={country.other}
                    slugPrefix="other/"
                    addLabel="Digər qrupuna əlavə et"
                    {...listHandlers("other", "Digər qrupu")}
                />
            )}

            {drawer && (
                <SpecialtyDrawer
                    country={country}
                    listKey={drawer.groupOnly ? "main" : drawer.listKey}
                    item={drawerItem}
                    index={drawer.index ?? 0}
                    count={drawer.groupOnly ? 1 : country[drawer.listKey].length}
                    groupLabel={groupLabel}
                    groupOnly={drawer.groupOnly}
                    onSave={saveDrawer}
                    onClose={() => setDrawer(null)}
                />
            )}
            <ConfirmDialog
                open={Boolean(confirmRestore)}
                tone="primary"
                icon={RotateCcw}
                title="İlkin sıra bərpa olunsun?"
                description="Sıra dərhal yadda saxlanılır. Yadda saxlanmamış dəyişikliklər ləğv olunacaq."
                cancelLabel="Ləğv et" confirmLabel="Bərpa et" loadingLabel="Bərpa olunur…" loading={restoring}
                onCancel={() => setConfirmRestore(null)}
                onConfirm={() => restore(confirmRestore)}
            />
            {bar}
        </div>
    );
}

export default CountryEditor;
