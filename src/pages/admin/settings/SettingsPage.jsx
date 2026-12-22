import { useEffect, useId, useState } from "react";
import { Link, NavLink, useParams } from "react-router-dom";
import { useGetAllClinicQuery, useGetAllSanatoriumQuery } from "../../../api/userApi.js";
import { COUNTRIES } from "../../../config/countries.js";
import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { AlertIcon, PenIcon } from "../../../components/admin/CmsIcons.jsx";
import { pad2 } from "../countries/catalogModel.js";
import { BLOCKED_REASON, DESCRIPTION_MAX, SETTINGS_API_READY, TABS, TITLE_MAX, settings, useSettings } from "./settingsModel.js";
import "../../../components/ds/ds.scss";
import "../extras/extras.scss";
import "../processes/processes.scss";
import "../clinics/clinics.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

/** Figma "CMS — Ayarlar" (245:52558 metrics · 245:52854 WhatsApp · 245:53153 SEO · 245:53440 translations · tablet/mobile 245:53751…). */
function SettingsPage() {
    const { tab = "metrics" } = useParams();
    const current = TABS.find((t) => t.key === tab) ?? TABS[0];
    const { draft, ready, dirty, change } = useSettings();

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    return (
        <div className="cms-page cms-clinic-form">
            <title>{`${current.label} | Ayarlar | Kliniken Allianz CMS`}</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Ayarlar</h1>
                    <p>{current.lead}</p>
                </div>
            </div>
            <nav className="ds-tabs cms-extras-tabs" aria-label="Ayarlar bölmələri">
                {TABS.map((t) => <NavLink key={t.key} to={`/admin/settings/${t.key}`} className="ds-tabs__tab">{t.label}</NavLink>)}
            </nav>
            <div className="cms-alert cms-alert--warning">
                <AlertIcon size={18} />
                <div>
                    <strong>Yalnız önizləmə</strong>
                    <p>Ayarların API-si backend-də hələ yoxdur. Dəyərlər saytın hazırkı vəziyyətindəndir; dəyişikliklər yadda saxlanmır.</p>
                </div>
            </div>

            {!ready ? <div className="cms-card cms-sort-skeleton" aria-busy="true" /> : (
                <>
                    {current.key === "metrics" && <Metrics draft={draft} />}
                    {current.key === "whatsapp" && <WhatsApp draft={draft} />}
                    {current.key === "seo" && <Seo draft={draft} />}
                    {current.key === "translations" && <Languages draft={draft} />}
                </>
            )}

            {dirty && (
                <UnsavedBar message={change || "Yadda saxlanmamış dəyişikliklər var."} onCancel={() => settings.reset()} onSave={() => {}}
                    canSave={SETTINGS_API_READY} blockedReason={BLOCKED_REASON} />
            )}
        </div>
    );
}

/** Left column of cards (Figma master list). */
function MasterList({ title, items, selected, onSelect, footnote }) {
    const id = useId();
    return (
        <section className="cms-card cms-panel" aria-labelledby={id}>
            <h2 id={id}>{title}</h2>
            <ul className="cms-steps">
                {items.map((it, i) => (
                    <li key={it.key} className={`cms-step${i === selected ? " is-selected" : ""}`}>
                        <span className="cms-step__text">
                            <strong>{it.title}</strong>
                            <span>{it.sub}</span>
                            {it.badge}
                        </span>
                        {it.toggle}
                        <button type="button" className="cms-icon-btn" onClick={() => onSelect(i)} aria-pressed={i === selected} aria-label={`${it.title}: redaktə et`}><PenIcon /></button>
                    </li>
                ))}
            </ul>
            {footnote && <p className="cms-panel__hint">{footnote}</p>}
        </section>
    );
}

const Status = ({ on, labelOn = "Dərc olunub", labelOff = "Deaktiv" }) => (
    <span className={on ? "cms-publish" : "cms-delivery cms-delivery--off"} style={{ alignSelf: "flex-start", marginTop: 6 }}>{on ? labelOn : labelOff}</span>
);

