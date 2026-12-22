import { useEffect } from "react";
import { useLocation } from "../../../i18n/routing.jsx";

/**
 * Jumps to the top of the page on every route change (instant, not animated).
 * With a hash (e.g. "/#home-comment") it scrolls to that element instead,
 * waiting a few frames for lazily rendered sections to mount.
 */
const ScrollToTop = () => {
    const { pathname, hash } = useLocation();

    useEffect(() => {
        if (!hash) {
            window.scrollTo({ top: 0, left: 0, behavior: "instant" });
            return undefined;
        }
        const id = decodeURIComponent(hash.slice(1));
        let frame = 0;
        let raf = 0;
        const tryScroll = () => {
            const el = document.getElementById(id);
            if (el) {
                el.scrollIntoView({ block: "start" });
            } else if (frame++ < 60) {
                raf = requestAnimationFrame(tryScroll);
            }
        };
        tryScroll();
        return () => cancelAnimationFrame(raf);
    }, [pathname, hash]);

    return null;
};

export default ScrollToTop;
