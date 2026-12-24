import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertIcon, CloseIcon, ReorderIcon } from "../CmsIcons.jsx";
import LangTabs from "./LangTabs.jsx";
import { useSortable } from "./useSortable.js";

import { ALT_MAX, IMAGE_TYPES, MAX_IMAGE_MB } from "./media.js";

const LANG = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };
const noMove = () => {};

const UploadIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M3 15c0 2.83 0 4.24.88 5.12C4.76 21 6.17 21 9 21h6c2.83 0 4.24 0 5.12-.88C21 19.24 21 17.83 21 15M12 16V3m0 0 4 4.38M12 3 8 7.38" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

/** Object URLs for new files, revoked when they go away. */
const usePreviews = (files) => {
    const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
    useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
    return urls;
};

const checkFiles = (list) => {
    const ok = [];
    const rejected = [];
    [...list].forEach((file) => {
        if (!IMAGE_TYPES.includes(file.type)) rejected.push(`${file.name}: yalnız JPG, PNG, WebP`);
        else if (file.size > MAX_IMAGE_MB * 1048576) rejected.push(`${file.name}: ${MAX_IMAGE_MB} MB-dan böyükdür`);
        else ok.push(file);
    });
    return { ok, rejected };
};

const photoLabel = (n) => `Foto ${String(n).padStart(2, "0")}`;

/**
 * Figma "Media": the main photo (3:2, the card image) and gallery frames, then a
 * drop zone. Existing images come from the API; new ones are previews until saved.
 *
 * Optional (forms that do not pass them work as before):
 *   max    – gallery limit (existing + new); extra files are refused with a message.
 *   alts   – one alt text field per image, in four languages (Figma "Field · Alt mətn"):
 *            { main: {az,ru,en,ar}, fresh: [{az,…}] (same order as newImages),
 *              onChange(key, lng, value), errors: { [key]: message }, required: bool }.
 *            Existing gallery items carry theirs as `gallery[i].alt`.
 *            Keys: "main", "old:<i>" (gallery[i]), "new:<i>" (newImages[i]).
 *   onMove – (from, to) inside `gallery`: drag handles on the saved images' rows.
 *   single – the main photo only (no gallery); with `alts` it keeps the main photo's alt row.
 *   mainLabel, mainRatio – name and frame of the main photo (blog: "Örtük", "16 / 9").
 *   replaceText – the drop zone note of a `single` field ("kart şəklini əvəz edir").
 */
