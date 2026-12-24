import './index.scss';
import { useCallback, useRef, useState } from 'react';
import { Link, useLocation } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { Menu } from 'lucide-react';

import logo from '../../../assets/Logo.png';
import { NAV_ITEMS, isNavItemActive, navCurrent } from '../../../config/navigation.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import LangSwitch from './LangSwitch.jsx';
import MobileMenu from './MobileMenu.jsx';
import SiteSearch from './SiteSearch.jsx';
// V2: the topbar (contacts / socials), the categories mega-menu and the theme
// toggle are not in the Figma header, so they are no longer rendered.
// import CategoriesMenu from '../CategoriesMenu/index.jsx';
// import ThemeToggle from '../../ui/ThemeToggle/index.jsx';

/**
 * V2 site header (Figma "Header"): logo, 7-item menu, search, language switch,
 * "Konsultasiya" CTA. Below 1200px the menu moves into <MobileMenu>.
 */
function Navbar() {
    const { t } = useTranslation();
    const { openInquiry } = useInquiry();
    const { pathname } = useLocation();
    const burgerRef = useRef(null);

    // Menu / search remember the path they were opened on, so any route change
    // closes them without an effect.
    const [menuPath, setMenuPath] = useState(null);
    const [searchPath, setSearchPath] = useState(null);
    const menuOpen = menuPath === pathname;
    const searchOpen = searchPath === pathname;

    const openMenu = () => {
        setSearchPath(null);
        setMenuPath(pathname);
    };
    const closeMenu = useCallback((returnFocus = false) => {
        setMenuPath(null);
        if (returnFocus) burgerRef.current?.focus();
    }, []);
    const openSearch = () => setSearchPath(pathname);
    const closeSearch = useCallback(() => setSearchPath(null), []);

    return (
        <>
            <header className="nb">
                <div className="nb-inner">
                    <Link to="/" className="nb-logo" aria-label="Kliniken Allianz">
                        <img src={logo} alt="Kliniken Allianz" width="118" height="40" />
                    </Link>

                    <nav className="nb-nav" aria-label={t('nav.mainNav')}>
                        <ul>
                            {NAV_ITEMS.map((item) => {
                                const active = isNavItemActive(item, pathname);
                                return (
                                    <li key={item.key}>
                                        <Link
                                            to={item.to}
                                            className={`nb-link${active ? ' is-active' : ''}`}
                                            aria-current={navCurrent(item, pathname)}
                                        >
                                            {t(`nav.${item.key}`)}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>

                    <div className="nb-tools">
                        <SiteSearch open={searchOpen} onOpen={openSearch} onClose={closeSearch} />
                        <LangSwitch />
                        <button type="button" className="btn btn--primary btn--sm nb-cta" onClick={() => openInquiry()}>
                            {t('nav.consultation')}
                        </button>
                        <button
                            ref={burgerRef}
                            type="button"
                            className="nb-menu-btn"
                            onClick={() => (menuOpen ? closeMenu() : openMenu())}
                            aria-label={t('nav.openMenu')}
                            aria-expanded={menuOpen}
                            aria-controls="nb-menu"
                        >
                            <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
                            <span className="nb-menu-btn__label">{t('nav.menu')}</span>
                        </button>
                    </div>
                </div>
            </header>

            <MobileMenu open={menuOpen} onClose={closeMenu} pathname={pathname} />
        </>
    );
}

export default Navbar;
