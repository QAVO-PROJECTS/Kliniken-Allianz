import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertIcon } from "../CmsIcons.jsx";
import { vimeoPlayer } from "../../patterns/detailData.js";
import { youtubeId } from "./media.js";

const UploadIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M3 15c0 2.83 0 4.24.88 5.12C4.76 21 6.17 21 9 21h6c2.83 0 4.24 0 5.12-.88C21 19.24 21 17.83 21 15M12 16V3m0 0 4 4.38M12 3 8 7.38" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const extensionOf = (name) => String(name).split(".").pop().toLowerCase();

/**
 * Figma "Video rəy · 16:9" (review form 241:49290): the saved or the chosen video in one
 * frame across the card, then a drop zone for one file. `url` is the saved video (a file
 * URL or an https link), `file` the chosen one, kept until the form is saved.
 *
 * Optional: `hint` replaces the drop zone note and is the message of a refused file (the API's
 * own wording). `onLink` adds the "video link" field (`link`, `linkError`, `linkMax`) for a
 * YouTube or Vimeo video too big to upload.
 */
function VideoField({ url, file, onFile, extensions, maxMb, error, errorId, hint, link = "", onLink, linkError, linkMax = 500 }) {
    const linkId = useId();
    const input = useRef(null);
    const [over, setOver] = useState(false);
    const [rejected, setRejected] = useState("");
    const preview = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
    useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

    const take = (list) => {
        const chosen = list?.[0];
        if (!chosen) return;
        // Checked here, before the upload: the API refuses it only after the whole file is sent.
        if (!extensions.includes(extensionOf(chosen.name))) {
            setRejected(`${chosen.name}: ${hint || `yalnız ${extensions.map((x) => x.toUpperCase()).join(", ")}`}`);
            return;
        }
        if (chosen.size > maxMb * 1048576) {
            setRejected(`${chosen.name}: ${hint || `${maxMb} MB-dan böyükdür`}`);
            return;
        }
        setRejected("");
        onFile(chosen);
    };

    // A YouTube link shows its poster, a Vimeo link its player; a file or another link plays here.
    const youtube = !file && url ? youtubeId(url) : "";
    const vimeo = !file && url && !youtube ? vimeoPlayer(url) : "";
    const src = preview || (youtube || vimeo ? "" : url);

    return (
        <div className="cms-media">
            <div className={`cms-media__main is-video${error ? " is-invalid" : ""}`}>
                {youtube && <img src={`https://i.ytimg.com/vi/${youtube}/hqdefault.jpg`} alt="" />}
                {vimeo && <iframe src={vimeo} title="Vimeo video" allow="fullscreen; picture-in-picture" allowFullScreen />}
                {src && <video key={src} src={src} controls preload="metadata" />}
                {!youtube && !vimeo && !src && <span className="cms-media__label">Video rəy · 16:9</span>}
                {file && <span className="cms-media__badge">Yeni</span>}
            </div>
            {error && <p className="cms-field-error" id={errorId}><AlertIcon size={16} />{error}</p>}
            <div
                className={`cms-drop${over ? " is-over" : ""}`}
                onDragOver={(e) => { e.preventDefault(); setOver(true); }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
            >
                <UploadIcon />
                <button type="button" className="cms-drop__btn" onClick={() => input.current.click()}
                    aria-describedby={error ? errorId : undefined}>
                    Video faylını bura sürükləyin və ya seçin
                </button>
                <span>{hint || `${extensions.map((x) => x.toUpperCase()).join(", ")} · 1 fayl · ${maxMb} MB-a qədər · MP4 (H.264) tövsiyə olunur: digər formatların çevrilməsi uzun çəkə bilər`}</span>
                <input ref={input} type="file" accept={["video/*", ...extensions.map((x) => `.${x}`)].join(",")} hidden
                    onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
            </div>
            {rejected && <ul className="cms-media__rejected" role="alert"><li>{rejected}</li></ul>}
            {onLink && (
                <div className="cms-input">
                    <label htmlFor={`${linkId}-link`}>Və ya video linki (YouTube / Vimeo)</label>
                    <input id={`${linkId}-link`} type="url" inputMode="url" placeholder="https://youtu.be/… və ya https://vimeo.com/…"
                        value={link} maxLength={linkMax} onChange={(e) => { setRejected(""); onLink(e.target.value); }}
                        aria-invalid={linkError ? true : undefined} aria-describedby={linkError ? `${linkId}-link-err` : `${linkId}-link-hint`} />
                    {linkError && <p className="cms-field-error" id={`${linkId}-link-err`}><AlertIcon size={16} />{linkError}</p>}
                    <p className="cms-input__hint" id={`${linkId}-link-hint`}>Böyük video üçün: link yazılanda fayl göndərilmir, yeni fayl seçəndə link silinir. Vimeo linkində posteri yükləyin, yoxsa kart şəkilsiz görünür.</p>
                </div>
            )}
        </div>
    );
}

export default VideoField;