function Metrics({ draft }) {
    const [sel, setSel] = useState(0);
    const [lng, setLng] = useState("az");
    const id = useId();
    const { data: clinics } = useGetAllClinicQuery();
    const { data: sanatoriums } = useGetAllSanatoriumQuery();
    const values = {
        countries: COUNTRIES.length,
        hospitals: clinics?.data?.length ?? "…",
        sanatoriums: sanatoriums?.data?.length ?? "…",
        languages: draft.languages.filter((l) => l.active).length,
    };
    const m = draft.metrics[sel];
    const edit = (fn, msg) => settings.update((d) => { fn(d.metrics[sel]); return d; }, msg);

    return (
        <div className="cms-process">
            <MasterList
                title={`Göstəricilər · ${draft.metrics.length}`}
                items={draft.metrics.map((x) => ({ key: x.key, title: x.label.az, sub: `Haqqımızda · dəyər: ${values[x.auto]} · ${x.source}`, badge: <Status on={x.show} /> }))}
                selected={sel}
                onSelect={setSel}
                footnote="Rəqəmlər saytda avtomatik hesablanır: ölkələr, tərəfdaş xəstəxana və sanatoriyaların sayı, aktiv dillər."
            />
            <section className="cms-card cms-panel" aria-labelledby={`${id}-ed`}>
                <h2 id={`${id}-ed`}>{m.label.az}</h2>
                <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(m.label[l].trim())}>
                    <div className="cms-input">
                        <label htmlFor={`${id}-l-${lng}`}>Etiket ({LABEL[lng]}) <span className="cms-req" aria-hidden="true">*</span></label>
                        <input id={`${id}-l-${lng}`} value={m.label[lng]} dir={lng === "ar" ? "rtl" : undefined} onChange={(e) => edit((x) => { x.label[lng] = e.target.value; }, "Göstərici etiketi dəyişdirildi.")} />
                    </div>
                </LangTabs>
                <div className="cms-form">
                    <div className="cms-input">
                        <label htmlFor={`${id}-v`}>Dəyər</label>
                        <input id={`${id}-v`} value={values[m.auto]} readOnly aria-describedby={`${id}-v-hint`} />
                        <p className="cms-input__hint" id={`${id}-v-hint`}>Avtomatik: {m.source} əsasında hesablanır; əl ilə rəqəm yazılmır</p>
                    </div>
                    <div className="cms-input">
                        <label htmlFor={`${id}-d`}>Yoxlanma tarixi</label>
                        <input id={`${id}-d`} type="date" value={m.checkedAt} onChange={(e) => edit((x) => { x.checkedAt = e.target.value; }, "Yoxlanma tarixi dəyişdirildi.")} />
                    </div>
                    <div className="cms-toggle-row">
                        <span>Saytda göstər</span>
                        <CmsToggle checked={m.show} srLabel="Saytda göstər" onChange={(v) => edit((x) => { x.show = v; }, `${m.label.az} ${v ? "göstəriləcək" : "gizlədiləcək"}.`)} />
                    </div>
                </div>
            </section>
        </div>
    );
}

function WhatsApp({ draft }) {
    const [sel, setSel] = useState(0);
    const [lng, setLng] = useState("az");
    const id = useId();
    const t = draft.whatsapp.templates[sel];
    const preview = (t.message[lng] || "").replace(/\{səhifə\}/g, t.title).replace(/\{(klinika|sanatoriya|məqalə|ixtisas)\}/g, "…");

    return (
        <div className="cms-process">
            <MasterList
                title={`Şablonlar · ${draft.whatsapp.templates.length}`}
                items={draft.whatsapp.templates.map((x) => ({ key: x.key, title: x.title, sub: x.scope, badge: <Status on={Boolean(x.message.az.trim())} labelOff="Mətn yoxdur" /> }))}
                selected={sel}
                onSelect={setSel}
                footnote="Hazırda saytdakı WhatsApp düymələri söhbəti mətnsiz açır. Şablon yazılanda müraciətçinin mesajı əvvəlcədən doldurulacaq."
            />
            <section className="cms-card cms-panel" aria-labelledby={`${id}-ed`}>
                <h2 id={`${id}-ed`}>{t.title}</h2>
                <div className="cms-input">
                    <label htmlFor={`${id}-n`}>WhatsApp nömrəsi</label>
                    <input id={`${id}-n`} value={draft.whatsapp.number} readOnly aria-describedby={`${id}-n-hint`} />
                    <p className="cms-input__hint" id={`${id}-n-hint`}>Yalnız oxunur · <Link to="/admin/pages/contact">Əlaqə səhifəsindən</Link> gəlir</p>
                </div>
                <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(t.message[l].trim())}>
                    <div className="cms-input">
                        <label htmlFor={`${id}-m-${lng}`}>Mesaj şablonu ({LABEL[lng]})</label>
                        <textarea id={`${id}-m-${lng}`} rows={4} value={t.message[lng]} dir={lng === "ar" ? "rtl" : undefined}
                            placeholder="Salam! Saytda «{səhifə}» səhifəsinə baxıram, ətraflı məlumat almaq istəyirəm."
                            onChange={(e) => settings.update((d) => { d.whatsapp.templates[sel].message[lng] = e.target.value; return d; }, `${t.title} şablonu dəyişdirildi.`)}
                            aria-describedby={`${id}-m-hint`} />
                        <p className="cms-input__hint" id={`${id}-m-hint`}>Dəyişənlər: {"{səhifə}"}, {"{ixtisas}"} · şəxsi məlumat daxil edilmir</p>
                    </div>
                </LangTabs>
                {preview && (
                    <div className="cms-wa-preview" dir={lng === "ar" ? "rtl" : undefined}>
                        <p className="cms-post-card__eyebrow">Önizləmə</p>
                        <p>{preview}</p>
                    </div>
                )}
                <LocaleBadges values={t.message} />
            </section>
        </div>
    );
}

