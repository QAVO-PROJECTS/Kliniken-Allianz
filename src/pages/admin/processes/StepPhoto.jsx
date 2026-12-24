import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertIcon, CloseIcon } from "../../../components/admin/CmsIcons.jsx";
import { IMAGE_TYPES, MAX_IMAGE_MB } from "../../../components/admin/cms/media.js";

/**
 * Figma "Foto (istəyə bağlı)" + "Media · Addım fotosu" (236:42946, 236:42947): one 1:1 photo
 * per step, on the CMS media slot. A chosen file is a preview until "Yadda saxla"; without a
 * photo the public page shows the process photo. The design has no alt field: the step title
 * is sent as the alt text (processModel.js).
 */
function StepPhoto({ image, file, removed, onPick, onRemove }) {
    const id = useId();
    const input = useRef(null);
    const [rejected, setRejected] = useState("");
    const preview = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
    useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
    const src = preview || (removed ? "" : image);

    const take = (files) => {
        const next = files?.[0];
        if (!next) return;
        if (!IMAGE_TYPES.includes(next.type)) { setRejected(`${next.name}: yalnız JPG, PNG, WebP`); return; }
        if (next.size > MAX_IMAGE_MB * 1048576) { setRejected(`${next.name}: ${MAX_IMAGE_MB} MB-dan böyükdür`); return; }
        setRejected("");
        onPick(next);
    };

    return (
        <div className="cms-input">
            <span className="cms-input__label">Foto (istəyə bağlı)</span>
            <div className="cms-media__main cms-step-photo">
                {src ? <img src={src} alt="Addım fotosu" /> : <span className="cms-media__label">Foto · 1:1</span>}
                {file && <span className="cms-media__badge">Yeni</span>}
                {src && (
                    <button type="button" className="cms-media__remove" onClick={() => { setRejected(""); onRemove(); }} aria-label="Addım fotosunu sil">
                        <CloseIcon size={12} />
                    </button>
                )}
                <button type="button" className="cms-btn cms-btn--outline cms-btn--sm cms-media__pick" onClick={() => input.current.click()} aria-describedby={`${id}-hint`}>
                    {src ? "Dəyişdir" : "Foto seç"}
                </button>
                <input ref={input} type="file" accept={IMAGE_TYPES.join(",")} hidden onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
            </div>
            <p className="cms-input__hint" id={`${id}-hint`}>JPG, PNG, WebP · {MAX_IMAGE_MB} MB-a qədər. Boş qalsa, saytda prosesin ümumi fotosu göstərilir.</p>
            {rejected && <p className="cms-field-error" role="alert"><AlertIcon size={16} />{rejected}</p>}
        </div>
    );
}

export default StepPhoto;
