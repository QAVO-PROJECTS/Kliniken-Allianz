import { useEffect, useId, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { usePostProcessStepMutation, usePutProcessStepMutation, useReorderProcessStepsMutation } from "../../../api/userApi.js";
import CmsToggle from "../../../components/admin/cms/CmsToggle.jsx";
import LangTabs from "../../../components/admin/cms/LangTabs.jsx";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import SavedAlert from "../../../components/admin/cms/SavedAlert.jsx";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { moveItem, useSortable } from "../../../components/admin/cms/useSortable.js";
import { AlertIcon, ArrowLeftIcon, EyeIcon, PenIcon, PlusIcon, ReorderIcon } from "../../../components/admin/CmsIcons.jsx";
import { PROCESS_IMAGES } from "../../../config/mediaUrls.js";
import { pad2 } from "../countries/catalogModel.js";
import { LoadError, PreviewAlert } from "./ProcessFeedback.jsx";
import StepPhoto from "./StepPhoto.jsx";
import { newStep, processes, saveProcess, stepMeta, stepProblem, useProcess } from "./processModel.js";
import "./processes.scss";

const LABEL = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };

/** Figma "CMS — Proseslər · Addım redaktoru" (236:42512 · reorder 236:42958 · tablet 236:43705 · mobile 236:44144, 236:44387). */
function ProcessEditor() {
    const { key } = useParams();
    const [saving, setSaving] = useState(false);
    const { process, dirty, change, ready, notFound, failed, retrying, refetch } = useProcess(key, { paused: saving });
    const [selected, setSelected] = useState(0);
    const [lng, setLng] = useState("az");
    const [failure, setFailure] = useState("");
    const [savedText, setSavedText] = useState("");
    const [createStep] = usePostProcessStepMutation();
    const [updateStep] = usePutProcessStepMutation();
    const [reorderSteps] = useReorderProcessStepsMutation();
    const editorRef = useRef(null);
    const id = useId();

    const step = process?.steps[selected];

    const edit = (fn, msg) => { setSavedText(""); processes.update(key, fn, msg); };
    const move = (from, to) => {
        if (!process || to < 0 || to >= process.steps.length) return;
        const title = process.steps[from].titles.az || "Addım";
        edit((p) => { p.steps = moveItem(p.steps, from, to); }, `Sıra dəyişdi: ${title} ${pad2(from + 1)} → ${pad2(to + 1)}.`);
        // Keep the same step selected while the others shift around it.
        setSelected((s) => {
            if (s === from) return to;
            if (from < s && s <= to) return s - 1;
            if (to <= s && s < from) return s + 1;
            return s;
        });
    };
    const { dragging, handleProps } = useSortable(move);

    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    if (!ready) {
        if (failed) return <div className="cms-page"><LoadError title="Prosesi yükləmək alınmadı" onRetry={refetch} busy={retrying} /></div>;
        if (!notFound) return <div className="cms-page"><div className="cms-card cms-sort-skeleton" aria-busy="true" /></div>;
    }
    if (!process) {
        return (
            <div className="cms-page">
                <div className="cms-card cms-empty">
                    <h1>Proses tapılmadı</h1>
                    <p>Bu ünvanda proses yoxdur.</p>
                    <Link to="/admin/processes" className="cms-btn cms-btn--outline">Siyahıya qayıt</Link>
                </div>
            </div>
        );
    }

    const choose = (i) => {
        setSelected(i);
        // On narrow screens the editor sits below the list.
        if (window.matchMedia("(max-width: 991.98px)").matches) {
            requestAnimationFrame(() => editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
        }
        requestAnimationFrame(() => editorRef.current?.querySelector("input")?.focus({ preventScroll: true }));
    };
    const setField = (field, value) => edit((p) => { p.steps[selected][field][lng] = value; }, `Addım ${pad2(selected + 1)} dəyişdirildi.`);
    const setPhoto = (patch, msg) => edit((p) => { Object.assign(p.steps[selected], patch); }, msg);
    const titleError = step && !step.titles.az.trim() ? "Addım başlığını daxil edin" : "";

    // Doc "Prosesi saxlamaq": new steps → changed steps → order → reload (processModel.js).
    const save = async () => {
        if (saving) return;
        setFailure("");
        setSavedText("");
        if (!dirty) { setSavedText("Dəyişiklik yoxdur: hər şey artıq yadda saxlanılıb."); return; }
        const bad = process.steps.findIndex((s) => stepProblem(s));
        if (bad >= 0) {
            const problem = stepProblem(process.steps[bad]);
            setSelected(bad);
            setLng(problem.lng);
            setFailure(`Addım ${pad2(bad + 1)}: ${problem.message}.`);
            return;
        }
        const text = change || "Dəyişikliklər yadda saxlanıldı.";
        setSaving(true);
        try {
            await saveProcess(key, { createStep, updateStep, reorderSteps });
            setSavedText(text);
        } catch (error) {
            setFailure(error.message);
            const at = error.stepId ? process.steps.findIndex((s) => s.id === error.stepId) : -1;
            if (at >= 0) setSelected(at);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="cms-page">
            <title>{`${process.titles.az} | Proseslər | Kliniken Allianz CMS`}</title>
            <nav className="cms-crumbs" aria-label="Breadcrumb">
                <ol>
                    <li><Link to="/admin/processes">Proseslər</Link></li>
                    <li aria-current="page">{process.country || process.titles.az}</li>
                </ol>
            </nav>

            <div className="cms-head cms-head--top">
                <div className="cms-head__text">
                    <h1>{process.titles.az}</h1>
                    <p>/az{process.path} · {process.steps.filter((s) => s.active).length} addım · ortaq ictimai şablon</p>
                </div>
                <div className="cms-head__tools">
                    <Link to="/admin/processes" className="cms-text-btn cms-text-btn--icon"><ArrowLeftIcon size={20} />Siyahıya qayıt</Link>
                    <a href={`/az${process.path}`} target="_blank" rel="noopener noreferrer" className="cms-btn cms-btn--outline cms-btn--md">
                        <EyeIcon size={16} />Ortaq şablonu önizlə<span className="visually-hidden"> (yeni pəncərədə)</span>
                    </a>
                    <button type="button" className="cms-btn cms-btn--primary cms-btn--md" onClick={save} aria-busy={saving || undefined}>
                        {saving ? "Yadda saxlanılır…" : "Yadda saxla"}
                    </button>
                </div>
            </div>

            <PreviewAlert />
            <SavedAlert text={savedText} />

            <div className="cms-process">
                <section className="cms-card cms-panel" aria-labelledby={`${id}-steps`}>
                    <div className="cms-panel__titles">
                        <h2 id={`${id}-steps`}>Addımlar</h2>
                        <p className="cms-panel__hint">{process.steps.length} addım · Sıra: tutacaqla sürüşdürün, ↑ / ↓ düymələrindən və ya redaktordakı «Sıra» sahəsindən istifadə edin</p>
                    </div>
                    <ol className="cms-steps" data-sort-list>
                        {process.steps.map((s, i) => (
                            <li key={s.id} data-sort-item className={`cms-step${i === selected ? " is-selected" : ""}${dragging === i ? " is-dragging" : ""}${s.active ? "" : " is-off"}`}>
                                <button type="button" className="cms-handle" aria-label={`${s.titles.az || "Addım"}: sürüşdürərək və ya ↑ / ↓ ilə sıranı dəyiş`} {...handleProps(i)}>
                                    <ReorderIcon size={20} />
                                </button>
                                <span className="cms-step__num" aria-hidden="true">{pad2(i + 1)}</span>
                                <span className="cms-step__text">
                                    <strong>{s.titles.az || "Yeni addım"}</strong>
                                    <span>{stepMeta(s)}</span>
                                </span>
                                <CmsToggle
                                    checked={s.active}
                                    onChange={(v) => edit((p) => { p.steps[i].active = v; }, `${s.titles.az} ${v ? "aktiv edildi — saytda göstəriləcək" : "deaktiv edildi — saytda göstərilməyəcək"}.`)}
                                    srLabel={`${s.titles.az || "Addım"} saytda göstərilir`}
                                />
                                <button type="button" className="cms-icon-btn" onClick={() => choose(i)} aria-label={`${s.titles.az || "Addım"}: redaktə et`} aria-pressed={i === selected}>
                                    <PenIcon />
                                </button>
                            </li>
                        ))}
                    </ol>
                    <button
                        type="button"
                        className="cms-btn cms-btn--outline cms-steps__add"
                        onClick={() => {
                            edit((p) => { p.steps.push(newStep()); }, "Yeni addım əlavə edildi.");
                            choose(process.steps.length);
                        }}
                    >
                        <PlusIcon size={20} />Addım əlavə et
                    </button>
                </section>

                {step && (
                    <section className="cms-card cms-panel" aria-labelledby={`${id}-editor`} ref={editorRef}>
                        <h2 id={`${id}-editor`}>Addım {pad2(selected + 1)} · redaktor</h2>
                        <div className="cms-alert cms-alert--warning">
                            <AlertIcon size={18} />
                            <div>
                                <strong>Viza qaydaları uydurulmur</strong>
                                <p>Yalnız təsdiqlənmiş mətn və rəsmi mənbə istifadə olunur. Boş sahələr saytda göstərilmir.</p>
                            </div>
                        </div>
                        <LangTabs value={lng} onChange={setLng} filled={(l) => Boolean(step.titles[l].trim())}>
                            <div className="cms-form">
                                <div className="cms-input">
                                    <label htmlFor={`${id}-title-${lng}`}>Addım başlığı ({LABEL[lng]}) {lng === "az" && <span className="cms-req" aria-hidden="true">*</span>}</label>
                                    <input id={`${id}-title-${lng}`} value={step.titles[lng]} onChange={(e) => setField("titles", e.target.value)} dir={lng === "ar" ? "rtl" : undefined}
                                        aria-invalid={lng === "az" && titleError ? true : undefined} aria-describedby={lng === "az" && titleError ? `${id}-title-err` : undefined} />
                                    {lng === "az" && titleError && <p className="cms-field-error" id={`${id}-title-err`}><AlertIcon size={16} />{titleError}</p>}
                                </div>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-expl-${lng}`}>İzah ({LABEL[lng]})</label>
                                    <textarea id={`${id}-expl-${lng}`} rows={4} value={step.explanations[lng]} onChange={(e) => setField("explanations", e.target.value)} dir={lng === "ar" ? "rtl" : undefined}
                                        placeholder="Addımın təsdiqlənmiş izahı" aria-describedby={`${id}-expl-hint`} />
                                    <p className="cms-input__hint" id={`${id}-expl-hint`}>Yalnız təsdiqlənmiş izah. Boş qalsa, saytda yalnız başlıq görünür.</p>
                                </div>
                                <div className="cms-form__row">
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-dur-${lng}`}>Müddət ({LABEL[lng]})</label>
                                        <input id={`${id}-dur-${lng}`} value={step.durations[lng]} onChange={(e) => setField("durations", e.target.value)} dir={lng === "ar" ? "rtl" : undefined}
                                            placeholder="Təsdiqlənmiş müddət" aria-describedby={`${id}-dur-hint`} />
                                        <p className="cms-input__hint" id={`${id}-dur-hint`}>Rəqəm yalnız təsdiqləndikdə</p>
                                    </div>
                                    <div className="cms-input">
                                        <label htmlFor={`${id}-order`}>Sıra <span className="cms-req" aria-hidden="true">*</span></label>
                                        <input id={`${id}-order`} key={`${step.id}-${selected}`} type="number" inputMode="numeric" min={1} max={process.steps.length}
                                            defaultValue={selected + 1}
                                            onBlur={(e) => move(selected, Math.min(process.steps.length, Math.max(1, Number(e.target.value) || 1)) - 1)}
                                            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
                                            aria-describedby={`${id}-order-hint`} />
                                        <p className="cms-input__hint" id={`${id}-order-hint`}>1–{process.steps.length}</p>
                                    </div>
                                </div>
                                <div className="cms-input">
                                    <label htmlFor={`${id}-req-${lng}`}>Tələblər ({LABEL[lng]})</label>
                                    <textarea id={`${id}-req-${lng}`} rows={3} value={step.requirements[lng]} onChange={(e) => setField("requirements", e.target.value)} dir={lng === "ar" ? "rtl" : undefined}
                                        placeholder="Təsdiqlənmiş tələblər siyahısı" aria-describedby={`${id}-req-hint`} />
                                    <p className="cms-input__hint" id={`${id}-req-hint`}>Viza/sənəd tələbləri yalnız rəsmi təsdiqdən sonra</p>
                                </div>
                            </div>
                        </LangTabs>
                        <StepPhoto
                            key={step.id}
                            image={step.image ? `${PROCESS_IMAGES}${step.image}` : ""}
                            file={step.photo}
                            removed={step.removePhoto}
                            onPick={(file) => setPhoto({ photo: file, removePhoto: false }, `Addım ${pad2(selected + 1)}: yeni foto seçildi.`)}
                            onRemove={() => setPhoto(step.photo ? { photo: null } : { removePhoto: true }, `Addım ${pad2(selected + 1)}: foto silindi.`)}
                        />
                        <LocaleBadges values={step.titles} />
                    </section>
                )}
            </div>

            {dirty && (
                <UnsavedBar
                    message={failure || `${change || "Yadda saxlanmamış dəyişikliklər var."} Yadda saxlayın və ya ləğv edin.`}
                    onCancel={() => { processes.reset(key); setSelected(0); setFailure(""); }}
                    onSave={save}
                    saving={saving}
                />
            )}
        </div>
    );
}

export default ProcessEditor;