function MediaField({
    mainUrl, mainFile, onMain, gallery = [], newImages = [], onAdd, onRemoveExisting, onRemoveNew, error, single = false, galleryOnly = false,
    max, alts, onMove, mainLabel = "Əsas foto", mainRatio = "3 / 2", replaceText = "kart şəklini əvəz edir",
}) {
    const id = useId();
    const mainInput = useRef(null);
    const galleryInput = useRef(null);
    const [over, setOver] = useState(false);
    const [rejected, setRejected] = useState([]);
    const [mainPreview] = usePreviews(useMemo(() => (mainFile ? [mainFile] : []), [mainFile]));
    const newPreviews = usePreviews(newImages);
    const { dragging, handleProps } = useSortable(onMove ?? noMove, { disabled: !onMove });

    // The alt fields have their own language tabs; a new az error brings them back to AZ.
    const [altLng, setAltLng] = useState("az");
    const altErrorCount = Object.keys(alts?.errors ?? {}).length;
    const [seenAltErrors, setSeenAltErrors] = useState(altErrorCount);
    if (altErrorCount !== seenAltErrors) {
        setSeenAltErrors(altErrorCount);
        if (altErrorCount > seenAltErrors) setAltLng("az");
    }

    const take = (list, target) => {
        const { ok, rejected: bad } = checkFiles(list);
        if (!ok.length) { setRejected(bad); return; }
        if (target === "main" || single) { setRejected(bad); onMain(ok[0]); return; }
        // Dropped files fill the main photo first when it is empty.
        const fillMain = !galleryOnly && !mainUrl && !mainFile;
        let files = fillMain ? ok.slice(1) : ok;
        if (max != null) {
            const room = Math.max(0, max - gallery.length - newImages.length);
            files.slice(room).forEach((f) => bad.push(`${f.name}: qalereyada ən çox ${max} şəkil ola bilər`));
            files = files.slice(0, room);
        }
        setRejected(bad);
        if (fillMain) onMain(ok[0]);
        if (files.length) onAdd(files);
    };

    const tiles = [
        ...gallery.map((name, i) => ({ key: `old-${name.file}`, src: name.url, label: photoLabel(i + 1), remove: () => onRemoveExisting(name.file) })),
        ...newImages.map((file, i) => ({ key: `new-${file.name}-${i}`, src: newPreviews[i], label: "Yeni", isNew: true, remove: () => onRemoveNew(i) })),
    ];
    // galleryOnly: the first image is the cover (the API has no separate cover field).
    if (galleryOnly && tiles[0]) tiles[0] = { ...tiles[0], label: `Örtük · ${tiles[0].label}`, cover: true };
    // Empty frames up to the design's 3–4, never more than the gallery limit (hotels: 3).
    const empties = Math.max(0, Math.min(galleryOnly ? 3 : 4, max ?? Infinity) - tiles.length);

    const mainSrc = mainPreview || mainUrl;
    const ratioText = mainRatio.replace(/\s/g, "").replace("/", ":");
    // `single` with `alts` (the additional service photo) has the main photo's row only.
    const altRows = !alts ? [] : [
        ...(!galleryOnly && mainSrc ? [{ key: "main", label: mainLabel, src: mainSrc, value: alts.main }] : []),
        ...(single ? [] : gallery.map((g, i) => ({ key: `old:${i}`, label: photoLabel(i + 1), src: g.url, value: g.alt, sortIndex: i }))),
        ...(single ? [] : newImages.map((_, i) => ({ key: `new:${i}`, label: `${photoLabel(gallery.length + i + 1)} · yeni`, src: newPreviews[i], value: alts.fresh?.[i] }))),
    ];
    const sortable = Boolean(onMove) && gallery.length > 1;
    // Three frames beside the main photo sit in one row (Figma hotel 237:45448), not two by two.
    const row = !single && !galleryOnly && max != null && max <= 3;

    return (
        <div className="cms-media">
            <div className={`cms-media__grid${single ? " is-single" : ""}${galleryOnly ? " is-gallery" : ""}${row ? " is-row" : ""}`}>
                {!galleryOnly && <div className={`cms-media__main${error ? " is-invalid" : ""}`} style={mainRatio !== "3 / 2" ? { aspectRatio: mainRatio } : undefined}>
                    {mainSrc
                        ? <img src={mainSrc} alt={mainLabel} />
                        : <span className="cms-media__label">{mainLabel} · {ratioText}</span>}
                    {mainFile && <span className="cms-media__badge">Yeni</span>}
                    <button type="button" className="cms-btn cms-btn--outline cms-btn--sm cms-media__pick" onClick={() => mainInput.current.click()} aria-describedby={error ? `${id}-err` : undefined}>
                        {mainSrc ? "Dəyişdir" : `${mainLabel} seç`}
                    </button>
                    <input ref={mainInput} type="file" accept={IMAGE_TYPES.join(",")} hidden onChange={(e) => { take(e.target.files, "main"); e.target.value = ""; }} />
                </div>}
                {!single && <ul className="cms-media__tiles">
                    {tiles.map((t) => (
                        <li key={t.key} className="cms-media__tile">
                            <img src={t.src} alt={t.label} loading="lazy" />
                            {(t.isNew || t.cover) && <span className="cms-media__badge">{t.cover ? "Örtük" : "Yeni"}</span>}
                            <button type="button" className="cms-media__remove" onClick={t.remove} aria-label={`${t.label}: sil`}>
                                <CloseIcon size={12} />
                            </button>
                        </li>
                    ))}
                    {Array.from({ length: empties }, (_, i) => (
                        <li key={`empty-${i}`} className="cms-media__tile is-empty" aria-hidden="true">
                            <span className="cms-media__label">{galleryOnly && tiles.length + i === 0 ? "Örtük · 3:2" : photoLabel(tiles.length + i + 1)}</span>
                        </li>
                    ))}
                </ul>}
            </div>
            {error && <p className="cms-field-error" id={`${id}-err`}>{error}</p>}

            <div
                className={`cms-drop${over ? " is-over" : ""}`}
                onDragOver={(e) => { e.preventDefault(); setOver(true); }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files, "gallery"); }}
            >
                <UploadIcon />
                <button type="button" className="cms-drop__btn" onClick={() => galleryInput.current.click()}>
                    {single ? "Şəkli bura sürükləyin və ya seçin" : "Şəkilləri bura sürükləyin və ya seçin"}
                </button>
                <span>
                    JPG, PNG, WebP · {MAX_IMAGE_MB} MB-a qədər · {single ? replaceText : "qalereyaya əlavə olunur"}
                    {max != null && !single && ` · ${tiles.length}/${max}`}
                </span>
                <input ref={galleryInput} type="file" accept={IMAGE_TYPES.join(",")} multiple={!single} hidden onChange={(e) => { take(e.target.files, "gallery"); e.target.value = ""; }} />
            </div>
            {rejected.length > 0 && (
                <ul className="cms-media__rejected" role="alert">
                    {rejected.map((r) => <li key={r}>{r}</li>)}
                </ul>
            )}

            {altRows.length > 0 && (
                <div className="cms-media__alts">
                    <h3 className="cms-media__alts-title">Alt mətnlər</h3>
                    <p className="cms-input__hint">
                        Şəkildə nə göründüyünü qısa yazın: ekran oxuyucular və axtarış sistemləri bu mətni oxuyur.
                        {alts.required ? " AZ mətn dərc üçün məcburidir." : ""} Hər dil ən çox {ALT_MAX} simvol.
                    </p>
                    <LangTabs value={altLng} onChange={setAltLng} label="Alt mətnlər"
                        filled={(lng) => altRows.every((r) => Boolean(r.value?.[lng]?.trim()))}>
                        <ol className="cms-media__alt-list" data-sort-list>
                            {altRows.map((r) => {
                                const fieldId = `${id}-alt-${r.key.replace(":", "-")}`;
                                const rowError = altLng === "az" ? alts.errors?.[r.key] : "";
                                const canSort = sortable && r.sortIndex !== undefined;
                                return (
                                    <li key={r.key} className={`cms-input cms-media__alt${canSort && dragging === r.sortIndex ? " is-dragging" : ""}`}
                                        data-sort-item={canSort ? "" : undefined}>
                                        <label htmlFor={fieldId}>
                                            {r.label} · alt mətn ({LANG[altLng]}){" "}
                                            {alts.required && altLng === "az" && <span className="cms-req" aria-hidden="true">*</span>}
                                        </label>
                                        <div className="cms-media__alt-row">
                                            {sortable && (canSort
                                                ? <button type="button" className="cms-handle" aria-label={`${r.label}: sürüşdürərək və ya ↑ / ↓ ilə sıranı dəyiş`} {...handleProps(r.sortIndex)}><ReorderIcon size={20} /></button>
                                                : <span className="cms-media__alt-gap" aria-hidden="true" />)}
                                            {r.src ? <img className="cms-media__alt-thumb" src={r.src} alt="" /> : <span className="cms-media__alt-thumb" aria-hidden="true" />}
                                            <input id={fieldId} value={r.value?.[altLng] ?? ""} maxLength={ALT_MAX}
                                                onChange={(e) => alts.onChange(r.key, altLng, e.target.value)}
                                                dir={altLng === "ar" ? "rtl" : undefined}
                                                aria-invalid={rowError ? true : undefined}
                                                aria-describedby={rowError ? `${fieldId}-err` : undefined} />
                                        </div>
                                        {rowError && <p className="cms-field-error" id={`${fieldId}-err`}><AlertIcon size={16} />{rowError}</p>}
                                    </li>
                                );
                            })}
                        </ol>
                    </LangTabs>
                </div>
            )}
        </div>
    );
}

export default MediaField;
