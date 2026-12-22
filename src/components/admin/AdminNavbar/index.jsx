import { Link } from "react-router-dom";
import logo from "../../../assets/Logo.png";
import { MenuIcon } from "../CmsIcons.jsx";
import { ADMIN_HOME } from "../shared/navItems.js";

/**
 * Figma "CMS Topbar" (mobile only): menu button, logo, avatar.
 * The V1 UI-language switch is not in the V2 design; the CMS UI is in Azerbaijani.
 */
function AdminTopbar({ onMenuClick, menuOpen = false, menuId }) {
    return (
        <header className="cms-top">
            <button
                type="button"
                className="cms-round"
                onClick={onMenuClick}
                aria-label="CMS menyusu"
                aria-expanded={menuOpen}
                aria-controls={menuId}
            >
                <MenuIcon size={18} />
            </button>
            <Link to={ADMIN_HOME} className="cms-top__logo">
                <img src={logo} alt="Kliniken Allianz CMS" width="118" height="40" />
            </Link>
            <span className="cms-avatar" aria-hidden="true">AD</span>
        </header>
    );
}

export default AdminTopbar;