function Seo({ draft }) {
    const [sel, setSel] = useState(0);
    const [lng, setLng] = useState("az");
    const id = useId();
    const r = draft.seo[sel];
    const edit = (fn, msg) => settings.update((d) => { fn(d.seo[sel]); return d; }, msg);
    const tLen = r.title[lng].length;
    const dLen = r.description[lng].length;

    return (
        <div className="cms-process">
            <MasterList
                title="Route-lar"
                items={draft.seo.map((x) => ({
                    key: x.key,
                    title: `${x.path} · ${x.name}${x.index ? "" : " · noindex"}`,
                    sub: x.locked ? "CMS · həmişə bağlı" : `Başlıq ${x.title.az.length}/${TITLE_MAX} · Təsvir ${x.description.az.length}/${DESCRIPTION_MAX}`,
                    badge: <Status on={x.index} labelOn="İndekslənir" labelOff="İndeksləmə bağlı" />,
                }))}
                selected={sel}
                onSelect={setSel}
                footnote="Klinika, sanatoriya, tur və bloq səhifələrinin meta məlumatı öz başlıq və təsvirindən avtomatik qurulur."
            />
            <section className="cms-card cms-panel" aria-labelledby={`${id}-ed`}>
                <h2 id={`${id}-ed`}>{r.path} · {r.name}</h2>
                {r.locked ? (
                    <p className="cms-panel__hint">CMS səhifələri axtarış sistemlərində həmişə bağlıdır (noindex, nofollow); dəyişdirilmir.</p>
                ) : (
                    <>
                        <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(r.title[l].trim() && r.description[l].trim())}>
                            <div className="cms-form">
                                <div className="cms-input">
                                    <label htmlFor={`${id}-t-${lng}`}>Meta başlıq ({LABEL[lng]})</label>
                                    <input id={`${id}-t-${lng}`} value={r.title[lng]} dir={lng === "ar" ? "rtl" : undefined} aria-invalid={tLen > TITLE_MAX ? true : undefined}
                                        onChange={(e) => edit((x) => { x.title[lng] = e.target.value; }, "Meta başlıq dəyişdirildi.")} aria-describedby={`${id}-t-hint`} />
                                    <p className={tLen > TITLE_MAX ? "cms-field-error" : "cms-input__hint"} id={`${id}-t-hint`}>{tLen} / {TITLE_MAX} simvol{tLen > TITLE_MAX ? " — qısaldın" : ""}</p>
                                </div>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-d-${lng}`}>Meta təsvir ({LABEL[lng]})</label>
                                    <textarea id={`${id}-d-${lng}`} rows={3} value={r.description[lng]} dir={lng === "ar" ? "rtl" : undefined} aria-invalid={dLen > DESCRIPTION_MAX ? true : undefined}
                                        onChange={(e) => edit((x) => { x.description[lng] = e.target.value; }, "Meta təsvir dəyişdirildi.")} aria-describedby={`${id}-d-hint`} />
                                    <p className={dLen > DESCRIPTION_MAX ? "cms-field-error" : "cms-input__hint"} id={`${id}-d-hint`}>{dLen} / {DESCRIPTION_MAX} simvol{dLen > DESCRIPTION_MAX ? " — qısaldın" : ""}</p>
                                </div>
                            </div>
                        </LangTabs>
                        <div className="cms-input">
                            <label htmlFor={`${id}-c`}>Canonical URL</label>
                            <input id={`${id}-c`} value={r.path.replace("/az", `/${lng}`)} readOnly aria-describedby={`${id}-c-hint`} />
                            <p className="cms-input__hint" id={`${id}-c-hint`}>Avtomatik: hər dilin öz ünvanı və hreflang əlaqələri</p>
                        </div>
                        <div className="cms-toggle-row">
                            <span>Axtarış sistemlərində indeksləmə</span>
                            <CmsToggle checked={r.index} srLabel="Axtarış sistemlərində indeksləmə" onChange={(v) => edit((x) => { x.index = v; }, `${r.path}: indeksləmə ${v ? "açıldı" : "bağlandı"}.`)} />
                        </div>
                        <div className="cms-serp" dir={lng === "ar" ? "rtl" : undefined}>
                            <p className="cms-post-card__eyebrow">Axtarış önizləməsi</p>
                            <span className="cms-serp__url">kliniken-allianz.com › {r.path.replace("/az", lng)}</span>
                            <span className="cms-serp__title">{r.title[lng] || "—"}</span>
                            <span className="cms-serp__desc">{r.description[lng] ? r.description[lng].slice(0, DESCRIPTION_MAX) : "Təsvir yoxdur — axtarış sistemi səhifədən mətn seçəcək."}</span>
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}

function Languages({ draft }) {
    const [sel, setSel] = useState(3);
    const id = useId();
    const l = draft.languages[sel];
    const edit = (fn, msg) => settings.update((d) => { fn(d); return d; }, msg);
    return (
        <div className="cms-process">
            <MasterList
                title={`Dillər · ${draft.languages.length}`}
                items={draft.languages.map((x, i) => ({
                    key: x.key,
                    title: `${pad2(i + 1)} · ${x.name}`,
                    sub: `${x.base ? "Əsas dil · " : ""}${x.dir.toUpperCase()} · /${x.key}`,
                    toggle: <CmsToggle checked={x.active} disabled={x.base} srLabel={`${x.name} dil seçicisində göstərilir`}
                        onChange={(v) => edit((d) => { d.languages[i].active = v; }, `${x.name} ${v ? "dil seçicisinə əlavə edildi" : "dil seçicisindən çıxarıldı"}.`)} />,
                }))}
                selected={sel}
                onSelect={setSel}
                footnote="Tərcüməsi tam olmayan dil ictimai dil seçicisində gizlədilə bilər. Hazırda dörd dilin hamısı aktivdir."
            />
            <section className="cms-card cms-panel" aria-labelledby={`${id}-ed`}>
                <h2 id={`${id}-ed`} dir={l.dir === "rtl" ? "rtl" : undefined}>{l.name}</h2>
                <fieldset className="cms-type-pick">
                    <legend className="visually-hidden">Yazı istiqaməti</legend>
                    {["ltr", "rtl"].map((dir) => (
                        <label key={dir} className={`cms-radio${l.dir === dir ? " is-checked" : ""}`}>
                            <input type="radio" name={`${id}-dir`} checked={l.dir === dir} onChange={() => edit((d) => { d.languages[sel].dir = dir; }, `${l.name}: istiqamət ${dir.toUpperCase()}.`)} />
                            <span className="cms-radio__dot" aria-hidden="true" />{dir === "ltr" ? "LTR · soldan sağa" : "RTL · sağdan sola"}
                        </label>
                    ))}
                </fieldset>
                <div className="cms-input">
                    <label htmlFor={`${id}-fb`}>Fallback dil</label>
                    <span className="cms-select">
                        <select id={`${id}-fb`} value={draft.fallback} onChange={(e) => edit((d) => { d.fallback = e.target.value; }, "Fallback dil dəyişdirildi.")} aria-describedby={`${id}-fb-hint`}>
                            <option value="en">English (EN), sonra AZ</option>
                            <option value="az">Azərbaycan dili (AZ)</option>
                        </select>
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M12.67 6 8 10 3.33 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                    <p className="cms-input__hint" id={`${id}-fb-hint`}>Tərcüməsi olmayan məzmun bu dildə göstərilir (bütün dillər üçün ortaq)</p>
                </div>
                <div className="cms-toggle-row">
                    <span>Dil seçicisində göstər</span>
                    <CmsToggle checked={l.active} disabled={l.base} srLabel="Dil seçicisində göstər" onChange={(v) => edit((d) => { d.languages[sel].active = v; }, `${l.name} ${v ? "göstəriləcək" : "gizlədiləcək"}.`)} />
                </div>
                {l.dir === "rtl" && (
                    <p className="cms-panel__hint">Ox istiqaməti, ikonlar, breadcrumbs və addım nömrələri güzgülənir; telefon nömrəsi LTR qalır.</p>
                )}
            </section>
        </div>
    );
}

export default SettingsPage;
