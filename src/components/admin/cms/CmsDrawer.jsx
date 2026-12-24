import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "../CmsIcons.jsx";

const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])";

/**
 * Figma "Drawer": 480px side panel on desktop/tablet, bottom sheet on mobile.
 * Modal: focus moves in and stays in, Escape and the backdrop close it, focus
 * returns to the opener. Rendered into <body> so the inert page behind it does
 * not swallow it.
 */
function CmsDrawer({ title, subtitle, onClose, children, footer }) {
    const ref = useRef(null);
    const opener = useRef(typeof document !== "undefined" ? document.activeElement : null);
    // Latest onClose without re-running the open/close effect on every render.
    const closeRef = useRef(onClose);
    useEffect(() => { closeRef.current = onClose; }, [onClose]);

    useEffect(() => {
        const panel = ref.current;
        const back = opener.current;
        (panel.querySelector("[autofocus], input, textarea") ?? panel.querySelector(FOCUSABLE))?.focus();
        const onKey = (e) => {
            if (e.key === "Escape") { e.stopPropagation(); closeRef.current(); return; }
            if (e.key !== "Tab") return;
            const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
            if (!items.length) return;
            if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); items.at(-1).focus(); }
            else if (!e.shiftKey && document.activeElement === items.at(-1)) { e.preventDefault(); items[0].focus(); }
        };
        document.addEventListener("keydown", onKey);
        document.documentElement.classList.add("cms-menu-open");
        const main = document.querySelector(".cms-main");
        main?.setAttribute("inert", "");
        return () => {
            document.removeEventListener("keydown", onKey);
            document.documentElement.classList.remove("cms-menu-open");
            main?.removeAttribute("inert");
            requestAnimationFrame(() => back?.focus?.());
        };
    }, []);

    return createPortal(
        <>
            <div className="cms-backdrop cms-drawer-backdrop" onClick={onClose} aria-hidden="true" />
            {/* Keeps React from bubbling the panel form submit into a page form behind it (portal). */}
            <div className="cms-drawer" role="dialog" onSubmit={(e) => e.stopPropagation()} aria-modal="true" aria-labelledby="cms-drawer-title" ref={ref}>
                <div className="cms-drawer__head">
                    <div>
                        <h2 id="cms-drawer-title">{title}</h2>
                        {subtitle && <p>{subtitle}</p>}
                    </div>
                    <button type="button" className="cms-round" onClick={onClose} aria-label="Paneli bağla">
                        <CloseIcon size={18} />
                    </button>
                </div>
                <div className="cms-drawer__body">{children}</div>
                {footer && <div className="cms-drawer__foot">{footer}</div>}
            </div>
        </>,
        document.body,
    );
}

export default CmsDrawer;
