import { Link, useLocation } from "react-router-dom";
import logo from "../../../assets/Logo.png";
import { useNewInquiryCount } from "../../../pages/admin/inquiries/inquiryModel.js";
import { getAdminEmail } from "../../../features/auth/authStorage.js";
import { CloseIcon, LogoutIcon, MenuIcon } from "../CmsIcons.jsx";
import { ADMIN_HOME, ADMIN_NAV, findNavItem } from "../shared/navItems.js";
import { useLogout } from "../shared/useLogout.js";

/**
 * Figma "CMS Sidebar": 264px on desktop, a 72px icon rail on tablet, hidden on
 * mobile. `open` turns the rail / mobile version into a 264px drawer over the
 * page (state, Escape and focus trap live in AdminLayout).
 */
function AdminSidebar({ open = false, onOpen, onClose, id, ref }) {
    const { pathname } = useLocation();
    const logout = useLogout();
    const active = findNavItem(pathname);
    const email = getAdminEmail();
    const counts = { "/admin/inquiries": useNewInquiryCount() };

    return (
        <aside
            ref={ref}
            id={id}
            className={`cms-side${open ? " is-open" : ""}`}
            role={open ? "dialog" : undefined}
            aria-modal={open || undefined}
            aria-label="CMS menyusu"
        >
            <div className="cms-side__scroll">
                <div className="cms-side__brand">
                    <Link to={ADMIN_HOME} className="cms-side__logo" onClick={() => onClose()}>
                        <img src={logo} alt="Kliniken Allianz CMS" width="118" height="40" />
                    </Link>
                    <button type="button" className="cms-round cms-side__expand" onClick={onOpen} aria-label="Menyunu genişləndir">
                        <MenuIcon size={18} />
                    </button>
                </div>

                <nav className="cms-side__nav" aria-label="CMS menyusu">
                    {ADMIN_NAV.map((group) => (
                        <div key={group.key} className="cms-side__group">
                            {group.label && <p className="cms-side__label" id={`${id}-${group.key}`}>{group.label}</p>}
                            <ul aria-labelledby={group.label ? `${id}-${group.key}` : undefined}>
                                {group.items.map(({ path, icon: Icon, label }) => {
                                    const isActive = active?.path === path;
                                    return (
                                        <li key={path}>
                                            <Link
                                                to={path}
                                                className={`cms-side__item${isActive ? " is-active" : ""}`}
                                                aria-current={isActive ? (pathname === path ? "page" : "true") : undefined}
                                                title={label}
                                                onClick={() => onClose()}
                                            >
                                                <Icon size={20} />
                                                <span className="cms-side__text">{label}</span>
                                                {counts[path] > 0 && (
                                                    <span className="cms-side__count">
                                                        {counts[path]}<span className="visually-hidden"> yeni</span>
                                                    </span>
                                                )}
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </nav>

                <div className="cms-side__account">
                    <div className="cms-side__user">
                        <span className="cms-avatar" aria-hidden="true">AD</span>
                        <span className="cms-side__who">
                            <strong>Admin</strong>
                            {email && <span title={email}>{email}</span>}
                        </span>
                    </div>
                    <button type="button" className="cms-side__item" title="Çıxış" onClick={logout}>
                        <LogoutIcon size={20} />
                        <span className="cms-side__text">Çıxış</span>
                    </button>
                </div>
            </div>

            <button type="button" className="cms-round cms-side__close" onClick={() => onClose(true)} aria-label="Menyunu bağla">
                <CloseIcon size={18} />
            </button>
        </aside>
    );
}

export default AdminSidebar;
