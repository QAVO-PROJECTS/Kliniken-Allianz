import { useEffect, useMemo, useRef, useState } from "react";
import { AlertIcon } from "../CmsIcons.jsx";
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
 */
function VideoField({ url, file, onFile, extensions, maxMb, error, errorId }) {
    const input = useRef(null);
    const [over, setOver] = useState(false);
    const [rejected, setRejected] = useState("");
    const preview = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
    useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

    const take = (list) => {
        const chosen = list?.[0];
        if (!chosen) return;
        if (!extensions.includes(extensionOf(chosen.name))) {
            setRejected(`${chosen.name}: yalnız ${extensions.map((x) => x.toUpperCase()).join(", ")}`);
            return;
        }
        if (chosen.size > maxMb * 1048576) {
            setRejected(`${chosen.name}: ${maxMb} MB-dan böyükdür`);
            return;
        }
        setRejected("");
        onFile(chosen);
    };

    // A saved YouTube link shows its poster; a file or another link plays here.
    const youtube = !file && url ? youtubeId(url) : "";
    const src = preview || (youtube ? "" : url);

    return (
        <div className="cms-media">
            <div className={`cms-media__main is-video${error ? " is-invalid" : ""}`}>
                {youtube && <img src={`https://i.ytimg.com/vi/${youtube}/hqdefault.jpg`} alt="" />}
                {src && <video key={src} src={src} controls preload="metadata" />}
                {!youtube && !src && <span className="cms-media__label">Video rəy · 16:9</span>}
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
                <span>{extensions.map((x) => x.toUpperCase()).join(", ")} · 1 fayl · {maxMb} MB-a qədər · MP4 (H.264) tövsiyə olunur: digər formatların çevrilməsi uzun çəkə bilər</span>
                <input ref={input} type="file" accept={["video/*", ...extensions.map((x) => `.${x}`)].join(",")} hidden
                    onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
            </div>
            {rejected && <ul className="cms-media__rejected" role="alert"><li>{rejected}</li></ul>}
        </div>
    );
}

export default VideoField;
