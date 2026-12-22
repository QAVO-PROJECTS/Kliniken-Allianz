import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CloseIcon } from "../CmsIcons.jsx";

import { IMAGE_TYPES, MAX_IMAGE_MB } from "./media.js";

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

/**
 * Figma "Media": the main photo (3:2, the card image) and gallery frames, then a
 * drop zone. Existing images come from the API; new ones are previews until saved.
 */
function MediaField({ mainUrl, mainFile, onMain, gallery = [], newImages = [], onAdd, onRemoveExisting, onRemoveNew, error, single = false, galleryOnly = false }) {
    const id = useId();
    const mainInput = useRef(null);
    const galleryInput = useRef(null);
    const [over, setOver] = useState(false);
    const [rejected, setRejected] = useState([]);
    const [mainPreview] = usePreviews(useMemo(() => (mainFile ? [mainFile] : []), [mainFile]));
    const newPreviews = usePreviews(newImages);

    const take = (list, target) => {
        const { ok, rejected: bad } = checkFiles(list);
        setRejected(bad);
        if (!ok.length) return;
        if (target === "main" || single) { onMain(ok[0]); return; }
        // Dropped files fill the main photo first when it is empty.
        if (!galleryOnly && !mainUrl && !mainFile) { onMain(ok[0]); onAdd(ok.slice(1)); } else onAdd(ok);
    };

    const tiles = [
        ...gallery.map((name, i) => ({ key: `old-${name.file}`, src: name.url, label: `Foto ${String(i + 1).padStart(2, "0")}`, remove: () => onRemoveExisting(name.file) })),
        ...newImages.map((file, i) => ({ key: `new-${file.name}-${i}`, src: newPreviews[i], label: "Yeni", isNew: true, remove: () => onRemoveNew(i) })),
    ];
    // galleryOnly: the first image is the cover (the API has no separate cover field).
    if (galleryOnly && tiles[0]) tiles[0] = { ...tiles[0], label: `Örtük · ${tiles[0].label}`, cover: true };
    const empties = Math.max(0, (galleryOnly ? 3 : 4) - tiles.length);

    return (
        <div className="cms-media">
            <div className={`cms-media__grid${single ? " is-single" : ""}${galleryOnly ? " is-gallery" : ""}`}>
                {!galleryOnly && <div className={`cms-media__main${error ? " is-invalid" : ""}`}>
                    {mainPreview || mainUrl
                        ? <img src={mainPreview || mainUrl} alt="Əsas foto" />
                        : <span className="cms-media__label">Əsas foto · 3:2</span>}
                    {mainFile && <span className="cms-media__badge">Yeni</span>}
                    <button type="button" className="cms-btn cms-btn--outline cms-btn--sm cms-media__pick" onClick={() => mainInput.current.click()} aria-describedby={error ? `${id}-err` : undefined}>
                        {mainPreview || mainUrl ? "Dəyişdir" : "Əsas foto seç"}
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
                            <span className="cms-media__label">{galleryOnly && tiles.length + i === 0 ? "Örtük · 3:2" : `Foto ${String(tiles.length + i + 1).padStart(2, "0")}`}</span>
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
                <span>JPG, PNG, WebP · {MAX_IMAGE_MB} MB-a qədər · {single ? "kart şəklini əvəz edir" : "qalereyaya əlavə olunur"}</span>
                <input ref={galleryInput} type="file" accept={IMAGE_TYPES.join(",")} multiple={!single} hidden onChange={(e) => { take(e.target.files, "gallery"); e.target.value = ""; }} />
            </div>
            {rejected.length > 0 && (
                <ul className="cms-media__rejected" role="alert">
                    {rejected.map((r) => <li key={r}>{r}</li>)}
                </ul>
            )}
        </div>
    );
}

export default MediaField;
