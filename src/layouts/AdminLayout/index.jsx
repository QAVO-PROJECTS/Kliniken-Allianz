import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import AdminSidebar from "../../components/admin/AdminSidebar/index.jsx";
import AdminTopbar from "../../components/admin/AdminNavbar/index.jsx";
import "../../styles/_admin.scss";
import "./cmsShell.scss";
import "./cmsUi.scss";

const SIDEBAR_ID = "admin-sidebar";
const FOCUSABLE = "a[href], button:not([disabled])";

/** CMS shell (Figma 206:26653 · tablet 207:62229 · mobile 207:62577, drawer 207:62905). */
function AdminLayout() {
    const [menuOpen, setMenuOpen] = useState(false);
    const { pathname } = useLocation();
    const sidebarRef = useRef(null);
    const openerRef = useRef(null);

    const openMenu = (e) => {
        openerRef.current = e.currentTarget;
        setMenuOpen(true);
    };
    const closeMenu = useCallback((restoreFocus = false) => {
        setMenuOpen(false);
        // After the page behind is interactive again.
        if (restoreFocus) requestAnimationFrame(() => openerRef.current?.focus());
    }, []);

    useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

    // Open drawer: focus moves in and stays in, Escape closes, the desktop width closes it.
    useEffect(() => {
        if (!menuOpen) return undefined;
        const items = () => [...sidebarRef.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
        sidebarRef.current.querySelector(".cms-side__close")?.focus();
        const onKey = (e) => {
            if (e.key === "Escape") { closeMenu(true); return; }
            if (e.key !== "Tab") return;
            const list = items();
            const first = list[0];
            const last = list[list.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        };
        const desktop = window.matchMedia("(min-width: 1200px)");
        const onDesktop = () => closeMenu();
        document.addEventListener("keydown", onKey);
        desktop.addEventListener("change", onDesktop);
        document.documentElement.classList.add("cms-menu-open");
        return () => {
            document.removeEventListener("keydown", onKey);
            desktop.removeEventListener("change", onDesktop);
            document.documentElement.classList.remove("cms-menu-open");
        };
    }, [menuOpen, closeMenu]);

    return (
        <div className="adm-shell cms-shell" data-theme="light">
            <title>CMS | Kliniken Allianz</title>
            <meta name="robots" content="noindex, nofollow" />
            <AdminSidebar ref={sidebarRef} id={SIDEBAR_ID} open={menuOpen} onOpen={openMenu} onClose={closeMenu} />
            {menuOpen && <div className="cms-backdrop" onClick={() => closeMenu(true)} aria-hidden="true" />}
            <div className="cms-main" inert={menuOpen}>
                <AdminTopbar onMenuClick={openMenu} menuOpen={menuOpen} menuId={SIDEBAR_ID} />
                <main className="cms-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default AdminLayout;
